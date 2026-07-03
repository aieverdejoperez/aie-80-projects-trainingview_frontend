// @vitest-environment node
//
// persistDailyTurn (S2 → siku_turns + usage_ledger): mismo contrato que persistTurn —
// NUNCA lanza, fire-and-forget, no-op con log sin SIKU_DATABASE_URL (§11.1). La
// integración con Postgres real corre solo con SIKU_TEST_DATABASE_URL (mismo patrón
// que siku-persistence.test.ts).

import { randomUUID } from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { __resetPoolForTests, getPool } from '../../../../siku-service/app/api/siku/_lib/db';
import {
  type PersistDailyTurnInput,
  persistDailyTurn,
} from '../../../../siku-service/app/api/siku/_lib/persistence';

function dailyInput(userId: string): PersistDailyTurnInput {
  return {
    userId,
    turnId: randomUUID(),
    day: '2026-07-03',
    model: 'claude-haiku-4-5-20251001',
    escalated: false,
    inputTokens: 120,
    outputTokens: 60,
    latencyMs: 900,
    systemPrompt: 'system prompt S2 de prueba',
    sport: 'swimming',
    recommendation: {
      message: 'Hoy toca rodaje suave.',
      basis: 'TSB -13',
      ctaApply: null,
      ctaWhy: 'Fatiga moderada.',
    },
    contextSignature:
      'dsig1|sport:swim|level:intermediate|goal:endurance|weekly:3-4|age:30s|upcoming:1-3',
    patternKey: 'a'.repeat(64),
  };
}

describe('persistDailyTurn — degradación no-op sin SIKU_DATABASE_URL (§11.1)', () => {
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

  it('no lanza y resuelve (la respuesta al usuario nunca depende de la BD)', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    await expect(persistDailyTurn(dailyInput('user-1'))).resolves.toBeUndefined();
    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0]?.[0])).toContain('SIKU_DATABASE_URL');
  });
});

// Integración real, solo si hay un Postgres de test migrado disponible.
const TEST_DB = process.env.SIKU_TEST_DATABASE_URL;

describe.runIf(Boolean(TEST_DB))('persistDailyTurn — integración con Postgres real', () => {
  const USER = '00000000-0000-4000-8000-000000000003';

  beforeEach(() => {
    process.env.SIKU_DATABASE_URL = TEST_DB;
    __resetPoolForTests();
  });

  afterEach(async () => {
    const pool = getPool();
    await pool?.query(
      "DELETE FROM siku_turns WHERE surface = 'daily_recommender' AND user_id = $1",
      [USER],
    );
    await pool?.end();
    Reflect.deleteProperty(process.env, 'SIKU_DATABASE_URL');
    __resetPoolForTests();
  });

  it('inserta el turno S2 (surface daily_recommender, request_kind daily) + ledger', async () => {
    const input = dailyInput(USER);
    await persistDailyTurn(input);

    const pool = getPool();
    const turn = await pool?.query('SELECT * FROM siku_turns WHERE id = $1', [input.turnId]);
    expect(turn?.rowCount).toBe(1);
    expect(turn?.rows[0].surface).toBe('daily_recommender');
    expect(turn?.rows[0].request_kind).toBe('daily');
    expect(turn?.rows[0].raw_request).toBeNull();
    // [F5] pattern_key comunitaria estampada desde 2026-07-03 (antes era NULL).
    expect(turn?.rows[0].pattern_key).toBe(input.patternKey);
    expect(turn?.rows[0].context_bucket).toBe(input.contextSignature);
    expect(turn?.rows[0].sport).toBe('swimming');
    expect(turn?.rows[0].tool_calls).toHaveLength(1);
  });
});
