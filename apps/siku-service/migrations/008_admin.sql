-- 008_admin.sql — panel de administración de SIKU en el back-office (SIKU_SPEC §13.5).
--
-- 1. Vista de feedback semanal por superficie/kind: el panel agrega ratios
--    accepted/rejected/rating sin recomputar el JOIN en cada request. Sobre
--    feedback_events JOIN siku_turns (surface vive en el turno, no en el evento).
-- 2. Índice por created_at en feedback_events: la vista (y cualquier filtro temporal
--    del panel) corta por fecha; sin índice sería seq scan del histórico completo.
-- 3. siku_admin_settings: ajustes operables en runtime desde el back-office. Primer
--    ajuste real: kill_switch (apagar /stream, /daily y los tools LLM del MCP sin
--    redeploy). key/value JSONB para no migrar por cada ajuste nuevo.

CREATE INDEX IF NOT EXISTS idx_feedback_events_created_at ON feedback_events (created_at);

CREATE OR REPLACE VIEW siku_feedback_weekly AS
SELECT
  date_trunc('week', fe.created_at)::date AS week,
  st.surface                              AS surface,
  fe.kind                                 AS kind,
  COUNT(*)                                AS count
FROM feedback_events fe
JOIN siku_turns st ON st.id = fe.turn_id
GROUP BY 1, 2, 3
ORDER BY 1, 2, 3;

CREATE TABLE IF NOT EXISTS siku_admin_settings (
  key            TEXT PRIMARY KEY,
  value          JSONB NOT NULL,
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_reason TEXT
);
