CREATE TABLE IF NOT EXISTS withdrawal_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles (id) ON DELETE CASCADE,
  amount_cents BIGINT NOT NULL CHECK (amount_cents > 0),
  pix_key TEXT NOT NULL,
  status transaction_status NOT NULL DEFAULT 'processing',
  venopag_ref TEXT,
  idempotency_key TEXT UNIQUE NOT NULL,
  is_first_withdrawal BOOLEAN NOT NULL DEFAULT FALSE,
  estimated_ready_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  failure_reason TEXT,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_withdrawal_user ON withdrawal_requests (user_id);
CREATE INDEX IF NOT EXISTS idx_withdrawal_status ON withdrawal_requests (status);
CREATE INDEX IF NOT EXISTS idx_withdrawal_venopag ON withdrawal_requests (venopag_ref);

ALTER TABLE withdrawal_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY withdrawal_select_own ON withdrawal_requests
  FOR SELECT USING (auth.uid() = user_id);