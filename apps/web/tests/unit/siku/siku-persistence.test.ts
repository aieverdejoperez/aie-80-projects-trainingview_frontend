// @vitest-environment node
//
// Capa de persistencia F1 de siku-service (SIKU_LEARNING_SPEC.md §2.4) — dos modos:
//
// 1. SIEMPRE: degradación elegante SIN Postgres (patrón no-op §11.1 del SIKU_SPEC).
//    Sin SIKU_DATABASE_URL, persistTurn/persistFeedback jamás lanzan, resuelven, y el
//    motivo queda loggeado UNA vez — es el modo real de beta hoy y de dev local.
//
// 2. OPCIONAL: integración real si el entorno define SIKU_TEST_DATABASE_URL (Postgres
//    local con `npm run migrate:siku` aplicado). Se salta limpiamente si no existe.
//
// El repositorio vive en apps/siku-service (packages/siku no depende de pg) — se
// importa por ruta relativa igual que otros tests de este directorio importan código
// compartido del motor.

import { randomUUID } from 'node:crypto';
import type { SikuContext, SikuMessage } from '@tv/siku/schemas';
import type { SikuTurnSummary } from '@tv/siku/types';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { __resetPoolForTests, getPool } from '../../../../siku-service/app/api/siku/_lib/db';
import {
  persistFeedback,
  persistTurn,
} from '../../../../siku-service/app/api/siku/_lib/persistence';

const context: SikuContext = {
  surface: 'session_generator',
  userId: 'user-1',
  sport: 'swimming',
  currentRoute: '/es/planning',
  currentLoadMetrics: { ctl: 50, atl: 40, tsb: -10 },
};

const messages: SikuMessage[] = [{ role: 'user', content: 'hazme 8x50 z3 con aletas' }];

function summaryWith(turnId: string): SikuTurnSummary {
  return {
    turnId,
    requestKind: 'generate',
    tier: 'T2',
    model: 'claude-sonnet-5',
    escalated: false,
    inputTokens: 1200,
    outputTokens: 800,
    latencyMs: 4200,
    toolCalls: [
      { name: 'session.generate', ts: new Date().toISOString() },
      { name: 'session.apply_blocks', ts: new Date().toISOString() },
    ],
    validatorErrors: 0,
    validatorWarnings: 1,
    outputBlocks: [{ id: 'b1', kind: 'warmup', title: 'Calentamiento' }],
  };
}

function feedbackEvent(turnId: string) {
  return {
    turn_id: turnId,
    surface: 'session_generator' as const,
    kind: 'accepted' as const,
    client_ts: new Date().toISOString(),
  };
}

describe('persistencia F1 — degradación no-op sin SIKU_DATABASE_URL (§11.1)', () => {
  const originalUrl = process.env.SIKU_DATABASE_URL;

  beforeEach(() => {
    Reflect.deleteProperty(process.env, 'SIKU_DATABASE_URL');
    __resetPoolForTests();
  });

  afterEach(() => {
    if (originalUrl === undefined) Reflect.deleteProperty(process.env, 'SIKU_DATABASE_URL');
    else process.env.SIKU_DATABASE_URL = originalUrl;
    __resetPoolForTests();
    vi.restoreAllMocks();
  });

  it('persistTurn no lanza, resuelve, y loggea el motivo con claridad (una sola vez)', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    await expect(
      persistTurn({
        userId: 'user-1',
        surface: 'session_generator',
        context,
        messages,
        systemPrompt: 'system prompt de prueba',
        summary: summaryWith(randomUUID()),
      }),
    ).resolves.toBeUndefined();

    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0]?.[0])).toContain('SIKU_DATABASE_URL');

    // Segunda escritura: sigue siendo no-op y NO repite el warning (anti-spam de logs).
    await persistTurn({
      userId: 'user-1',
      surface: 'session_generator',
      context,
      messages,
      systemPrompt: 'x',
      summary: summaryWith(randomUUID()),
    });
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it('persistFeedback no lanza y resuelve (el endpoint ya respondió 202)', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    await expect(persistFeedback('user-1', feedbackEvent(randomUUID()))).resolves.toBeUndefined();
  });

  it('getPool devuelve null sin la env (los callers hacen no-op)', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    expect(getPool()).toBeNull();
  });
});

// Integración real, solo si hay un Postgres de test migrado disponible.
const TEST_DB = process.env.SIKU_TEST_DATABASE_URL;

describe.runIf(Boolean(TEST_DB))('persistencia F1 — integración con Postgres real', () => {
  beforeEach(() => {
    process.env.SIKU_DATABASE_URL = TEST_DB;
    __resetPoolForTests();
  });

  afterEach(async () => {
    const pool = getPool();
    await pool?.query(
      "DELETE FROM siku_turns WHERE surface = 'session_generator' AND user_id = '00000000-0000-4000-8000-000000000001'",
    );
    await pool?.end();
    Reflect.deleteProperty(process.env, 'SIKU_DATABASE_URL');
    __resetPoolForTests();
  });

  const USER = '00000000-0000-4000-8000-000000000001';
  const OTHER_USER = '00000000-0000-4000-8000-000000000002';

  it('inserta siku_turns + upsert de usage_ledger, y el feedback respeta ownership', async () => {
    const turnId = randomUUID();
    await persistTurn({
      userId: USER,
      surface: 'session_generator',
      context,
      messages,
      systemPrompt: 'system prompt de prueba',
      summary: summaryWith(turnId),
    });

    const pool = getPool();
    const turn = await pool?.query('SELECT * FROM siku_turns WHERE id = $1', [turnId]);
    expect(turn?.rowCount).toBe(1);
    expect(turn?.rows[0].request_kind).toBe('generate');
    expect(turn?.rows[0].tool_calls).toHaveLength(2);
    expect(turn?.rows[0].prompt_hash).toMatch(/^[0-9a-f]{64}$/);
    expect(turn?.rows[0].context_bucket).toBe('fatigado|poolna');

    // Feedback del dueño → insertado; duplicado del mismo kind → ignorado (UNIQUE).
    await persistFeedback(USER, feedbackEvent(turnId));
    await persistFeedback(USER, feedbackEvent(turnId));
    // Feedback de OTRO usuario sobre el mismo turno → descartado (anti-spoofing §2.3).
    await persistFeedback(OTHER_USER, feedbackEvent(turnId));

    const events = await pool?.query('SELECT user_id FROM feedback_events WHERE turn_id = $1', [
      turnId,
    ]);
    expect(events?.rowCount).toBe(1);
    expect(events?.rows[0].user_id).toBe(USER);

    const ledger = await pool?.query(
      'SELECT turns, input_tokens FROM usage_ledger WHERE user_id = $1 AND model = $2',
      [USER, 'claude-sonnet-5'],
    );
    expect(Number(ledger?.rows[0]?.turns)).toBeGreaterThanOrEqual(1);
  });
});
