// Caché diaria por usuario de S2 (SIKU_SPEC.md §4.2): una recomendación por usuario y
// día, TTL hasta medianoche UTC (el "date from server" del spec — mismo reloj que
// usage_ledger.day, CURRENT_DATE del Postgres en UTC en Railway).
//
// Redis NO existe en esta infra ([v1.1] §11): dos niveles con la misma degradación
// elegante del resto del servicio:
// 1. Map en memoria (per-instance, se pierde en deploy) — SIEMPRE activo.
// 2. Postgres `siku_daily_cache` (migración 004) — solo con SIKU_DATABASE_URL; da
//    persistencia entre deploys/instancias. Escritura fire-and-forget (jamás bloquea).
//
// Además, single-flight in-memory: dos GET concurrentes del mismo usuario comparten
// UNA generación LLM (sin esto, el primer render del dashboard con doble mount de
// React podría pagar dos llamadas al modelo el mismo día).

import type { SikuDailyResponse } from '@tv/siku/schemas';
import { getPool } from './db';

/** Payload cacheado: la respuesta base SIN model_tier (el route lo estampa al servir). */
export type DailyCachePayload = Omit<SikuDailyResponse, 'model_tier'>;

interface MemoryEntry {
  payload: DailyCachePayload;
  /** Epoch ms de la medianoche UTC siguiente al día cacheado. */
  expiresAt: number;
}

const memory = new Map<string, MemoryEntry>();
const inFlight = new Map<string, Promise<DailyCachePayload>>();

/** YYYY-MM-DD del "hoy" del servidor en UTC (§4.2: date from server). */
export function todayUtc(now: Date = new Date()): string {
  return now.toISOString().slice(0, 10);
}

/** Epoch ms de la medianoche UTC que cierra `day` (inicio del día siguiente). */
export function utcMidnightAfter(day: string): number {
  return Date.parse(`${day}T00:00:00.000Z`) + 86_400_000;
}

function cacheKey(userId: string, day: string): string {
  return `${userId}:${day}`;
}

/** Sweep lazy de entradas caducadas — mismo criterio sin-timers que rate-limit.ts. */
function sweepExpired(now: number): void {
  for (const [key, entry] of memory) {
    if (entry.expiresAt <= now) memory.delete(key);
  }
}

/**
 * Lectura de la caché: memoria primero; si no está y hay Postgres, la fila de
 * `siku_daily_cache` del día (hidratando la memoria para el resto del día). Un fallo
 * de BD degrada a miss con log — nunca rompe el endpoint.
 */
export async function getCachedDaily(
  userId: string,
  day: string,
): Promise<DailyCachePayload | null> {
  const now = Date.now();
  sweepExpired(now);

  const hit = memory.get(cacheKey(userId, day));
  if (hit && hit.expiresAt > now) return hit.payload;

  const pool = getPool();
  if (!pool) return null;
  try {
    const result = await pool.query(
      'SELECT payload FROM siku_daily_cache WHERE user_id = $1 AND day = $2',
      [userId, day],
    );
    const payload = result.rows[0]?.payload as DailyCachePayload | undefined;
    if (!payload) return null;
    memory.set(cacheKey(userId, day), {
      payload,
      expiresAt: utcMidnightAfter(day),
    });
    return payload;
  } catch (err) {
    console.error(
      '[siku] daily-cache: lectura PG falló (degrada a miss):',
      err instanceof Error ? err.message : err,
    );
    return null;
  }
}

/**
 * Escritura: memoria síncrona + UPSERT PG fire-and-forget. El DELETE oportunista de
 * filas viejas mantiene la tabla mínima — el registro analítico de S2 vive en
 * siku_turns (A5), no aquí: esto es solo una caché.
 */
export function saveDailyCache(userId: string, day: string, payload: DailyCachePayload): void {
  memory.set(cacheKey(userId, day), {
    payload,
    expiresAt: utcMidnightAfter(day),
  });

  const pool = getPool();
  if (!pool) return;
  void pool
    .query(
      `INSERT INTO siku_daily_cache (user_id, day, payload)
       VALUES ($1, $2, $3)
       ON CONFLICT (user_id, day) DO UPDATE SET payload = EXCLUDED.payload`,
      [userId, day, JSON.stringify(payload)],
    )
    .then(() =>
      pool.query("DELETE FROM siku_daily_cache WHERE day < CURRENT_DATE - INTERVAL '7 days'"),
    )
    .catch((err: unknown) => {
      console.error(
        '[siku] daily-cache: escritura PG falló (la memoria per-instance sigue sirviendo):',
        err instanceof Error ? err.message : err,
      );
    });
}

/**
 * Single-flight: si ya hay una generación en curso para (userId, day), la request
 * concurrente espera ESA promesa en vez de lanzar otra llamada LLM. En fallo, la
 * entrada se limpia para que el siguiente intento pueda regenerar.
 */
export function getOrCreateDaily(
  userId: string,
  day: string,
  factory: () => Promise<DailyCachePayload>,
): Promise<DailyCachePayload> {
  const key = cacheKey(userId, day);
  const existing = inFlight.get(key);
  if (existing) return existing;

  const promise = factory().finally(() => {
    inFlight.delete(key);
  });
  inFlight.set(key, promise);
  return promise;
}

/** Solo para tests: vacía memoria + in-flight. */
export function __resetDailyCacheForTests(): void {
  memory.clear();
  inFlight.clear();
}
