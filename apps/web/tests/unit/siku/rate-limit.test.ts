// @vitest-environment node
//
// Rate-limit de siku-service (SIKU_SPEC.md §11) — desde 2026-07-03 con respaldo
// Postgres multi-réplica (migración 005) y degradación a memoria. Contratos:
// - sin pool → camino en memoria (la única implementación previa, intacta)
// - con pool → un solo statement CTE (poda + conteo + insert condicional)
// - pool fallando → degrada a memoria con log, jamás tumba la request
// - la ventana viaja en SEGUNDOS a make_interval; el retry-after sale del hit más viejo

import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  type RateLimitDb,
  SIKU_RATE_LIMITS,
  checkRateLimit,
  checkRateLimitInMemory,
  rateLimitKey,
} from '../../../../siku-service/app/api/siku/_lib/rate-limit';

afterEach(() => {
  vi.restoreAllMocks();
});

function fakePool(row: {
  hits: number;
  oldest: Date | null;
  allowed: boolean;
}): {
  pool: RateLimitDb;
  queries: unknown[][];
} {
  const queries: unknown[][] = [];
  const pool: RateLimitDb = {
    query: async (text: string, values?: unknown[]) => {
      queries.push([text, values]);
      return { rows: [row as unknown as Record<string, unknown>], rowCount: 1 };
    },
  };
  return { pool, queries };
}

describe('checkRateLimitInMemory — fallback per-instance (comportamiento previo intacto)', () => {
  it('permite hasta el límite y corta el siguiente con retry-after', () => {
    const key = `mem-${Date.now()}-a`;
    for (let i = 0; i < 5; i++) {
      expect(checkRateLimitInMemory(key, 5, 60_000).allowed).toBe(true);
    }
    const blocked = checkRateLimitInMemory(key, 5, 60_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThanOrEqual(1);
  });

  it('la ventana desliza: hits fuera de ventana no cuentan', () => {
    const key = `mem-${Date.now()}-b`;
    const nowSpy = vi.spyOn(Date, 'now');
    nowSpy.mockReturnValue(1_000_000);
    checkRateLimitInMemory(key, 1, 1_000);
    expect(checkRateLimitInMemory(key, 1, 1_000).allowed).toBe(false);
    nowSpy.mockReturnValue(1_002_001); // pasada la ventana de 1s
    expect(checkRateLimitInMemory(key, 1, 1_000).allowed).toBe(true);
  });
});

describe('checkRateLimit — respaldo Postgres (multi-réplica §11/OQ-SIKU-03)', () => {
  it('sin pool → camino en memoria', async () => {
    const key = `pg-${Date.now()}-null`;
    const result = await checkRateLimit(key, 3, 60_000, null);
    expect(result.allowed).toBe(true);
    expect(result.remaining).toBe(2);
  });

  it('con pool → un solo statement con key, ventana en segundos y límite', async () => {
    const { pool, queries } = fakePool({
      hits: 0,
      oldest: null,
      allowed: true,
    });
    const result = await checkRateLimit('siku:stream:u1', 30, 60_000, pool);
    expect(result).toEqual({
      allowed: true,
      remaining: 29,
      retryAfterSeconds: 0,
    });
    expect(queries).toHaveLength(1);
    const [text, values] = queries[0] as [string, unknown[]];
    expect(text).toContain('siku_rate_limit_hits');
    expect(text).toContain('make_interval');
    expect(values).toEqual(['siku:stream:u1', 60, 30]);
  });

  it('bloqueado → retry-after calculado desde el hit más viejo de la ventana', async () => {
    const oldest = new Date(Date.now() - 50_000); // hace 50s, ventana 60s → libera en ~10s
    const { pool } = fakePool({ hits: 30, oldest, allowed: false });
    const result = await checkRateLimit('siku:stream:u1', 30, 60_000, pool);
    expect(result.allowed).toBe(false);
    expect(result.remaining).toBe(0);
    expect(result.retryAfterSeconds).toBeGreaterThanOrEqual(9);
    expect(result.retryAfterSeconds).toBeLessThanOrEqual(11);
  });

  it('pool fallando → degrada a memoria con log (jamás tumba la request)', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const pool: RateLimitDb = {
      query: async () => {
        throw new Error('conexión perdida');
      },
    };
    const key = `pg-${Date.now()}-degradado`;
    const result = await checkRateLimit(key, 3, 60_000, pool);
    expect(result.allowed).toBe(true);
    expect(error).toHaveBeenCalledTimes(1);
    expect(String(error.mock.calls[0]?.[0])).toContain('degradado a memoria');
  });
});

describe('tabla §11 y keys', () => {
  it('los límites del spec §11 no cambian por accidente', () => {
    expect(SIKU_RATE_LIMITS.stream).toEqual({ limit: 30, windowMs: 60_000 });
    expect(SIKU_RATE_LIMITS.daily).toEqual({ limit: 20, windowMs: 86_400_000 });
    expect(SIKU_RATE_LIMITS.feedback).toEqual({ limit: 60, windowMs: 60_000 });
    expect(SIKU_RATE_LIMITS.memory).toEqual({ limit: 30, windowMs: 60_000 });
  });

  it('rateLimitKey namespacea por scope y usuario', () => {
    expect(rateLimitKey('stream', 'u1')).toBe('siku:stream:u1');
  });
});
