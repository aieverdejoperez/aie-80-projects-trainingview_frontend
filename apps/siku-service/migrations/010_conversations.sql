CREATE TABLE IF NOT EXISTS siku_conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL,
  surface TEXT NOT NULL DEFAULT 'global_assistant',
  title TEXT,
  status TEXT NOT NULL DEFAULT 'open',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  message_count INTEGER NOT NULL DEFAULT 0
);

ALTER TABLE siku_turns ADD COLUMN IF NOT EXISTS conversation_id UUID REFERENCES siku_conversations(id);
CREATE INDEX IF NOT EXISTS idx_siku_turns_conversation ON siku_turns(conversation_id);
CREATE INDEX IF NOT EXISTS idx_siku_conversations_user ON siku_conversations(user_id, updated_at DESC);
