-- 009_semantic_cache.sql — CACHÉ SEMÁNTICA (SIKU_SELF_IMPROVEMENT_STRATEGY.md, palanca #1).
--
-- El pattern cache F3 sirve sin LLM solo con pattern_key = HASH EXACTO de la petición
-- normalizada → "4x100 crol" y "400 variados crol" son misses distintos aunque el output
-- ideal sea el mismo. Esta migración añade la infra para un SEGUNDO intento por
-- SIMILITUD (embeddings) tras el miss exacto: columna de vector en pattern_cache + índice
-- HNSW. El lookup semántico va gated por SIKU_SEMANTIC_CACHE (default off) → con off, cero
-- cambio de comportamiento; esta migración solo prepara el esquema.
--
-- 1. Extensión pgvector (Railway Postgres la soporta).
-- 2. Columna embedding vector(1536) en pattern_cache (dimensión de text-embedding-3-small).
--    Se rellena SOLO para patrones de request_kind='generate' (el daily/F5 usa firma
--    discreta, no texto libre → no aplica). NULL = aún no embebido (no matchable).
-- 3. Índice HNSW por distancia coseno (vector_cosine_ops) para el vecino más cercano.
--    pgvector no indexa filas con embedding NULL, así que el índice cubre solo los
--    patrones ya embebidos.
-- 4. Columna match_kind en siku_turns: distingue un turno servido por hash EXACTO de uno
--    servido por SIMILITUD, para medir el lift del hit-rate (los turnos LLM la dejan NULL).

CREATE EXTENSION IF NOT EXISTS vector;

ALTER TABLE pattern_cache ADD COLUMN IF NOT EXISTS embedding vector(1536);

CREATE INDEX IF NOT EXISTS idx_pattern_cache_embedding
  ON pattern_cache USING hnsw (embedding vector_cosine_ops);

ALTER TABLE siku_turns ADD COLUMN IF NOT EXISTS match_kind TEXT;
