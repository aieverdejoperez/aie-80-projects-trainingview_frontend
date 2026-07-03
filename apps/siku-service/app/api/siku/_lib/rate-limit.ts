// In-memory sliding-window rate limiter for Siku endpoints.
//
// [v1.1, SIKU_SPEC.md §11] Redis does not exist anywhere in this infra today. This
// in-memory Map is the ONLY implementation for Phase 1/2, not an optional fallback. It
// is correct for a single instance and silently under-counts (each replica has its own
// buckets) the moment this service scales horizontally on Railway — track adding real
// Redis before that happens (OQ-SIKU-03).
//
// Limits match SIKU_SPEC.md §11.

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
  const longestWindowMs = Math.max(...Object.values(SIKU_RATE_LIMITS).map((r) => r.windowMs));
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

export function checkRateLimit(key: string, limit: number, windowMs: number): RateLimitResult {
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
      retryAfterSeconds: Math.max(1, Math.ceil((oldest + windowMs - now) / 1000)),
    };
  }

  bucket.timestamps.push(now);
  buckets.set(key, bucket);
  return { allowed: true, remaining: limit - bucket.timestamps.length, retryAfterSeconds: 0 };
}

/** SIKU_SPEC.md §11 rate limit table — one entry per endpoint group. */
export const SIKU_RATE_LIMITS = {
  /** POST /api/siku/stream — S1/S3/S4 combined. */
  stream: { limit: 30, windowMs: 60_000 },
  /** GET /api/siku/daily — cache makes this effectively ~1 real LLM call/day. */
  daily: { limit: 20, windowMs: 86_400_000 },
  /** POST /api/siku/mcp — service-level, not per-user. */
  mcp: { limit: 60, windowMs: 60_000 },
  /** POST /api/siku/feedback — F1 feedback capture (SIKU_LEARNING_SPEC.md §2.3). */
  feedback: { limit: 60, windowMs: 60_000 },
  /** GET/DELETE /api/siku/memory — F4 transparencia/borrado RGPD (LEARNING_SPEC §4.3). */
  memory: { limit: 30, windowMs: 60_000 },
} as const;

export function rateLimitKey(scope: keyof typeof SIKU_RATE_LIMITS, userId: string): string {
  return `siku:${scope}:${userId}`;
}
