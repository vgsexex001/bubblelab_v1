-- Rode após schema.sql em instalações existentes.

CREATE TABLE IF NOT EXISTS demo_sessions (
  id TEXT PRIMARY KEY,
  balance_cents BIGINT NOT NULL DEFAULT 14200 CHECK (balance_cents >= 0),
  consecutive_losses INT NOT NULL DEFAULT 0,
  consecutive_wins INT NOT NULL DEFAULT 0,
  shots_since_loss INT NOT NULL DEFAULT 0,
  near_miss_pending BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS pending_rounds (
  id UUID PRIMARY KEY,
  owner_type TEXT NOT NULL CHECK (owner_type IN ('user', 'demo')),
  owner_id TEXT NOT NULL,
  target_outcome TEXT NOT NULL CHECK (
    target_outcome IN ('win', 'loss', 'near_miss', 'jackpot')
  ),
  bet_cents BIGINT NOT NULL CHECK (bet_cents > 0),
  multiplier NUMERIC(4, 2) NOT NULL DEFAULT 1.0,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_pending_rounds_owner ON pending_rounds (owner_type, owner_id);
CREATE INDEX IF NOT EXISTS idx_pending_rounds_expires ON pending_rounds (expires_at);

ALTER TABLE demo_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE pending_rounds ENABLE ROW LEVEL SECURITY;

-- Apenas service role / edge functions escrevem (sem policies públicas)