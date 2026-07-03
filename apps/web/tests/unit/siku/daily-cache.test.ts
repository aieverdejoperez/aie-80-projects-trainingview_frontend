// @vitest-environment node
//
// Caché diaria S2 de siku-service (_lib/daily-cache.ts — SIKU_SPEC.md §4.2): memoria
// per-instance con TTL a medianoche UTC, degradación sin Postgres (getPool null) y
// single-flight (dos requests concurrentes = UNA generación LLM). El nivel Postgres
// real se cubre en integración solo si existe SIKU_TEST_DATABASE_URL (mismo patrón
// que siku-persistence.test.ts) — aquí se verifica el camino sin BD, que es beta hoy.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  type DailyCachePayload,
  __resetDailyCacheForTests,
  getCachedDaily,
  getOrCreateDaily,
  saveDailyCache,
  todayUtc,
  utcMidnightAfter,
} from '../../../../siku-service/app/api/siku/_lib/daily-cache';
import { __resetPoolForTests } from '../../../../siku-service/app/api/siku/_lib/db';

const PAYLOAD: DailyCachePayload = {
  message: 'Hoy toca rodaje suave.',
  basis: 'TSB -13',
  ctaApply: 'Añadir sesión Z2 de 45min',
  ctaWhy: 'Fatiga moderada.',
  generated_at: '2026-07-03T06:00:00.000Z',
  turn_id: '0f1e2d3c-4b5a-4678-9abc-def012345678',
};

const originalUrl = process.env.SIKU_DATABASE_URL;

beforeEach(() => {
  Reflect.deleteProperty(process.env, 'SIKU_DATABASE_URL');
  __resetPoolForTests();
  __resetDailyCacheForTests();
  vi.spyOn(console, 'warn').mockImplementation(() => {});
});

afterEach(() => {
  if (originalUrl === undefined) Reflect.deleteProperty(process.env, 'SIKU_DATABASE_URL');
  else process.env.SIKU_DATABASE_URL = originalUrl;
  __resetPoolForTests();
  __resetDailyCacheForTests();
  vi.restoreAllMocks();
});

describe('reloj del día (§4.2: date from server, UTC)', () => {
  it('todayUtc devuelve YYYY-MM-DD del instante en UTC', () => {
    expect(todayUtc(new Date('2026-07-03T23:59:59.999Z'))).toBe('2026-07-03');
    expect(todayUtc(new Date('2026-07-04T00:00:00.001Z'))).toBe('2026-07-04');
  });

  it('utcMidnightAfter es la medianoche UTC que CIERRA el día (inicio del siguiente)', () => {
    expect(utcMidnightAfter('2026-07-03')).toBe(Date.parse('2026-07-04T00:00:00.000Z'));
  });
});

describe('caché en memoria — TTL hasta medianoche', () => {
  it('miss antes de guardar; hit después, con el payload intacto', async () => {
    const day = todayUtc();
    expect(await getCachedDaily('user-a', day)).toBeNull();
    saveDailyCache('user-a', day, PAYLOAD);
    expect(await getCachedDaily('user-a', day)).toEqual(PAYLOAD);
  });

  it('una entrada de AYER está caducada hoy (expiró en su medianoche UTC)', async () => {
    const yesterday = todayUtc(new Date(Date.now() - 86_400_000));
    saveDailyCache('user-a', yesterday, PAYLOAD);
    expect(await getCachedDaily('user-a', yesterday)).toBeNull();
  });

  it('la caché es por usuario: el payload de A no se sirve a B', async () => {
    const day = todayUtc();
    saveDailyCache('user-a', day, PAYLOAD);
    expect(await getCachedDaily('user-b', day)).toBeNull();
  });

  it('sin SIKU_DATABASE_URL no revienta: degrada a miss (patrón §11.1)', async () => {
    await expect(getCachedDaily('user-a', todayUtc())).resolves.toBeNull();
  });
});

describe('single-flight — dos GET concurrentes, UNA generación', () => {
  it('la segunda request concurrente comparte la promesa de la primera', async () => {
    const day = todayUtc();
    let calls = 0;
    const factory = async () => {
      calls++;
      await new Promise((r) => setTimeout(r, 10));
      return PAYLOAD;
    };

    const [a, b] = await Promise.all([
      getOrCreateDaily('user-a', day, factory),
      getOrCreateDaily('user-a', day, factory),
    ]);
    expect(calls).toBe(1);
    expect(a).toEqual(PAYLOAD);
    expect(b).toEqual(PAYLOAD);
  });

  it('tras un fallo, la entrada in-flight se limpia y el siguiente intento regenera', async () => {
    const day = todayUtc();
    await expect(
      getOrCreateDaily('user-a', day, async () => {
        throw new Error('boom');
      }),
    ).rejects.toThrow('boom');

    await expect(getOrCreateDaily('user-a', day, async () => PAYLOAD)).resolves.toEqual(PAYLOAD);
  });

  it('usuarios distintos no comparten vuelo', async () => {
    const day = todayUtc();
    let calls = 0;
    const factory = async () => {
      calls++;
      return PAYLOAD;
    };
    await Promise.all([
      getOrCreateDaily('user-a', day, factory),
      getOrCreateDaily('user-b', day, factory),
    ]);
    expect(calls).toBe(2);
  });
});
