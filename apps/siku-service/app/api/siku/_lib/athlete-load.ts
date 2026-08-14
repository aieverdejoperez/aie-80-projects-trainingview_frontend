// Persistencia de la carga de entrenamiento del atleta (SIKU_SPEC.md §9 — ingesta
// propia). Escrita por POST /api/siku/ingest/load, leída por /daily y por el tool
// athlete.get_load. Dominio PROPIO de SIKU (excepción de ownership v1.3): jamás la BD
// de Pedro.
//
// Mismo contrato que el resto de _lib: NUNCA lanza hacia el caller, sin SIKU_DATABASE_URL
// (getPool() === null) es no-op (write) o null (read) con log — el servicio funciona
// igual sin BD (el prompt cae a "sin datos de carga recientes").

import type { AthleteLoad } from '@tv/siku/schemas';
import { getPool } from './db';

/** Subconjunto estructural de pg.Pool (mismo patrón inyectable que PatternDb). */
export interface AthleteLoadDb {
  query(
    queryText: string,
    values?: unknown[],
  ): Promise<{ rows: Array<Record<string, unknown>>; rowCount: number | null }>;
}

/**
 * UPSERT del snapshot de carga de un usuario para un día (todayUtc). Best-effort:
 * fire-and-forget desde el endpoint de ingesta, jamás bloquea la respuesta.
 */
export async function saveAthleteLoad(
  userId: string,
  day: string,
  load: AthleteLoad,
  pool: AthleteLoadDb | null = getPool(),
): Promise<void> {
  if (!pool) return; // no-op — getPool() ya loggeó el motivo.
  try {
    await pool.query(
      `INSERT INTO athlete_load
         (user_id, day, tsb, ctl, atl, ramp_rate, sessions_7d, tss_7d, last_session, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, now())
       ON CONFLICT (user_id, day) DO UPDATE SET
         tsb          = EXCLUDED.tsb,
         ctl          = EXCLUDED.ctl,
         atl          = EXCLUDED.atl,
         ramp_rate    = EXCLUDED.ramp_rate,
         sessions_7d  = EXCLUDED.sessions_7d,
         tss_7d       = EXCLUDED.tss_7d,
         last_session = EXCLUDED.last_session,
         updated_at   = now()`,
      [
        userId,
        day,
        load.tsb,
        load.ctl,
        load.atl,
        load.ramp_rate,
        load.sessions_7d,
        load.tss_7d,
        load.last_session === null ? null : JSON.stringify(load.last_session),
      ],
    );
  } catch (err) {
    console.error(
      '[siku] saveAthleteLoad falló (ignorado — la ingesta nunca rompe la respuesta):',
      err instanceof Error ? err.message : err,
    );
  }
}

/**
 * Lee la carga más reciente del usuario (la fila de mayor `day`). null sin BD, sin fila,
 * o ante error — el caller razona "sin datos". Se usa en /daily y en athlete.get_load.
 */
export async function getLatestAthleteLoad(
  userId: string,
  pool: AthleteLoadDb | null = getPool(),
): Promise<AthleteLoad | null> {
  if (!pool) return null;
  try {
    const result = await pool.query(
      `SELECT tsb, ctl, atl, ramp_rate, sessions_7d, tss_7d, last_session
         FROM athlete_load
        WHERE user_id = $1
        ORDER BY day DESC
        LIMIT 1`,
      [userId],
    );
    const row = result.rows[0];
    if (!row) return null;
    return {
      tsb: numOrNull(row.tsb),
      ctl: numOrNull(row.ctl),
      atl: numOrNull(row.atl),
      ramp_rate: numOrNull(row.ramp_rate),
      sessions_7d: row.sessions_7d === null ? null : Number(row.sessions_7d),
      tss_7d: numOrNull(row.tss_7d),
      last_session: parseLastSession(row.last_session),
    };
  } catch (err) {
    console.error(
      '[siku] getLatestAthleteLoad falló (ignorado — se razona sin datos de carga):',
      err instanceof Error ? err.message : err,
    );
    return null;
  }
}

function numOrNull(value: unknown): number | null {
  if (value === null || value === undefined) return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

/** last_session viene como JSONB (objeto ya parseado por pg) o string, según el driver. */
function parseLastSession(value: unknown): AthleteLoad['last_session'] {
  if (value === null || value === undefined) return null;
  const obj = typeof value === 'string' ? safeJson(value) : value;
  if (obj === null || typeof obj !== 'object') return null;
  const record = obj as Record<string, unknown>;
  if (typeof record.date !== 'string' || typeof record.sport !== 'string') return null;
  return {
    date: record.date,
    sport: record.sport,
    tss: numOrNull(record.tss),
    duration_min: numOrNull(record.duration_min),
  };
}

function safeJson(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}
