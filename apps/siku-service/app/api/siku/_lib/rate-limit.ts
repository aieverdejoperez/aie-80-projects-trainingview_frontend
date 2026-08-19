// Sliding-window rate limiter for Siku endpoints — Postgres-backed, in-memory fallback.
//
// [v1.1, SIKU_SPEC.md §11] Redis does not exist anywhere in this infra (OQ-SIKU-03).
// Hasta 2026-07-03 el Map en memoria era la ÚNICA implementación: correcta con una
// instancia, under-counts al escalar horizontalmente (cada réplica con sus buckets).
// Ahora, con SIKU_DATABASE_URL presente, la ventana vive en el Postgres propio
// (siku_rate_limit_hits, migración 005) y es compartida entre réplicas. El Map queda
// como fallback: sin BD, o si la query falla, se degrada a memoria — el rate-limit
// jamás tumba una request (mismo contrato §11.1 que el resto de _lib).
//
// Nota de concurrencia: el chequeo PG es read-then-insert en un solo statement (CTE);
// dos réplicas simultáneas pueden colarse un hit de más en el borde exacto del límite.
// Sobre-servir una request en la frontera es aceptable; under-counting sistemático (el
// problema real del Map) no lo era.
//
// Limits match SIKU_SPEC.md §11.

import { getPool } from "./db";

/** Subconjunto estructural de pg.Pool que usa esta capa (mismo patrón que PatternDb). */
export interface RateLimitDb {
	query(
		queryText: string,
		values?: unknown[],
	): Promise<{ rows: Array<Record<string, unknown>>; rowCount: number | null }>;
}

interface Bucket {
	timestamps: number[];
}

const buckets = new Map<string, Bucket>();

// Sin purga, el Map crece sin límite (una key por userId visto, para siempre). Sweep
// LAZY — sin timers globales (el proceso puede dormirse/reciclarse en Railway): cada
// SWEEP_EVERY_CALLS llamadas, o antes si el Map supera MAX_BUCKETS, se recorren los
// buckets y se borran los que ya no tienen timestamps vigentes en la ventana más
// larga configurada (SIKU_RATE_LIMITS).
const SWEEP_EVERY_CALLS = 1_000;
const MAX_BUCKETS = 10_000;
let callsSinceSweep = 0;

function sweepStaleBuckets(now: number): void {
	const longestWindowMs = Math.max(
		...Object.values(SIKU_RATE_LIMITS).map((r) => r.windowMs),
	);
	const cutoff = now - longestWindowMs;
	for (const [key, bucket] of buckets) {
		if (!bucket.timestamps.some((t) => t > cutoff)) buckets.delete(key);
	}
}

export interface RateLimitResult {
	allowed: boolean;
	remaining: number;
	retryAfterSeconds: number;
}

/** Camino en memoria — única implementación hasta 2026-07-03, hoy fallback sin BD. */
export function checkRateLimitInMemory(
	key: string,
	limit: number,
	windowMs: number,
): RateLimitResult {
	const now = Date.now();

	callsSinceSweep++;
	if (callsSinceSweep >= SWEEP_EVERY_CALLS || buckets.size > MAX_BUCKETS) {
		callsSinceSweep = 0;
		sweepStaleBuckets(now);
	}

	const windowStart = now - windowMs;
	const bucket = buckets.get(key) ?? { timestamps: [] };
	bucket.timestamps = bucket.timestamps.filter((t) => t > windowStart);

	// Bucket vacío tras el filtro → fuera del Map (si vuelve a llegar tráfico de esta
	// key, se recrea; mientras tanto no ocupa memoria).
	if (bucket.timestamps.length === 0) buckets.delete(key);

	if (bucket.timestamps.length >= limit) {
		buckets.set(key, bucket);
		const oldest = bucket.timestamps[0] as number;
		return {
			allowed: false,
			remaining: 0,
			retryAfterSeconds: Math.max(
				1,
				Math.ceil((oldest + windowMs - now) / 1000),
			),
		};
	}

	bucket.timestamps.push(now);
	buckets.set(key, bucket);
	return {
		allowed: true,
		remaining: limit - bucket.timestamps.length,
		retryAfterSeconds: 0,
	};
}

