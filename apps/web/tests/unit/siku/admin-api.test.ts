// @vitest-environment node
//
// API de administración de SIKU (SIKU_SPEC.md §13.5) — la consume el back-office vía
// proxy BFF server-side con SIKU_ADMIN_SECRET. Cubre la lógica PURA (los route handlers
// solo añaden transporte): auth fail-closed, validación Zod de params, caché del kill
// switch y el shape de las queries de lectura con un pool mockeado.

import { describe, expect, it, vi } from 'vitest';
import {
  __resetKillSwitchCacheForTests,
  isKillSwitchOn,
  readKillSwitch,
  setKillSwitch,
} from '../../../../siku-service/app/api/siku/_lib/admin-settings';
import {
  getOverviewToday,
  getTurnDetail,
  listMemoryAthletes,
  listTurns,
  retirePattern,
} from '../../../../siku-service/app/api/siku/admin/_lib/admin-queries';
import { checkAdminAuth } from '../../../../siku-service/app/api/siku/admin/_lib/auth';
import {
  RetirePatternBodySchema,
  SettingsBodySchema,
  TurnsParamsSchema,
  UsageParamsSchema,
  parseSearchParams,
} from '../../../../siku-service/app/api/siku/admin/_lib/params';

type Row = Record<string, unknown>;

/** Pool fake: cada llamada consume la siguiente respuesta de la cola. */
function fakePool(...responses: Array<{ rows: Row[]; rowCount?: number | null }>) {
  let call = 0;
  return {
    query: vi.fn(async () => {
      const response = responses[Math.min(call, responses.length - 1)];
      call += 1;
      return {
        rows: response?.rows ?? [],
        rowCount: response?.rowCount ?? null,
      };
    }),
  };
}

describe('admin · auth service-to-service (fail-closed)', () => {
  it('sin SIKU_ADMIN_SECRET → 501 (deshabilitada)', () => {
    expect(checkAdminAuth('Bearer whatever', undefined)).toEqual({
      ok: false,
      status: 501,
      message: 'La API de administración no está habilitada en este servicio',
    });
  });

  it('bearer ausente o incorrecto → 401', () => {
    expect(checkAdminAuth(null, 'secreto')).toMatchObject({
      ok: false,
      status: 401,
    });
    expect(checkAdminAuth('Bearer malo', 'secreto')).toMatchObject({
      ok: false,
      status: 401,
    });
    expect(checkAdminAuth('Basic secreto', 'secreto')).toMatchObject({
      ok: false,
      status: 401,
    });
  });

  it('bearer correcto → ok', () => {
    expect(checkAdminAuth('Bearer secreto', 'secreto')).toEqual({ ok: true });
  });
});

describe('admin · validación Zod de params', () => {
  it('usage: days fuera de rango → rechazado; default 30', () => {
    expect(parseSearchParams(UsageParamsSchema, new URLSearchParams('days=91')).ok).toBe(false);
    expect(parseSearchParams(UsageParamsSchema, new URLSearchParams('days=0')).ok).toBe(false);
    const defaults = parseSearchParams(UsageParamsSchema, new URLSearchParams());
    expect(defaults).toEqual({ ok: true, data: { days: 30 } });
  });

  it('turns: limit > 200 rechazado, user_id debe ser UUID, surface del enum', () => {
    expect(parseSearchParams(TurnsParamsSchema, new URLSearchParams('limit=201')).ok).toBe(false);
    expect(parseSearchParams(TurnsParamsSchema, new URLSearchParams('user_id=pepe')).ok).toBe(
      false,
    );
    expect(parseSearchParams(TurnsParamsSchema, new URLSearchParams('surface=hacker')).ok).toBe(
      false,
    );
    const ok = parseSearchParams(
      TurnsParamsSchema,
      new URLSearchParams('surface=plan_mutator&limit=200'),
    );
    expect(ok).toMatchObject({
      ok: true,
      data: { surface: 'plan_mutator', limit: 200 },
    });
  });

  it('settings: kill_switch booleano + reason con mínimo de 5 chars', () => {
    expect(SettingsBodySchema.safeParse({ kill_switch: true, reason: 'ok' }).success).toBe(false);
    expect(SettingsBodySchema.safeParse({ kill_switch: 'on', reason: 'apagado' }).success).toBe(
      false,
    );
    expect(
      SettingsBodySchema.safeParse({
        kill_switch: true,
        reason: 'coste desbocado',
      }).success,
    ).toBe(true);
  });

  it('retire: pattern_key y reason obligatorios', () => {
    expect(RetirePatternBodySchema.safeParse({ pattern_key: 'k' }).success).toBe(false);
    expect(
      RetirePatternBodySchema.safeParse({
        pattern_key: 'k',
        reason: 'contenido malo',
      }).success,
    ).toBe(true);
  });
});

