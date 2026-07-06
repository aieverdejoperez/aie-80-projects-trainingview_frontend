-- 004_daily_cache.sql — S2 Daily Recommender (SIKU_SPEC.md §4.2, Fase 3).
--
-- Caché diaria por usuario de GET /api/siku/daily. El spec la describía como key
-- Redis `siku:daily:{userId}:{YYYY-MM-DD}` con TTL a medianoche; Redis no existe en
-- esta infra ([v1.1] §11), así que el equivalente durable es una fila (user_id, day)
-- con payload JSONB — el "TTL" es el propio day (el servido compara contra la fecha
-- UTC del servidor) y un DELETE oportunista poda filas > 7 días (_lib/daily-cache.ts).
--
-- NO es el registro analítico de S2 (eso es siku_turns, principio A5): es solo caché
-- para que la 2ª..20ª request del día (rate limit §11) no paguen LLM.

CREATE TABLE siku_daily_cache (
  user_id    UUID NOT NULL,
  day        DATE NOT NULL,
  payload    JSONB NOT NULL,                 -- DailyCachePayload (respuesta sin model_tier)
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, day)
);
