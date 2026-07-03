-- 001_core.sql — Postgres propio de siku-service (SIKU_LEARNING_SPEC.md §2.4, F1).
-- DDL literal del spec: 5 tablas. F1 escribe siku_turns + feedback_events +
-- usage_ledger; pattern_cache (F3) y athlete_memory (F4) se crean ya para no
-- fragmentar el DDL del spec en migraciones posteriores.
-- Aplicar con `npm run migrate:siku` (scripts/migrate.mjs — tabla schema_migrations).

CREATE TABLE siku_turns (
  id            UUID PRIMARY KEY,                -- el turnId del SSE metadata
  user_id       UUID NOT NULL,
  surface       TEXT NOT NULL,
  request_kind  TEXT NOT NULL,                   -- 'generate' | 'refine' | 'qa'
  tier          TEXT NOT NULL, model TEXT NOT NULL,
  escalated     BOOLEAN NOT NULL DEFAULT FALSE,  -- router v2 (§6)
  prompt_hash   TEXT NOT NULL,                   -- sha256 de la petición normalizada (§3.1)
  context_bucket TEXT NOT NULL,                  -- bucket discreto de contexto (§3.1)
  raw_request   TEXT,                            -- [D2 2026-07-03] se guarda TODO (retención/TTL se fija con la DPIA)
  output_blocks JSONB,                           -- propuesta emitida (necesario para cache/diffs)
  validator_errors INT NOT NULL DEFAULT 0, validator_warnings INT NOT NULL DEFAULT 0,
  input_tokens  INT, output_tokens INT, latency_ms INT,
  tool_calls    JSONB NOT NULL DEFAULT '[]',     -- [{name, ts}] → ESTO es el audit trail §12.3
  kb_version    TEXT NOT NULL,                   -- hash del KB+prompt vigente (invalidación §3.4)
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX ON siku_turns (user_id, created_at);
CREATE INDEX ON siku_turns (prompt_hash);

CREATE TABLE feedback_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  turn_id UUID NOT NULL REFERENCES siku_turns(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('accepted','accepted_with_edits','rejected','regenerated','rating')),
  edit_diff JSONB, rating SMALLINT CHECK (rating IN (1,-1)),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (turn_id, kind)                          -- 1 voto por tipo y turno (anti-spam)
);

CREATE TABLE usage_ledger (                       -- resuelve §11.1 sin Pedro
  user_id UUID NOT NULL, day DATE NOT NULL, model TEXT NOT NULL,
  input_tokens BIGINT NOT NULL DEFAULT 0, output_tokens BIGINT NOT NULL DEFAULT 0,
  turns INT NOT NULL DEFAULT 0, cache_hits INT NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, day, model)               -- UPSERT incremental tras cada turno
);

CREATE TABLE pattern_cache (                      -- §3
  pattern_key TEXT PRIMARY KEY,                   -- hash exacto definido en §3.1
  sport TEXT NOT NULL, request_kind TEXT NOT NULL, context_bucket TEXT NOT NULL,
  blocks JSONB NOT NULL, notation_preview TEXT NOT NULL,
  source_turn_id UUID REFERENCES siku_turns(id),
  status TEXT NOT NULL DEFAULT 'candidate' CHECK (status IN ('candidate','active','retired')),
  distinct_accepting_users INT NOT NULL DEFAULT 0,
  first_accept_at TIMESTAMPTZ, promoted_at TIMESTAMPTZ,
  hit_count INT NOT NULL DEFAULT 0, post_serve_accepts INT NOT NULL DEFAULT 0, post_serve_rejects INT NOT NULL DEFAULT 0,
  kb_version TEXT NOT NULL, updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE athlete_memory (                     -- §4
  user_id UUID PRIMARY KEY,
  facts JSONB NOT NULL DEFAULT '{}',              -- shape en §4.1
  consent_at TIMESTAMPTZ,                         -- NULL = no consintió → no se escribe nada
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
