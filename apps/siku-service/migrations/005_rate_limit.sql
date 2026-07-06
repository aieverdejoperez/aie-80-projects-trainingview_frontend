-- 005_rate_limit.sql — rate-limit persistente multi-réplica (SIKU_SPEC.md §11, cierra OQ-SIKU-03).
--
-- El limitador de _lib/rate-limit.ts era SOLO un Map en memoria: correcto con una
-- instancia, under-counts en cuanto beta-siku escale horizontalmente en Railway (cada
-- réplica con sus propios buckets). El spec pedía Redis; Redis no existe en esta infra
-- ([v1.1] §11) — el equivalente durable es el Postgres propio de SIKU, que ya es
-- compartido entre réplicas por construcción.
--
-- Diseño: una fila por hit (sliding window real, misma semántica que el Map). La poda
-- es oportunista por key en cada chequeo (DELETE de hits fuera de la ventana), así la
-- tabla queda acotada a (keys activas × limit). Sin SIKU_DATABASE_URL o con la query
-- fallando, rate-limit.ts degrada al Map en memoria — jamás bloquea el servicio.

CREATE TABLE siku_rate_limit_hits (
  key TEXT NOT NULL,                          -- rateLimitKey: "siku:<scope>:<userId>"
  ts  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_siku_rate_limit_hits_key_ts ON siku_rate_limit_hits (key, ts);
