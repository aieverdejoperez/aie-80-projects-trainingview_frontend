// @vitest-environment node
//
// Presupuesto diario de tokens por usuario (SIKU_SPEC.md §11, cerrado en la auditoría
// 2026-07-03): checkDailyTokenBudget lee el usage_ledger (que F1 escribe) y corta con
// 429 antes de tocar el proveedor. Contratos que se prueban:
// - por debajo del tope → allowed
// - en o por encima del tope → bloqueado con Retry-After hasta medianoche UTC
// - los turnos de caché (model 'pattern-cache') NO cuentan (la query los excluye)
// - sin BD, con la query fallando, o con SIKU_DAILY_TOKEN_BUDGET=off → fail-open
// - el tope es configurable por env

import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  type BudgetDb,
  DAILY_TOKEN_BUDGET_DEFAULT,
  checkDailyTokenBudget,
  getDailyTokenBudget,
  secondsUntilMidnightUtc,
} from '../../../../siku-service/app/api/siku/_lib/token-budget';

function poolReturningSpent(spent: number): { pool: BudgetDb; queries: unknown[][] } {
  const queries: unknown[][] = [];
  const pool: BudgetDb = {
    query: async (text: string, values?: unknown[]) => {
      queries.push([text, values]);
      return { rows: [{ spent: String(spent) }], rowCount: 1 };
    },
  };
  return { pool, queries };
}

afterEach(() => {
  Reflect.deleteProperty(process.env, 'SIKU_DAILY_TOKEN_BUDGET');
  vi.restoreAllMocks();
});

describe('getDailyTokenBudget — configuración por env', () => {
  it('default 500K sin env', () => {
    expect(getDailyTokenBudget()).toBe(DAILY_TOKEN_BUDGET_DEFAULT);
    expect(DAILY_TOKEN_BUDGET_DEFAULT).toBe(500_000);
  });

  it('env numérica válida manda; basura o negativos caen al default; off = 0', () => {
    process.env.SIKU_DAILY_TOKEN_BUDGET = '100000';
    expect(getDailyTokenBudget()).toBe(100_000);
    process.env.SIKU_DAILY_TOKEN_BUDGET = 'no-un-numero';
    expect(getDailyTokenBudget()).toBe(DAILY_TOKEN_BUDGET_DEFAULT);
    process.env.SIKU_DAILY_TOKEN_BUDGET = '-5';
    expect(getDailyTokenBudget()).toBe(DAILY_TOKEN_BUDGET_DEFAULT);
    process.env.SIKU_DAILY_TOKEN_BUDGET = 'off';
    expect(getDailyTokenBudget()).toBe(0);
  });
});

describe('checkDailyTokenBudget — enforcement §11', () => {
  it('por debajo del tope → allowed con el gasto leído', async () => {
    const { pool } = poolReturningSpent(499_999);
    const result = await checkDailyTokenBudget('user-1', pool);
    expect(result).toEqual({ allowed: true, spentOutputTokens: 499_999 });
  });

  it('en el tope → bloqueado con Retry-After hasta medianoche UTC', async () => {
    const { pool } = poolReturningSpent(500_000);
    const result = await checkDailyTokenBudget('user-1', pool);
    expect(result.allowed).toBe(false);
    expect(result.spentOutputTokens).toBe(500_000);
    expect(result.retryAfterSeconds).toBeGreaterThanOrEqual(1);
    expect(result.retryAfterSeconds).toBeLessThanOrEqual(86_400);
  });

  it('la query excluye los turnos de caché (pattern-cache) y filtra por user + día', async () => {
    const { pool, queries } = poolReturningSpent(0);
    await checkDailyTokenBudget('user-42', pool);
    const [text, values] = queries[0] as [string, unknown[]];
    expect(text).toContain('usage_ledger');
    expect(text).toContain('CURRENT_DATE');
    expect(text).toContain('model <> $2');
    expect(values).toEqual(['user-42', 'pattern-cache']);
  });

  it('sin BD (pool null) → fail-open: allowed', async () => {
    const result = await checkDailyTokenBudget('user-1', null);
    expect(result).toEqual({ allowed: true });
  });

  it('query fallando → fail-open con log (el presupuesto nunca tumba el servicio)', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const pool: BudgetDb = {
      query: async () => {
        throw new Error('conexión perdida');
      },
    };
    const result = await checkDailyTokenBudget('user-1', pool);
    expect(result).toEqual({ allowed: true });
    expect(error).toHaveBeenCalledTimes(1);
  });

  it('SIKU_DAILY_TOKEN_BUDGET=off desactiva el límite sin tocar la BD', async () => {
    process.env.SIKU_DAILY_TOKEN_BUDGET = 'off';
    const { pool, queries } = poolReturningSpent(999_999_999);
    const result = await checkDailyTokenBudget('user-1', pool);
    expect(result).toEqual({ allowed: true });
    expect(queries).toHaveLength(0);
  });

  it('tope custom por env se respeta', async () => {
    process.env.SIKU_DAILY_TOKEN_BUDGET = '1000';
    const { pool } = poolReturningSpent(1_000);
    const result = await checkDailyTokenBudget('user-1', pool);
    expect(result.allowed).toBe(false);
  });
});

describe('secondsUntilMidnightUtc', () => {
  it('devuelve los segundos exactos hasta las 00:00 UTC del día siguiente', () => {
    const now = new Date('2026-07-03T23:59:30.000Z');
    expect(secondsUntilMidnightUtc(now)).toBe(30);
  });

  it('nunca devuelve menos de 1 segundo', () => {
    const now = new Date('2026-07-03T23:59:59.999Z');
    expect(secondsUntilMidnightUtc(now)).toBeGreaterThanOrEqual(1);
  });
});
