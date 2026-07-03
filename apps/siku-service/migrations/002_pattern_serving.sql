-- 002_pattern_serving.sql — F3 Pattern Cache (SIKU_LEARNING_SPEC.md §3).
--
-- El DDL de §2.4 (001_core.sql) ya creó pattern_cache; esta migración añade lo que
-- el SERVIDO y la PROMOCIÓN necesitan y que el DDL original no traía:
--
-- 1. siku_turns.sport — la pattern_key (§3.1) incluye el deporte, pero el turno no
--    lo guardaba (solo viaja en SikuContext). Sin él no se puede recomputar la key.
-- 2. siku_turns.pattern_key — clave §3.1 estampada en cada turno 'generate' (y en
--    los turnos servidos desde caché). Es lo que permite agregar los accepts de
--    usuarios distintos POR PATRÓN en SQL (promoción §3.2) y atribuir el feedback
--    post-servido a su patrón (decay §3.4). Turnos servidos se distinguen por
--    model = 'pattern-cache'.
-- 3. Vista de hit-rate semanal (§3.5). Sobre siku_turns y no sobre usage_ledger:
--    el ledger no distingue request_kind, y la métrica del spec es
--    cache_hits / (cache_hits + llm_generates) — solo turnos 'generate'.
--
-- Filas F1/F2 previas quedan con NULL (nunca son candidatas a patrón).

ALTER TABLE siku_turns ADD COLUMN sport TEXT;
ALTER TABLE siku_turns ADD COLUMN pattern_key TEXT;

CREATE INDEX siku_turns_pattern_key_idx ON siku_turns (pattern_key)
  WHERE pattern_key IS NOT NULL;

CREATE VIEW siku_pattern_hit_rate_weekly AS
SELECT
  date_trunc('week', created_at)::date                          AS week,
  COUNT(*) FILTER (WHERE model = 'pattern-cache')               AS cache_hits,
  COUNT(*) FILTER (WHERE model <> 'pattern-cache')              AS llm_generates,
  ROUND(
    COUNT(*) FILTER (WHERE model = 'pattern-cache')::numeric
      / NULLIF(COUNT(*), 0),
    4
  )                                                             AS hit_rate
FROM siku_turns
WHERE request_kind = 'generate'
GROUP BY 1
ORDER BY 1;
