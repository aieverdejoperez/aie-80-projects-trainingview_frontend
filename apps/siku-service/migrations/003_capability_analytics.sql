-- 003_capability_analytics.sql — Catálogo de capacidades ↔ schema (petición Carles
-- 2026-07-03: "configurar toda la base de datos correctamente" — que el uso de CADA
-- capacidad de SIKU sea consultable en SQL sin escarbar JSONB a mano).
--
-- Auditoría previa (LEARNING_SPEC "Catálogo de capacidades ↔ schema"):
--   · tokens/coste por usuario  → usage_ledger                       (F1, ya consultable)
--   · interacción + feedback    → siku_turns + feedback_events        (F1, ya consultable)
--   · patrones comunitarios     → pattern_cache + siku_pattern_hit_rate_weekly (F3)
--   · memoria por atleta        → athlete_memory                      (F4, 1 fila/usuario)
--   · GAP: "cuánto se usa cada tool/capacidad" exigía deshacer el JSONB
--     siku_turns.tool_calls a mano en cada consulta.
--
-- Cierre del gap: UNA vista de agregación semanal sobre tool_calls (jsonb_array_elements
-- LATERAL). Vista y no columna generada/tabla materializada: cero duplicación de datos,
-- siempre consistente con el audit trail §12.3, y el volumen actual (beta) no justifica
-- materializar. Si algún día pesa: índice GIN sobre tool_calls o vista materializada
-- con refresh en el hook de feedback — decisión para entonces, con datos.

CREATE VIEW siku_tool_usage_weekly AS
SELECT
  date_trunc('week', t.created_at)::date AS week,
  t.surface,
  tc->>'name'                            AS tool,
  COUNT(*)                               AS calls,
  COUNT(DISTINCT t.id)                   AS turns,
  COUNT(DISTINCT t.user_id)              AS distinct_users
FROM siku_turns t
CROSS JOIN LATERAL jsonb_array_elements(t.tool_calls) AS tc
GROUP BY 1, 2, 3
ORDER BY 1, 2, 3;

COMMENT ON VIEW siku_tool_usage_weekly IS
  'Uso semanal de cada tool/capacidad de SIKU (platform.info, session.generate, …) derivado del audit trail siku_turns.tool_calls (§12.3). Fuente para el catálogo de capacidades del LEARNING_SPEC.';
