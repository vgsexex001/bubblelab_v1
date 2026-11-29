-- BubbleLab — Supabase / PostgreSQL schema
-- Run in Supabase SQL Editor or via migration tooling.

-- Extensions
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Custom types
CREATE TYPE user_tier AS ENUM ('bronze', 'silver', 'gold');
CREATE TYPE game_status AS ENUM ('playing', 'won', 'lost');
CREATE TYPE transaction_type AS ENUM ('deposit', 'withdrawal', 'win', 'loss', 'bonus');
CREATE TYPE transaction_status AS ENUM (
  'pending',
  'processing',
  'completed',
  'failed',
  'refunded',
  'chargeback'
);
CREATE TYPE bonus_status AS ENUM ('active', 'used', 'expired');

-- Profiles (extends auth.users)
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  username TEXT UNIQUE,
  balance_cents BIGINT NOT NULL DEFAULT 0 CHECK (balance_cents >= 0),
  tier user_tier NOT NULL DEFAULT 'bronze',
  total_invested_cents BIGINT NOT NULL DEFAULT 0,
  withdrawals_frozen BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE games (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles (id) ON DELETE CASCADE,
  level INT NOT NULL DEFAULT 1,
  status game_status NOT NULL DEFAULT 'playing',
  score INT NOT NULL DEFAULT 0,
  multiplier NUMERIC(4, 2) NOT NULL DEFAULT 1.0,
  heat_streak INT NOT NULL DEFAULT 0,
  target_outcome TEXT CHECK (target_outcome IN ('win', 'loss', 'near_miss', 'jackpot')),
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ended_at TIMESTAMPTZ,
  payout_cents BIGINT NOT NULL DEFAULT 0
);

CREATE INDEX idx_games_user_id ON games (user_id);
CREATE INDEX idx_games_status ON games (status);

CREATE TABLE transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles (id) ON DELETE CASCADE,
  type transaction_type NOT NULL,
  amount_cents BIGINT NOT NULL,
  currency TEXT NOT NULL DEFAULT 'BRL',
  payment_provider TEXT,
  venopag_ref TEXT,
  idempotency_key TEXT UNIQUE,
  status transaction_status NOT NULL DEFAULT 'pending',
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_transactions_user_id ON transactions (user_id);
CREATE INDEX idx_transactions_venopag_ref ON transactions (venopag_ref);
CREATE INDEX idx_transactions_idempotency ON transactions (idempotency_key);

CREATE TABLE behavioral_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles (id) ON DELETE SET NULL,
  event_type TEXT NOT NULL,
  payload_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_behavioral_events_user ON behavioral_events (user_id);
CREATE INDEX idx_behavioral_events_type ON behavioral_events (event_type);

CREATE TABLE bonuses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles (id) ON DELETE CASCADE,
  amount_cents BIGINT NOT NULL CHECK (amount_cents > 0),
  expires_at TIMESTAMPTZ NOT NULL,
  status bonus_status NOT NULL DEFAULT 'active',
  source TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_bonuses_user_active ON bonuses (user_id, status) WHERE status = 'active';

CREATE TABLE processed_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_type TEXT NOT NULL,
  venopag_ref TEXT NOT NULL,
  processed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (event_type, venopag_ref)
);

-- House edge / session RNG seed (server-side only)
CREATE TABLE player_session_stats (
  user_id UUID PRIMARY KEY REFERENCES profiles (id) ON DELETE CASCADE,
  consecutive_losses INT NOT NULL DEFAULT 0,
  consecutive_wins INT NOT NULL DEFAULT 0,
  shots_since_loss INT NOT NULL DEFAULT 0,
  last_big_win_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Live ticker (mix of real wins; admin can seed simulated rows)
CREATE TABLE public_wins_ticker (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  display_name TEXT NOT NULL,
  amount_cents BIGINT NOT NULL,
  country_code TEXT DEFAULT 'BR',
  is_simulated BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Auto-update updated_at
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER transactions_updated_at
  BEFORE UPDATE ON transactions
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- New auth user → profile
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO profiles (id, email, username)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'username', split_part(NEW.email, '@', 1))
  );
  INSERT INTO player_session_stats (user_id) VALUES (NEW.id);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- Atomic balance credit (deposits / wins)
CREATE OR REPLACE FUNCTION credit_balance(
  p_user_id UUID,
  p_amount_cents BIGINT
)
RETURNS profiles AS $$
DECLARE
  r profiles;
BEGIN
  IF p_amount_cents <= 0 THEN
    RAISE EXCEPTION 'amount must be positive';
  END IF;
  UPDATE profiles
  SET balance_cents = balance_cents + p_amount_cents
  WHERE id = p_user_id
  RETURNING * INTO r;
  RETURN r;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Atomic balance debit (bets / withdrawals)
CREATE OR REPLACE FUNCTION debit_balance(
  p_user_id UUID,
  p_amount_cents BIGINT
)
RETURNS profiles AS $$
DECLARE
  r profiles;
BEGIN
  IF p_amount_cents <= 0 THEN
    RAISE EXCEPTION 'amount must be positive';
  END IF;
  UPDATE profiles
  SET balance_cents = balance_cents - p_amount_cents
  WHERE id = p_user_id AND balance_cents >= p_amount_cents
  RETURNING * INTO r;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'insufficient balance';
  END IF;
  RETURN r;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Sessões demo anônimas e rodadas pendentes (serverless-safe)
CREATE TABLE demo_sessions (
  id TEXT PRIMARY KEY,
  balance_cents BIGINT NOT NULL DEFAULT 14200 CHECK (balance_cents >= 0),
  consecutive_losses INT NOT NULL DEFAULT 0,
  consecutive_wins INT NOT NULL DEFAULT 0,
  shots_since_loss INT NOT NULL DEFAULT 0,
  near_miss_pending BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE pending_rounds (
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

CREATE INDEX idx_pending_rounds_owner ON pending_rounds (owner_type, owner_id);
CREATE INDEX idx_pending_rounds_expires ON pending_rounds (expires_at);

CREATE TABLE withdrawal_requests (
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

CREATE INDEX idx_withdrawal_user ON withdrawal_requests (user_id);
CREATE INDEX idx_withdrawal_status ON withdrawal_requests (status);

-- RLS
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE games ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE behavioral_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE bonuses ENABLE ROW LEVEL SECURITY;
ALTER TABLE processed_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE player_session_stats ENABLE ROW LEVEL SECURITY;
ALTER TABLE public_wins_ticker ENABLE ROW LEVEL SECURITY;
ALTER TABLE demo_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE pending_rounds ENABLE ROW LEVEL SECURITY;
ALTER TABLE withdrawal_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY withdrawal_select_own ON withdrawal_requests
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY profiles_select_own ON profiles
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY profiles_update_own ON profiles
  FOR UPDATE USING (auth.uid() = id);

CREATE POLICY games_all_own ON games
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY transactions_select_own ON transactions
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY behavioral_insert_own ON behavioral_events
  FOR INSERT WITH CHECK (auth.uid() = user_id OR user_id IS NULL);

CREATE POLICY behavioral_select_own ON behavioral_events
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY bonuses_select_own ON bonuses
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY ticker_public_read ON public_wins_ticker
  FOR SELECT USING (TRUE);

-- Service role bypasses RLS for webhooks / edge functions

-- Admin role (optional): grant via custom claim app_metadata.role = 'admin'
CREATE POLICY admin_all_profiles ON profiles
  FOR ALL USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

CREATE POLICY admin_all_games ON games
  FOR ALL USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

CREATE POLICY admin_all_transactions ON transactions
  FOR ALL USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');