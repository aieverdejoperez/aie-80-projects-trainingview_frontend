-- 006_athlete_load.sql — carga de entrenamiento REAL del atleta (SIKU_SPEC.md §9 /
-- LEARNING_SPEC, ingesta propia). El dato que le faltaba a SIKU para razonar de verdad:
-- hasta ahora S2/S1 solo veían perfil + calendario (plan), nunca fatiga/forma real.
--
-- Origen (regla dura: SIKU no le pide NADA a Pedro): el CLIENTE empuja lo que ya tiene
-- (el dashboard ya calcula CTL/ATL/TSB) a POST /api/siku/ingest/load → aquí. SIKU jamás
-- lee la BD de Pedro; esto es dominio propio de SIKU (amparado por la excepción v1.3).
--
-- Una fila por (user_id, day): el snapshot "a fecha de hoy". El servido de /daily lee la
-- fila más reciente. Cero PII: solo métricas agregadas, nunca GPS/FC crudos (§12.1).

CREATE TABLE athlete_load (
  user_id      UUID NOT NULL,
  day          DATE NOT NULL,
  tsb          REAL,                          -- Training Stress Balance (forma) = CTL − ATL
  ctl          REAL,                          -- Chronic Training Load (fondo, ~42d)
  atl          REAL,                          -- Acute Training Load (fatiga, ~7d)
  ramp_rate    REAL,                          -- cambio semanal de CTL
  sessions_7d  INT,                           -- sesiones completadas últimos 7 días
  tss_7d       REAL,                          -- TSS acumulado últimos 7 días
  last_session JSONB,                         -- AthleteLastSession (última completada) | null
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, day)
);