// Un solo statement: poda oportunista de hits fuera de la ventana + conteo + insert
// condicional (solo si el conteo no llegó al límite). Las CTEs comparten snapshot, así
// que `recent` no ve la poda del mismo statement — irrelevante: filtra por ventana.
const CHECK_SQL = `
WITH pruned AS (
  DELETE FROM siku_rate_limit_hits
   WHERE key = $1 AND ts <= now() - make_interval(secs => $2)
),
recent AS (
  SELECT count(*)::int AS hits, min(ts) AS oldest
    FROM siku_rate_limit_hits
   WHERE key = $1 AND ts > now() - make_interval(secs => $2)
),
inserted AS (
  INSERT INTO siku_rate_limit_hits (key)
  SELECT $1 FROM recent WHERE recent.hits < $3
  RETURNING 1
)
SELECT recent.hits, recent.oldest, EXISTS (SELECT 1 FROM inserted) AS allowed
  FROM recent`;

async function checkRateLimitInPostgres(
	key: string,
	limit: number,
	windowMs: number,
	pool: RateLimitDb,
): Promise<RateLimitResult> {
	const result = await pool.query(CHECK_SQL, [key, windowMs / 1000, limit]);
	const row = result.rows[0] as
		| { hits: number; oldest: Date | null; allowed: boolean }
		| undefined;
	if (!row) throw new Error("rate-limit query sin filas");

	if (row.allowed) {
		return {
			allowed: true,
			remaining: Math.max(0, limit - row.hits - 1),
			retryAfterSeconds: 0,
		};
	}
	const oldestMs = row.oldest ? new Date(row.oldest).getTime() : Date.now();
	return {
		allowed: false,
		remaining: 0,
		retryAfterSeconds: Math.max(
			1,
			Math.ceil((oldestMs + windowMs - Date.now()) / 1000),
		),
	};
}

/**
 * Chequeo de rate-limit compartido entre réplicas (PG) con degradación a memoria.
 * Firma async desde 2026-07-03 — todos los callers hacen `await`.
 */
export async function checkRateLimit(
	key: string,
	limit: number,
	windowMs: number,
	pool: RateLimitDb | null = getPool(),
): Promise<RateLimitResult> {
	if (!pool) return checkRateLimitInMemory(key, limit, windowMs);
	try {
		return await checkRateLimitInPostgres(key, limit, windowMs, pool);
	} catch (err) {
		console.error(
			"[siku] rate-limit PG falló (degradado a memoria — jamás tumba la request):",
			err instanceof Error ? err.message : err,
		);
		return checkRateLimitInMemory(key, limit, windowMs);
	}
}

/** SIKU_SPEC.md §11 rate limit table — one entry per endpoint group. */
export const SIKU_RATE_LIMITS = {
	/** POST /api/siku/stream — S1/S3/S4 combined. */
	stream: { limit: 30, windowMs: 60_000 },
	/** GET /api/siku/daily — cache makes this effectively ~1 real LLM call/day. */
	daily: { limit: 20, windowMs: 86_400_000 },
	/** POST /api/siku/mcp — service-level, not per-user. */
	mcp: { limit: 60, windowMs: 60_000 },
	/** /api/siku/admin/* — service-level (el caller es el BFF del back-office). */
	admin: { limit: 120, windowMs: 60_000 },
	/** POST /api/siku/feedback — F1 feedback capture (SIKU_LEARNING_SPEC.md §2.3). */
	feedback: { limit: 60, windowMs: 60_000 },
	/** GET/DELETE /api/siku/memory — F4 transparencia/borrado RGPD (LEARNING_SPEC §4.3). */
	memory: { limit: 30, windowMs: 60_000 },
	/** POST /api/siku/ingest/load — ingesta de carga (§9): 1-2/día en uso normal, 30/60s es holgado. */
	ingest: { limit: 30, windowMs: 60_000 },
	/**
	 * GET /api/siku/models — catálogo del proveedor + sonda de credencial.
	 * [2026-08-19] Bucket PROPIO a propósito. La primera versión reutilizaba el de
	 * `stream`, y eso significaba que refrescar el catálogo consumía la cuota de CHAT
	 * del usuario: 30 refrescos en un minuto lo dejaban sin poder hablar con SIKU. Un
	 * endpoint de diagnóstico jamás debe poder agotar la cuota del camino principal.
	 * 10/min es de sobra para un botón que se pulsa a mano.
	 */
	models: { limit: 10, windowMs: 60_000 },
} as const;

export function rateLimitKey(
	scope: keyof typeof SIKU_RATE_LIMITS,
	userId: string,
): string {
	return `siku:${scope}:${userId}`;
}
