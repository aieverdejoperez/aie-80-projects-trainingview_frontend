-- Dominio Planning: sesiones de entrenamiento y biblioteca de ejercicios.

CREATE TABLE IF NOT EXISTS sessions_plan (
    id               TEXT PRIMARY KEY,
    athlete_id       TEXT NOT NULL,
    coach_id         TEXT,
    title            TEXT NOT NULL,
    date             TEXT NOT NULL,         -- ISO 8601
    duration_minutes INTEGER,
    activity_type    TEXT NOT NULL,
    description      TEXT,
    completed_at     TEXT,
    created_at       TEXT NOT NULL,
    updated_at       TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_sessions_plan_athlete ON sessions_plan(athlete_id);
CREATE INDEX IF NOT EXISTS idx_sessions_plan_date    ON sessions_plan(date);

CREATE TABLE IF NOT EXISTS exercises (
    id          TEXT PRIMARY KEY,
    name        TEXT NOT NULL,
    category    TEXT,
    description TEXT,
    video_url   TEXT,
    created_at  TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS session_exercises (
    id          TEXT PRIMARY KEY,
    session_id  TEXT NOT NULL REFERENCES sessions_plan(id) ON DELETE CASCADE,
    exercise_id TEXT NOT NULL REFERENCES exercises(id),
    sets        INTEGER,
    reps        INTEGER,
    weight_kg   REAL,
    duration_s  INTEGER,
    notes       TEXT,
    sort_order  INTEGER NOT NULL DEFAULT 0
);