describe('admin · kill switch (caché + fail-open)', () => {
  it('cachea la lectura (~10s): dos consultas seguidas = una sola query', async () => {
    __resetKillSwitchCacheForTests();
    const pool = fakePool({ rows: [{ value: { on: true } }] });
    expect(await isKillSwitchOn(pool)).toBe(true);
    expect(await isKillSwitchOn(pool)).toBe(true);
    expect(pool.query).toHaveBeenCalledTimes(1);
  });

  it('setKillSwitch actualiza la caché local al instante', async () => {
    __resetKillSwitchCacheForTests();
    const pool = fakePool({ rows: [{ value: { on: false } }] }, { rows: [] });
    expect(await isKillSwitchOn(pool)).toBe(false);
    await setKillSwitch(pool, true, 'corte de emergencia');
    // Sin query nueva: el valor viene de la caché invalidada por el set.
    expect(await isKillSwitchOn(pool)).toBe(true);
  });

  it('fail-open: sin pool o con la query fallando → false', async () => {
    __resetKillSwitchCacheForTests();
    expect(await isKillSwitchOn(null)).toBe(false);
    const broken = {
      query: vi.fn(async () => Promise.reject(new Error('pg caído'))),
    };
    expect(await isKillSwitchOn(broken)).toBe(false);
  });

  it('readKillSwitch sin fila → off/null (estado virgen)', async () => {
    const pool = fakePool({ rows: [] });
    expect(await readKillSwitch(pool)).toEqual({
      on: false,
      updatedAt: null,
      updatedReason: null,
    });
  });
});

describe('admin · queries de lectura (pool mockeado)', () => {
  it('overview: normaliza los bigint (string) de pg a number', async () => {
    const pool = fakePool({
      rows: [
        {
          turns: '12',
          input_tokens: '3400',
          output_tokens: '900',
          cache_hits: '5',
          active_users: '3',
        },
      ],
    });
    expect(await getOverviewToday(pool)).toEqual({
      turns: 12,
      input_tokens: 3400,
      output_tokens: 900,
      cache_hits: 5,
      active_users: 3,
    });
  });

  it('listTurns: total + items sin raw_request (PII solo en detalle)', async () => {
    const turnRow: Row = {
      id: 'a1',
      user_id: 'u1',
      surface: 'session_generator',
      request_kind: 'generate',
      tier: 'T2',
      model: 'claude-sonnet-5',
      escalated: false,
      validator_errors: 0,
      validator_warnings: '1',
      input_tokens: '100',
      output_tokens: '200',
      latency_ms: '900',
      sport: 'swimming',
      pattern_key: null,
      created_at: new Date('2026-07-07T10:00:00Z'),
      // Si la query filtrara mal y trajera raw_request, el mapper NO debe exponerlo.
      raw_request: 'texto privado',
    };
    const pool = fakePool({ rows: [{ total: '1' }] }, { rows: [turnRow] });
    const result = await listTurns(pool, { days: 7, limit: 50, offset: 0 });
    expect(result.total).toBe(1);
    expect(result.items[0]).not.toHaveProperty('raw_request');
    expect(result.items[0]).toMatchObject({
      id: 'a1',
      validator_warnings: 1,
      latency_ms: 900,
    });
  });

  it('getTurnDetail: incluye raw_request + feedback; null si no existe', async () => {
    const pool = fakePool(
      {
        rows: [
          {
            id: 'a1',
            user_id: 'u1',
            surface: 'session_generator',
            request_kind: 'generate',
            tier: 'T2',
            model: 'm',
            escalated: true,
            validator_errors: 0,
            validator_warnings: 0,
            input_tokens: 1,
            output_tokens: 2,
            latency_ms: 3,
            sport: null,
            pattern_key: null,
            created_at: new Date('2026-07-07T10:00:00Z'),
            raw_request: 'hazme una sesión',
            output_blocks: [{ id: 'b1' }],
            tool_calls: [{ name: 'session.generate' }],
            kb_version: 'v3',
            prompt_hash: 'h',
            context_bucket: 'cb',
          },
        ],
      },
      {
        rows: [
          {
            kind: 'accepted',
            rating: null,
            edit_diff: null,
            created_at: new Date(),
          },
        ],
      },
    );
    const detail = await getTurnDetail(pool, 'a1');
    expect(detail).toMatchObject({
      raw_request: 'hazme una sesión',
      escalated: true,
      feedback: [{ kind: 'accepted', rating: null }],
    });

    const empty = fakePool({ rows: [] });
    expect(await getTurnDetail(empty, 'nope')).toBeNull();
  });

  it('retirePattern: true si actualizó, false si el patrón no existe', async () => {
    expect(await retirePattern(fakePool({ rows: [], rowCount: 1 }), 'k')).toBe(true);
    expect(await retirePattern(fakePool({ rows: [], rowCount: 0 }), 'k')).toBe(false);
  });

  it('listMemoryAthletes: mapea fact_count y consentimiento', async () => {
    const pool = fakePool({
      rows: [
        {
          user_id: 'u1',
          consent_at: new Date('2026-07-01T00:00:00Z'),
          updated_at: null,
          fact_count: '7',
        },
        { user_id: 'u2', consent_at: null, updated_at: null, fact_count: 0 },
      ],
    });
    const athletes = await listMemoryAthletes(pool);
    expect(athletes[0]).toMatchObject({ user_id: 'u1', fact_count: 7 });
    expect(athletes[0]?.consent_at).toBe('2026-07-01T00:00:00.000Z');
    expect(athletes[1]).toMatchObject({
      user_id: 'u2',
      consent_at: null,
      fact_count: 0,
    });
  });
});
