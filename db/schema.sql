CREATE TABLE IF NOT EXISTS app_2139_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  full_name TEXT,
  avatar_url TEXT,
  tier TEXT NOT NULL DEFAULT 'free' CHECK (tier IN ('free', 'pro', 'enterprise')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS app_2139_subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  stripe_subscription_id TEXT UNIQUE,
  stripe_customer_id TEXT UNIQUE NOT NULL,
  stripe_price_id TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('active', 'canceled', 'incomplete', 'incomplete_expired', 'past_due', 'unpaid', 'trialing')),
  current_period_start TIMESTAMPTZ NOT NULL,
  current_period_end TIMESTAMPTZ NOT NULL,
  cancel_at_period_end BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS app_2139_payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  stripe_payment_intent_id TEXT UNIQUE NOT NULL,
  amount INTEGER NOT NULL,
  currency TEXT NOT NULL DEFAULT 'usd',
  status TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_app_2139_profiles_user_id ON app_2139_profiles(user_id);
CREATE INDEX IF NOT EXISTS idx_app_2139_subscriptions_user_id ON app_2139_subscriptions(user_id);
CREATE INDEX IF NOT EXISTS idx_app_2139_subscriptions_status ON app_2139_subscriptions(status);
CREATE INDEX IF NOT EXISTS idx_app_2139_subscriptions_stripe_customer_id ON app_2139_subscriptions(stripe_customer_id);
CREATE INDEX IF NOT EXISTS idx_app_2139_payments_user_id ON app_2139_payments(user_id);

ALTER TABLE app_2139_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE app_2139_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE app_2139_payments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own profile" ON app_2139_profiles;
CREATE POLICY "Users can view own profile" ON app_2139_profiles
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own profile" ON app_2139_profiles;
CREATE POLICY "Users can update own profile" ON app_2139_profiles
  FOR UPDATE USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own profile" ON app_2139_profiles;
CREATE POLICY "Users can insert own profile" ON app_2139_profiles
  FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own profile" ON app_2139_profiles;
CREATE POLICY "Users can delete own profile" ON app_2139_profiles
  FOR DELETE USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can view own subscriptions" ON app_2139_subscriptions;
CREATE POLICY "Users can view own subscriptions" ON app_2139_subscriptions
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own subscription" ON app_2139_subscriptions;
CREATE POLICY "Users can insert own subscription" ON app_2139_subscriptions
  FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own subscription" ON app_2139_subscriptions;
CREATE POLICY "Users can update own subscription" ON app_2139_subscriptions
  FOR UPDATE USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own subscription" ON app_2139_subscriptions;
CREATE POLICY "Users can delete own subscription" ON app_2139_subscriptions
  FOR DELETE USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can view own payments" ON app_2139_payments;
CREATE POLICY "Users can view own payments" ON app_2139_payments
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own payment" ON app_2139_payments;
CREATE POLICY "Users can insert own payment" ON app_2139_payments
  FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own payment" ON app_2139_payments;
CREATE POLICY "Users can update own payment" ON app_2139_payments
  FOR UPDATE USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own payment" ON app_2139_payments;
CREATE POLICY "Users can delete own payment" ON app_2139_payments
  FOR DELETE USING (auth.uid() = user_id);

-- Add tables to realtime publication
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'app_2139_profiles'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.app_2139_profiles;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'app_2139_subscriptions'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.app_2139_subscriptions;
  END IF;
END $$;

-- No need to publish payments for realtime

-- Trigger to auto-create profile on auth user creation
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.app_2139_profiles (user_id, email, full_name, avatar_url, tier)
  VALUES (
    NEW.id,
    NEW.email,
    NEW.raw_user_meta_data->>'full_name',
    NEW.raw_user_meta_data->>'avatar_url',
    'free'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();