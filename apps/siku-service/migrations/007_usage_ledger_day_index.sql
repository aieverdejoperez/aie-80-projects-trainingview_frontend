-- 007_usage_ledger_day_index.sql — índice para el circuit breaker de coste GLOBAL
-- (SIKU_SPEC.md §11, 2026-07-05).
--
-- El tope per-usuario consulta por (user_id, day) y usa la PK. El tope GLOBAL suma
-- output_tokens de TODOS los usuarios del día (WHERE day = CURRENT_DATE), donde la PK
-- (user_id, day, model) no ayuda (day es la 2ª columna). Este índice hace que ese SUM
-- sea un scan acotado al día en vez de recorrer todo el histórico del ledger a medida
-- que crece.

CREATE INDEX idx_usage_ledger_day ON usage_ledger (day);
