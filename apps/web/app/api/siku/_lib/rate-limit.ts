// In-memory sliding-window rate limiter for Siku endpoints.
//
// [v1.1, SIKU_SPEC.md §11] Redis does not exist anywhere in this infra today (no
// redis/ioredis/@upstash dependency in the monorepo, no Redis service in the backend's
// docker-compose). This in-memory Map is the ONLY implementation for Phase 1, not an
// optional fallback. It is correct for a single Next.js instance and silently
// under-counts (each replica has its own buckets) the moment apps/web scales
// horizontally on Railway — track adding real Redis before that happens (OQ-SIKU-03).
//
// Limits match SIKU_SPEC.md §11.

interface Bucket {
  timestamps: number[];
}

const buckets = new Map<string, Bucket>();

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

export function checkRateLimit(key: string, limit: number, windowMs: number): RateLimitResult {
  const now = Date.now();
  const windowStart = now - windowMs;
  const bucket = buckets.get(key) ?? { timestamps: [] };
  bucket.timestamps = bucket.timestamps.filter((t) => t > windowStart);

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
} as const;

export function rateLimitKey(scope: keyof typeof SIKU_RATE_LIMITS, userId: string): string {
  return `siku:${scope}:${userId}`;
}
