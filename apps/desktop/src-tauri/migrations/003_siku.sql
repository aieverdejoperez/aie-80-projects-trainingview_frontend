-- Historial de conversaciones con SIKU (LLM local).
-- Completamente privado, nunca sale del dispositivo.

CREATE TABLE IF NOT EXISTS siku_conversations (
    id         TEXT PRIMARY KEY,
    title      TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS siku_messages (
    id              TEXT PRIMARY KEY,
    conversation_id TEXT NOT NULL REFERENCES siku_conversations(id) ON DELETE CASCADE,
    role            TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
    content         TEXT NOT NULL,
    model           TEXT,                   -- nombre del modelo usado (ej. phi3.5)
    created_at      TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_siku_messages_conv ON siku_messages(conversation_id, created_at);
