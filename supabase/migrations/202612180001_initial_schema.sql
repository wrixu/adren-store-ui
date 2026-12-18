-- ============================================================================
-- ADREN STORE (متجر أدرين) — Production Full-Stack Schema, RLS, Storage & RPCs
-- Target: Supabase PostgreSQL
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;

-- ----------------------------------------------------------------------------
-- 1. SEQUENCES FOR HUMAN-READABLE CODES
-- ----------------------------------------------------------------------------
CREATE SEQUENCE IF NOT EXISTS public.order_number_seq START 10001;
CREATE SEQUENCE IF NOT EXISTS public.deposit_code_seq START 5001;
CREATE SEQUENCE IF NOT EXISTS public.tx_code_seq START 80001;
CREATE SEQUENCE IF NOT EXISTS public.ticket_code_seq START 1001;

-- ----------------------------------------------------------------------------
-- 2. TABLES
-- ----------------------------------------------------------------------------

-- Singleton store configuration
CREATE TABLE IF NOT EXISTS public.store_settings (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  usd_to_syp_rate NUMERIC(12,4) NOT NULL DEFAULT 15200.0000 CHECK (usd_to_syp_rate > 0),
  store_name_ar TEXT NOT NULL DEFAULT 'متجر أدرين',
  store_name_en TEXT NOT NULL DEFAULT 'ADREN STORE',
  hero_banner_title_ar TEXT NOT NULL DEFAULT 'اشحن ألعابك وبطاقاتك في ثوانٍ.',
  hero_banner_title_en TEXT NOT NULL DEFAULT 'Top Up Games & Digital Keys in Seconds.',
  hero_banner_subtitle_ar TEXT NOT NULL DEFAULT 'شحن ID فوري، بطاقات رقمية أصلية، واشتراكات AI بضمان كامل.',
  hero_banner_subtitle_en TEXT NOT NULL DEFAULT 'Direct Player ID delivery, official gift cards, and AI subscriptions with full warranty.',
  promo_banner_enabled BOOLEAN NOT NULL DEFAULT false,
  promo_banner_text_ar TEXT NOT NULL DEFAULT '',
  promo_banner_text_en TEXT NOT NULL DEFAULT '',
  live_ticker_enabled BOOLEAN NOT NULL DEFAULT true,
  telegram_support_url TEXT NOT NULL DEFAULT '',
  whatsapp_support_number TEXT NOT NULL DEFAULT '',
  faq_content JSONB NOT NULL DEFAULT '[]'::jsonb,
  terms_content_ar TEXT NOT NULL DEFAULT '',
  terms_content_en TEXT NOT NULL DEFAULT '',
  refund_policy_ar TEXT NOT NULL DEFAULT '',
  refund_policy_en TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Customer & Admin profiles linked to auth.users
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  full_name TEXT NOT NULL DEFAULT '',
  telegram_username TEXT NOT NULL DEFAULT '',
  avatar_url TEXT NOT NULL DEFAULT '',
  role TEXT NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'admin')),
  vip_tier TEXT NOT NULL DEFAULT 'standard' CHECK (vip_tier IN ('standard', 'silver', 'emerald_noir')),
  vip_discount_percent NUMERIC(5,2) NOT NULL DEFAULT 0.00 CHECK (vip_discount_percent >= 0 AND vip_discount_percent <= 50),
  balance_usd NUMERIC(12,4) NOT NULL DEFAULT 0.0000 CHECK (balance_usd >= 0),
  total_spent_usd NUMERIC(12,4) NOT NULL DEFAULT 0.0000 CHECK (total_spent_usd >= 0),
  orders_count INTEGER NOT NULL DEFAULT 0 CHECK (orders_count >= 0),
  is_banned BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Product categories
CREATE TABLE IF NOT EXISTS public.categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  name_ar TEXT NOT NULL,
  name_en TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Products catalog
CREATE TABLE IF NOT EXISTS public.products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  category_id UUID NOT NULL REFERENCES public.categories(id) ON DELETE RESTRICT,
  name_ar TEXT NOT NULL,
  name_en TEXT NOT NULL,
  brand_tag TEXT NOT NULL,
  subtitle_ar TEXT NOT NULL DEFAULT '',
  subtitle_en TEXT NOT NULL DEFAULT '',
  delivery_type TEXT NOT NULL CHECK (delivery_type IN ('id_topup', 'digital_code', 'external_api')),
  delivery_speed_ar TEXT NOT NULL DEFAULT 'فوري',
  delivery_speed_en TEXT NOT NULL DEFAULT 'Instant',
  image_url TEXT NOT NULL DEFAULT '',
  accent_hex TEXT NOT NULL DEFAULT '#10B981',
  surface_tint TEXT NOT NULL DEFAULT '#121821',
  custom_fields JSONB NOT NULL DEFAULT '[]'::jsonb,
  supplier_config JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_featured BOOLEAN NOT NULL DEFAULT false,
  is_best_seller BOOLEAN NOT NULL DEFAULT false,
  is_active BOOLEAN NOT NULL DEFAULT true,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Product denominations / packages (retail & VIP pricing)
CREATE TABLE IF NOT EXISTS public.product_packages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  slug TEXT NOT NULL,
  label_ar TEXT NOT NULL,
  label_en TEXT NOT NULL,
  price_usd NUMERIC(12,4) NOT NULL CHECK (price_usd > 0),
  silver_price_usd NUMERIC(12,4) NULL CHECK (silver_price_usd IS NULL OR silver_price_usd > 0),
  noir_price_usd NUMERIC(12,4) NULL CHECK (noir_price_usd IS NULL OR noir_price_usd > 0),
  manual_stock INTEGER NOT NULL DEFAULT 0 CHECK (manual_stock >= 0),
  low_stock_threshold INTEGER NOT NULL DEFAULT 5 CHECK (low_stock_threshold >= 0),
  is_popular BOOLEAN NOT NULL DEFAULT false,
  is_active BOOLEAN NOT NULL DEFAULT true,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (product_id, slug)
);

-- Strictly admin-only wholesale costs (never exposed to customers)
CREATE TABLE IF NOT EXISTS public.product_package_costs (
  package_id UUID PRIMARY KEY REFERENCES public.product_packages(id) ON DELETE CASCADE,
  cost_usd NUMERIC(12,4) NOT NULL DEFAULT 0.0000 CHECK (cost_usd >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Payment methods (managed via /admin)
CREATE TABLE IF NOT EXISTS public.payment_methods (
  id TEXT PRIMARY KEY,
  name_ar TEXT NOT NULL,
  name_en TEXT NOT NULL,
  instructions_ar TEXT NOT NULL DEFAULT '',
  instructions_en TEXT NOT NULL DEFAULT '',
  account_address TEXT NOT NULL DEFAULT '',
  account_label_ar TEXT NOT NULL DEFAULT '',
  account_label_en TEXT NOT NULL DEFAULT '',
  fee_percent NUMERIC(5,2) NOT NULL DEFAULT 0.00 CHECK (fee_percent >= 0 AND fee_percent <= 50),
  bonus_percent NUMERIC(5,2) NOT NULL DEFAULT 0.00 CHECK (bonus_percent >= 0 AND bonus_percent <= 50),
  min_deposit_usd NUMERIC(12,4) NOT NULL DEFAULT 1.0000 CHECK (min_deposit_usd > 0),
  max_deposit_usd NUMERIC(12,4) NOT NULL DEFAULT 5000.0000 CHECK (max_deposit_usd >= min_deposit_usd),
  mode TEXT NOT NULL DEFAULT 'manual' CHECK (mode IN ('manual', 'auto')),
  is_enabled BOOLEAN NOT NULL DEFAULT false,
  sort_order INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Deposit requests with strict UNIQUE (payment_method, transaction_ref)
CREATE TABLE IF NOT EXISTS public.deposits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  deposit_code TEXT NOT NULL UNIQUE DEFAULT ('DEP-' || nextval('public.deposit_code_seq')),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  payment_method TEXT NOT NULL REFERENCES public.payment_methods(id),
  amount_usd NUMERIC(12,4) NOT NULL CHECK (amount_usd > 0),
  fee_usd NUMERIC(12,4) NOT NULL DEFAULT 0.0000 CHECK (fee_usd >= 0),
  bonus_usd NUMERIC(12,4) NOT NULL DEFAULT 0.0000 CHECK (bonus_usd >= 0),
  net_credit_usd NUMERIC(12,4) NOT NULL CHECK (net_credit_usd > 0),
  exchange_rate_snapshot NUMERIC(12,4) NOT NULL,
  transaction_ref TEXT NOT NULL CHECK (length(btrim(transaction_ref)) >= 3),
  receipt_path TEXT NOT NULL DEFAULT '',
  user_note TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  admin_note TEXT NOT NULL DEFAULT '',
  rejection_reason TEXT NOT NULL DEFAULT '',
  reviewed_by UUID NULL REFERENCES public.profiles(id),
  reviewed_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT deposits_unique_method_ref UNIQUE (payment_method, transaction_ref)
);

-- Orders with immutable price & exchange-rate snapshots + idempotency key
CREATE TABLE IF NOT EXISTS public.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number TEXT NOT NULL UNIQUE DEFAULT ('ADR-' || nextval('public.order_number_seq')),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
  package_id UUID NOT NULL REFERENCES public.product_packages(id) ON DELETE RESTRICT,
  quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity >= 1 AND quantity <= 20),
  idempotency_key TEXT NOT NULL,
  product_name_ar TEXT NOT NULL,
  product_name_en TEXT NOT NULL,
  package_label_ar TEXT NOT NULL,
  package_label_en TEXT NOT NULL,
  delivery_type TEXT NOT NULL CHECK (delivery_type IN ('id_topup', 'digital_code', 'external_api')),
  unit_price_usd NUMERIC(12,4) NOT NULL CHECK (unit_price_usd > 0),
  total_price_usd NUMERIC(12,4) NOT NULL CHECK (total_price_usd > 0),
  exchange_rate_snapshot NUMERIC(12,4) NOT NULL CHECK (exchange_rate_snapshot > 0),
  vip_tier_snapshot TEXT NOT NULL DEFAULT 'standard',
  target_inputs JSONB NOT NULL DEFAULT '{}'::jsonb,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'rejected')),
  delivery_note TEXT NOT NULL DEFAULT '',
  rejection_reason TEXT NOT NULL DEFAULT '',
  refunded_at TIMESTAMPTZ NULL,
  processed_by UUID NULL REFERENCES public.profiles(id),
  processed_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT orders_unique_user_idempotency UNIQUE (user_id, idempotency_key)
);

-- Admin-only order cost & profit snapshot (never readable by customers)
CREATE TABLE IF NOT EXISTS public.order_costs (
  order_id UUID PRIMARY KEY REFERENCES public.orders(id) ON DELETE CASCADE,
  unit_cost_usd NUMERIC(12,4) NOT NULL DEFAULT 0.0000 CHECK (unit_cost_usd >= 0),
  total_cost_usd NUMERIC(12,4) NOT NULL DEFAULT 0.0000 CHECK (total_cost_usd >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Digital Code Vault (atomic FOR UPDATE SKIP LOCKED claiming)
CREATE TABLE IF NOT EXISTS public.digital_codes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  package_id UUID NOT NULL REFERENCES public.product_packages(id) ON DELETE CASCADE,
  code TEXT NOT NULL CHECK (length(btrim(code)) >= 3),
  status TEXT NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'claimed', 'revoked')),
  claimed_order_id UUID NULL REFERENCES public.orders(id) ON DELETE SET NULL,
  claimed_by UUID NULL REFERENCES public.profiles(id) ON DELETE SET NULL,
  claimed_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT digital_codes_unique_pkg_code UNIQUE (package_id, code)
);

CREATE INDEX IF NOT EXISTS idx_digital_codes_available
  ON public.digital_codes (package_id, created_at)
  WHERE status = 'available';

CREATE INDEX IF NOT EXISTS idx_digital_codes_owner
  ON public.digital_codes (claimed_by, claimed_order_id)
  WHERE status = 'claimed';

-- Double-entry Wallet Ledger
CREATE TABLE IF NOT EXISTS public.wallet_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tx_code TEXT NOT NULL UNIQUE DEFAULT ('TX-' || nextval('public.tx_code_seq')),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  type TEXT NOT NULL CHECK (type IN ('deposit', 'purchase', 'refund', 'admin_adjustment')),
  amount_usd NUMERIC(12,4) NOT NULL,
  balance_before NUMERIC(12,4) NOT NULL CHECK (balance_before >= 0),
  balance_after NUMERIC(12,4) NOT NULL CHECK (balance_after >= 0),
  reference_type TEXT NOT NULL CHECK (reference_type IN ('order', 'deposit', 'admin')),
  reference_id UUID NULL,
  title_ar TEXT NOT NULL,
  title_en TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  created_by UUID NULL REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_wallet_tx_user_created
  ON public.wallet_transactions (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_orders_user_created
  ON public.orders (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_deposits_user_created
  ON public.deposits (user_id, created_at DESC);

-- Support Tickets & Messages
CREATE TABLE IF NOT EXISTS public.support_tickets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_code TEXT NOT NULL UNIQUE DEFAULT ('TKT-' || nextval('public.ticket_code_seq')),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  order_id UUID NULL REFERENCES public.orders(id) ON DELETE SET NULL,
  subject TEXT NOT NULL CHECK (length(btrim(subject)) >= 3),
  category TEXT NOT NULL DEFAULT 'general' CHECK (category IN ('general', 'order_issue', 'deposit_issue', 'api_reseller')),
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'answered', 'closed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.support_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id UUID NOT NULL REFERENCES public.support_tickets(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  sender_role TEXT NOT NULL CHECK (sender_role IN ('customer', 'admin')),
  message TEXT NOT NULL CHECK (length(btrim(message)) >= 1),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Hashed Reseller API Keys
CREATE TABLE IF NOT EXISTS public.api_keys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  label TEXT NOT NULL DEFAULT 'Production Key',
  key_prefix TEXT NOT NULL,
  key_hash TEXT NOT NULL UNIQUE,
  is_active BOOLEAN NOT NULL DEFAULT true,
  last_used_at TIMESTAMPTZ NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 3. SECURITY HELPER FUNCTIONS & TRIGGERS
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
      FROM public.profiles
     WHERE id = auth.uid()
       AND role = 'admin'
       AND is_banned = false
  );
$$;

-- Strict Admin + TOTP AAL2 enforcement (once admin has enrolled verified TOTP)
CREATE OR REPLACE FUNCTION public.require_admin()
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_ok BOOLEAN;
  v_has_totp BOOLEAN;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'UNAUTHORIZED';
  END IF;

  SELECT (role = 'admin' AND NOT is_banned)
    INTO v_ok
    FROM public.profiles
   WHERE id = v_uid;

  IF NOT COALESCE(v_ok, false) THEN
    RAISE EXCEPTION 'FORBIDDEN_ADMIN_ONLY';
  END IF;

  SELECT EXISTS (
    SELECT 1
      FROM auth.mfa_factors
     WHERE user_id = v_uid
       AND factor_type = 'totp'
       AND status = 'verified'
  ) INTO v_has_totp;

  IF v_has_totp AND COALESCE(auth.jwt()->>'aal', 'aal1') <> 'aal2' THEN
    RAISE EXCEPTION 'ADMIN_MFA_REQUIRED';
  END IF;

  RETURN v_uid;
END;
$$;

-- Protect sensitive profile columns from direct REST updates by authenticated clients
CREATE OR REPLACE FUNCTION public.protect_profile_columns()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF current_user IN ('anon', 'authenticated') THEN
    IF NEW.role IS DISTINCT FROM OLD.role
       OR NEW.vip_tier IS DISTINCT FROM OLD.vip_tier
       OR NEW.vip_discount_percent IS DISTINCT FROM OLD.vip_discount_percent
       OR NEW.balance_usd IS DISTINCT FROM OLD.balance_usd
       OR NEW.total_spent_usd IS DISTINCT FROM OLD.total_spent_usd
       OR NEW.orders_count IS DISTINCT FROM OLD.orders_count
       OR NEW.is_banned IS DISTINCT FROM OLD.is_banned
       OR NEW.email IS DISTINCT FROM OLD.email THEN
      RAISE EXCEPTION 'FORBIDDEN_PROFILE_FIELD_UPDATE';
    END IF;
  END IF;
  NEW.updated_at := NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_profile_columns ON public.profiles;
CREATE TRIGGER trg_protect_profile_columns
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_profile_columns();

-- Normalize deposit transaction reference so trailing spaces / case variations cannot duplicate
CREATE OR REPLACE FUNCTION public.normalize_deposit_ref()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.transaction_ref := upper(btrim(NEW.transaction_ref));
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_normalize_deposit_ref ON public.deposits;
CREATE TRIGGER trg_normalize_deposit_ref
  BEFORE INSERT OR UPDATE ON public.deposits
  FOR EACH ROW
  EXECUTE FUNCTION public.normalize_deposit_ref();

-- Auto-create profile & grant admin ONLY to verified official admin email
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_role TEXT := 'customer';
  v_name TEXT;
BEGIN
  IF LOWER(COALESCE(NEW.email, '')) = 'onejijo09@gmail.com'
     AND NEW.email_confirmed_at IS NOT NULL THEN
    v_role := 'admin';
  END IF;

  v_name := COALESCE(
    NEW.raw_user_meta_data->>'full_name',
    NEW.raw_user_meta_data->>'name',
    split_part(COALESCE(NEW.email, ''), '@', 1)
  );

  INSERT INTO public.profiles (id, email, full_name, role, avatar_url)
  VALUES (
    NEW.id,
    COALESCE(NEW.email, ''),
    COALESCE(v_name, ''),
    v_role,
    COALESCE(NEW.raw_user_meta_data->>'avatar_url', '')
  )
  ON CONFLICT (id) DO UPDATE
    SET email = EXCLUDED.email,
        role = CASE
                 WHEN LOWER(EXCLUDED.email) = 'onejijo09@gmail.com'
                      AND NEW.email_confirmed_at IS NOT NULL
                 THEN 'admin'
                 ELSE public.profiles.role
               END;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT OR UPDATE OF email_confirmed_at ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- Backfill any pre-existing auth.users rows safely
INSERT INTO public.profiles (id, email, full_name, role, avatar_url)
SELECT
  u.id,
  COALESCE(u.email, ''),
  COALESCE(u.raw_user_meta_data->>'full_name', u.raw_user_meta_data->>'name', split_part(COALESCE(u.email, ''), '@', 1)),
  CASE
    WHEN LOWER(COALESCE(u.email, '')) = 'onejijo09@gmail.com' AND u.email_confirmed_at IS NOT NULL THEN 'admin'
    ELSE 'customer'
  END,
  COALESCE(u.raw_user_meta_data->>'avatar_url', '')
FROM auth.users u
ON CONFLICT (id) DO UPDATE
  SET role = CASE
               WHEN EXCLUDED.role = 'admin' THEN 'admin'
               ELSE public.profiles.role
             END;

-- ----------------------------------------------------------------------------
-- 4. ROW LEVEL SECURITY (RLS) POLICIES
-- ----------------------------------------------------------------------------

ALTER TABLE public.store_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_packages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_package_costs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_methods ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.deposits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_costs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.digital_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wallet_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.support_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.support_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.api_keys ENABLE ROW LEVEL SECURITY;

-- store_settings
DROP POLICY IF EXISTS "store_settings_public_read" ON public.store_settings;
CREATE POLICY "store_settings_public_read" ON public.store_settings
  FOR SELECT USING (true);
DROP POLICY IF EXISTS "store_settings_admin_write" ON public.store_settings;
CREATE POLICY "store_settings_admin_write" ON public.store_settings
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- profiles
DROP POLICY IF EXISTS "profiles_self_or_admin_read" ON public.profiles;
CREATE POLICY "profiles_self_or_admin_read" ON public.profiles
  FOR SELECT USING (auth.uid() = id OR public.is_admin());
DROP POLICY IF EXISTS "profiles_self_update" ON public.profiles;
CREATE POLICY "profiles_self_update" ON public.profiles
  FOR UPDATE USING (auth.uid() = id OR public.is_admin())
  WITH CHECK (auth.uid() = id OR public.is_admin());

-- categories
DROP POLICY IF EXISTS "categories_public_read" ON public.categories;
CREATE POLICY "categories_public_read" ON public.categories
  FOR SELECT USING (is_active = true OR public.is_admin());
DROP POLICY IF EXISTS "categories_admin_write" ON public.categories;
CREATE POLICY "categories_admin_write" ON public.categories
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- products
DROP POLICY IF EXISTS "products_public_read" ON public.products;
CREATE POLICY "products_public_read" ON public.products
  FOR SELECT USING (is_active = true OR public.is_admin());
DROP POLICY IF EXISTS "products_admin_write" ON public.products;
CREATE POLICY "products_admin_write" ON public.products
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- product_packages
DROP POLICY IF EXISTS "packages_public_read" ON public.product_packages;
CREATE POLICY "packages_public_read" ON public.product_packages
  FOR SELECT USING (is_active = true OR public.is_admin());
DROP POLICY IF EXISTS "packages_admin_write" ON public.product_packages;
CREATE POLICY "packages_admin_write" ON public.product_packages
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- product_package_costs (strictly admin only)
DROP POLICY IF EXISTS "package_costs_admin_only" ON public.product_package_costs;
CREATE POLICY "package_costs_admin_only" ON public.product_package_costs
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- payment_methods
DROP POLICY IF EXISTS "payment_methods_read" ON public.payment_methods;
CREATE POLICY "payment_methods_read" ON public.payment_methods
  FOR SELECT USING (is_enabled = true OR public.is_admin());
DROP POLICY IF EXISTS "payment_methods_admin_write" ON public.payment_methods;
CREATE POLICY "payment_methods_admin_write" ON public.payment_methods
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- deposits (users read own; inserts go through submit_deposit RPC; updates admin-only)
DROP POLICY IF EXISTS "deposits_read_own_or_admin" ON public.deposits;
CREATE POLICY "deposits_read_own_or_admin" ON public.deposits
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());
DROP POLICY IF EXISTS "deposits_admin_update" ON public.deposits;
CREATE POLICY "deposits_admin_update" ON public.deposits
  FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());

-- orders (users read own; inserts & transitions go through RPCs)
DROP POLICY IF EXISTS "orders_read_own_or_admin" ON public.orders;
CREATE POLICY "orders_read_own_or_admin" ON public.orders
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());

-- order_costs (strictly admin only)
DROP POLICY IF EXISTS "order_costs_admin_only" ON public.order_costs;
CREATE POLICY "order_costs_admin_only" ON public.order_costs
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- digital_codes (owners read ONLY their claimed codes; admins manage all)
DROP POLICY IF EXISTS "digital_codes_claimed_owner_read" ON public.digital_codes;
CREATE POLICY "digital_codes_claimed_owner_read" ON public.digital_codes
  FOR SELECT USING ((status = 'claimed' AND claimed_by = auth.uid()) OR public.is_admin());
DROP POLICY IF EXISTS "digital_codes_admin_write" ON public.digital_codes;
CREATE POLICY "digital_codes_admin_write" ON public.digital_codes
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- wallet_transactions (immutable ledger; users read own)
DROP POLICY IF EXISTS "wallet_tx_read_own_or_admin" ON public.wallet_transactions;
CREATE POLICY "wallet_tx_read_own_or_admin" ON public.wallet_transactions
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());

-- support_tickets
DROP POLICY IF EXISTS "tickets_read_own_or_admin" ON public.support_tickets;
CREATE POLICY "tickets_read_own_or_admin" ON public.support_tickets
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());
DROP POLICY IF EXISTS "tickets_insert_own" ON public.support_tickets;
CREATE POLICY "tickets_insert_own" ON public.support_tickets
  FOR INSERT WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "tickets_update_own_or_admin" ON public.support_tickets;
CREATE POLICY "tickets_update_own_or_admin" ON public.support_tickets
  FOR UPDATE USING (auth.uid() = user_id OR public.is_admin())
  WITH CHECK (auth.uid() = user_id OR public.is_admin());

-- support_messages
DROP POLICY IF EXISTS "ticket_msgs_read_participant" ON public.support_messages;
CREATE POLICY "ticket_msgs_read_participant" ON public.support_messages
  FOR SELECT USING (
    public.is_admin() OR EXISTS (
      SELECT 1 FROM public.support_tickets t
       WHERE t.id = ticket_id AND t.user_id = auth.uid()
    )
  );
DROP POLICY IF EXISTS "ticket_msgs_insert_participant" ON public.support_messages;
CREATE POLICY "ticket_msgs_insert_participant" ON public.support_messages
  FOR INSERT WITH CHECK (
    auth.uid() = sender_id AND (
      (sender_role = 'admin' AND public.is_admin())
      OR (
        sender_role = 'customer' AND EXISTS (
          SELECT 1 FROM public.support_tickets t
           WHERE t.id = ticket_id AND t.user_id = auth.uid()
        )
      )
    )
  );

-- api_keys
DROP POLICY IF EXISTS "api_keys_own_or_admin" ON public.api_keys;
CREATE POLICY "api_keys_own_or_admin" ON public.api_keys
  FOR ALL USING (auth.uid() = user_id OR public.is_admin())
  WITH CHECK (auth.uid() = user_id OR public.is_admin());

-- ----------------------------------------------------------------------------
-- 5. ATOMIC SECURITY DEFINER RPC FUNCTIONS
-- ----------------------------------------------------------------------------

-- Helper computing authoritative VIP price for a package & user profile
CREATE OR REPLACE FUNCTION public._compute_effective_unit_price(
  p_pkg public.product_packages,
  p_profile public.profiles
)
RETURNS NUMERIC(12,4)
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
  v_tier_disc NUMERIC(5,2) := 0;
  v_effective_disc NUMERIC(5,2) := 0;
BEGIN
  IF p_profile.vip_tier = 'silver' AND p_pkg.silver_price_usd IS NOT NULL THEN
    RETURN p_pkg.silver_price_usd;
  END IF;

  IF p_profile.vip_tier = 'emerald_noir' AND p_pkg.noir_price_usd IS NOT NULL THEN
    RETURN p_pkg.noir_price_usd;
  END IF;

  v_tier_disc := CASE p_profile.vip_tier
    WHEN 'emerald_noir' THEN 5.00
    WHEN 'silver' THEN 2.00
    ELSE 0.00
  END;

  v_effective_disc := LEAST(50.00, GREATEST(v_tier_disc, COALESCE(p_profile.vip_discount_percent, 0.00)));
  RETURN GREATEST(0.0100, ROUND(p_pkg.price_usd * (1.0000 - v_effective_disc / 100.0000), 4));
END;
$$;

-- Core atomic order execution (used for both authenticated users and Reseller API internal call)
CREATE OR REPLACE FUNCTION public._execute_place_order_for_user(
  p_user_id UUID,
  p_items JSONB,
  p_idempotency_key TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_profile public.profiles%ROWTYPE;
  v_rate NUMERIC(12,4);
  v_item JSONB;
  v_idx INTEGER := 0;
  v_pkg_id UUID;
  v_qty INTEGER;
  v_targets JSONB;
  v_pkg public.product_packages%ROWTYPE;
  v_prod public.products%ROWTYPE;
  v_unit_cost NUMERIC(12,4);
  v_unit_price NUMERIC(12,4);
  v_line_total NUMERIC(12,4);
  v_grand_total NUMERIC(12,4) := 0;
  v_bal_before NUMERIC(12,4);
  v_bal_after NUMERIC(12,4);
  v_running_bal NUMERIC(12,4);
  v_item_idem TEXT;
  v_order_id UUID;
  v_order_num TEXT;
  v_order_status TEXT;
  v_claimed_ids UUID[];
  v_claimed_codes TEXT[];
  v_remaining_stock INTEGER;
  v_existing_orders JSONB;
  v_results JSONB := '[]'::jsonb;
  v_field JSONB;
  v_field_key TEXT;
BEGIN
  IF p_user_id IS NULL THEN
    RAISE EXCEPTION 'UNAUTHORIZED';
  END IF;

  IF p_idempotency_key IS NULL OR length(btrim(p_idempotency_key)) < 6 THEN
    RAISE EXCEPTION 'INVALID_IDEMPOTENCY_KEY';
  END IF;

  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) < 1 OR jsonb_array_length(p_items) > 20 THEN
    RAISE EXCEPTION 'INVALID_ORDER_ITEMS';
  END IF;

  -- Lock wallet / profile row first
  SELECT * INTO v_profile
    FROM public.profiles
   WHERE id = p_user_id
   FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'PROFILE_NOT_FOUND';
  END IF;

  IF v_profile.is_banned THEN
    RAISE EXCEPTION 'ACCOUNT_BANNED';
  END IF;

  -- Idempotency check: if batch already executed, return existing orders cleanly without charging again
  SELECT jsonb_agg(
    jsonb_build_object(
      'id', o.id,
      'order_number', o.order_number,
      'status', o.status,
      'total_price_usd', o.total_price_usd,
      'product_name_ar', o.product_name_ar,
      'product_name_en', o.product_name_en,
      'package_label_ar', o.package_label_ar,
      'package_label_en', o.package_label_en,
      'idempotent_replay', true
    ) ORDER BY o.created_at ASC
  )
    INTO v_existing_orders
    FROM public.orders o
   WHERE o.user_id = p_user_id
     AND (o.idempotency_key = p_idempotency_key OR o.idempotency_key LIKE (p_idempotency_key || ':%'));

  IF v_existing_orders IS NOT NULL THEN
    RETURN jsonb_build_object(
      'orders', v_existing_orders,
      'balance_usd', v_profile.balance_usd,
      'replayed', true
    );
  END IF;

  SELECT usd_to_syp_rate INTO v_rate
    FROM public.store_settings
   WHERE id = 1;
  v_rate := COALESCE(v_rate, 15200.0000);

  v_bal_before := v_profile.balance_usd;
  v_running_bal := v_profile.balance_usd;

  -- Atomic execution per item inside single transaction
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_pkg_id := (v_item->>'package_id')::UUID;
    v_qty := COALESCE((v_item->>'quantity')::INTEGER, 1);
    v_targets := COALESCE(v_item->'target_inputs', '{}'::jsonb);

    IF v_qty < 1 OR v_qty > 20 THEN
      RAISE EXCEPTION 'INVALID_QUANTITY';
    END IF;

    SELECT * INTO v_pkg
      FROM public.product_packages
     WHERE id = v_pkg_id AND is_active = true
     FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'PACKAGE_UNAVAILABLE';
    END IF;

    SELECT * INTO v_prod
      FROM public.products
     WHERE id = v_pkg.product_id AND is_active = true;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'PRODUCT_UNAVAILABLE';
    END IF;

    -- Validate required dynamic product inputs
    FOR v_field IN SELECT * FROM jsonb_array_elements(COALESCE(v_prod.custom_fields, '[]'::jsonb))
    LOOP
      IF COALESCE((v_field->>'required')::BOOLEAN, false) THEN
        v_field_key := v_field->>'key';
        IF length(btrim(COALESCE(v_targets->>v_field_key, ''))) < 1 THEN
          RAISE EXCEPTION 'MISSING_REQUIRED_INPUT:%', v_field_key;
        END IF;
      END IF;
    END LOOP;

    SELECT COALESCE(cost_usd, 0.0000) INTO v_unit_cost
      FROM public.product_package_costs
     WHERE package_id = v_pkg.id;
    v_unit_cost := COALESCE(v_unit_cost, 0.0000);

    v_unit_price := public._compute_effective_unit_price(v_pkg, v_profile);
    v_line_total := ROUND(v_unit_price * v_qty, 4);
    v_grand_total := v_grand_total + v_line_total;

    IF v_running_bal < v_line_total THEN
      RAISE EXCEPTION 'INSUFFICIENT_BALANCE';
    END IF;

    v_claimed_ids := NULL;
    v_claimed_codes := NULL;

    IF v_prod.delivery_type = 'digital_code' THEN
      SELECT ARRAY_AGG(sub.id), ARRAY_AGG(sub.code)
        INTO v_claimed_ids, v_claimed_codes
        FROM (
          SELECT id, code
            FROM public.digital_codes
           WHERE package_id = v_pkg.id
             AND status = 'available'
           ORDER BY created_at ASC
           FOR UPDATE SKIP LOCKED
           LIMIT v_qty
        ) sub;

      IF v_claimed_ids IS NULL OR array_length(v_claimed_ids, 1) < v_qty THEN
        RAISE EXCEPTION 'INSUFFICIENT_STOCK:%', v_prod.name_en;
      END IF;

      SELECT COUNT(*)::INTEGER INTO v_remaining_stock
        FROM public.digital_codes
       WHERE package_id = v_pkg.id AND status = 'available';
      v_remaining_stock := GREATEST(0, v_remaining_stock - v_qty);
      v_order_status := 'completed';
    ELSE
      IF v_pkg.manual_stock < v_qty THEN
        RAISE EXCEPTION 'INSUFFICIENT_STOCK:%', v_prod.name_en;
      END IF;

      UPDATE public.product_packages
         SET manual_stock = manual_stock - v_qty
       WHERE id = v_pkg.id;

      v_remaining_stock := v_pkg.manual_stock - v_qty;
      v_order_status := 'pending';
    END IF;

    v_item_idem := CASE
      WHEN jsonb_array_length(p_items) = 1 THEN btrim(p_idempotency_key)
      ELSE btrim(p_idempotency_key) || ':' || v_idx::TEXT
    END;

    v_bal_after := ROUND(v_running_bal - v_line_total, 4);

    INSERT INTO public.orders (
      user_id,
      product_id,
      package_id,
      quantity,
      idempotency_key,
      product_name_ar,
      product_name_en,
      package_label_ar,
      package_label_en,
      delivery_type,
      unit_price_usd,
      total_price_usd,
      exchange_rate_snapshot,
      vip_tier_snapshot,
      target_inputs,
      status,
      processed_at
    )
    VALUES (
      p_user_id,
      v_prod.id,
      v_pkg.id,
      v_qty,
      v_item_idem,
      v_prod.name_ar,
      v_prod.name_en,
      CASE WHEN v_qty > 1 THEN v_pkg.label_ar || ' ×' || v_qty::TEXT ELSE v_pkg.label_ar END,
      CASE WHEN v_qty > 1 THEN v_pkg.label_en || ' ×' || v_qty::TEXT ELSE v_pkg.label_en END,
      v_prod.delivery_type,
      v_unit_price,
      v_line_total,
      v_rate,
      v_profile.vip_tier,
      v_targets,
      v_order_status,
      CASE WHEN v_order_status = 'completed' THEN NOW() ELSE NULL END
    )
    RETURNING id, order_number INTO v_order_id, v_order_num;

    INSERT INTO public.order_costs (order_id, unit_cost_usd, total_cost_usd)
    VALUES (v_order_id, v_unit_cost, ROUND(v_unit_cost * v_qty, 4));

    IF v_prod.delivery_type = 'digital_code' THEN
      UPDATE public.digital_codes
         SET status = 'claimed',
             claimed_order_id = v_order_id,
             claimed_by = p_user_id,
             claimed_at = NOW()
       WHERE id = ANY(v_claimed_ids);
    END IF;

    INSERT INTO public.wallet_transactions (
      user_id,
      type,
      amount_usd,
      balance_before,
      balance_after,
      reference_type,
      reference_id,
      title_ar,
      title_en,
      created_by
    )
    VALUES (
      p_user_id,
      'purchase',
      -v_line_total,
      v_running_bal,
      v_bal_after,
      'order',
      v_order_id,
      'طلب ' || v_prod.name_ar || ' (' || v_pkg.label_ar || ')',
      'Order ' || v_prod.name_en || ' (' || v_pkg.label_en || ')',
      p_user_id
    );

    v_running_bal := v_bal_after;
    v_idx := v_idx + 1;

    v_results := v_results || jsonb_build_object(
      'id', v_order_id,
      'order_number', v_order_num,
      'status', v_order_status,
      'delivery_type', v_prod.delivery_type,
      'product_name_ar', v_prod.name_ar,
      'product_name_en', v_prod.name_en,
      'package_label_ar', CASE WHEN v_qty > 1 THEN v_pkg.label_ar || ' ×' || v_qty::TEXT ELSE v_pkg.label_ar END,
      'package_label_en', CASE WHEN v_qty > 1 THEN v_pkg.label_en || ' ×' || v_qty::TEXT ELSE v_pkg.label_en END,
      'total_price_usd', v_line_total,
      'target_inputs', v_targets,
      'codes', COALESCE(to_jsonb(v_claimed_codes), '[]'::jsonb),
      'remaining_stock', v_remaining_stock,
      'low_stock_alert', (v_remaining_stock <= v_pkg.low_stock_threshold)
    );
  END LOOP;

  UPDATE public.profiles
     SET balance_usd = v_running_bal,
         total_spent_usd = total_spent_usd + v_grand_total,
         orders_count = orders_count + jsonb_array_length(p_items),
         updated_at = NOW()
   WHERE id = p_user_id;

  RETURN jsonb_build_object(
    'orders', v_results,
    'balance_before', v_bal_before,
    'balance_usd', v_running_bal,
    'total_charged_usd', v_grand_total,
    'replayed', false
  );
END;
$$;

-- Public authenticated wrapper (only accepts auth.uid())
CREATE OR REPLACE FUNCTION public.place_order(
  p_items JSONB,
  p_idempotency_key TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN public._execute_place_order_for_user(auth.uid(), p_items, p_idempotency_key);
END;
$$;

-- Service-role only wrapper for Reseller API (/api/v1/orders)
CREATE OR REPLACE FUNCTION public.place_order_via_api(
  p_user_id UUID,
  p_package_id UUID,
  p_quantity INTEGER,
  p_target_inputs JSONB,
  p_idempotency_key TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN public._execute_place_order_for_user(
    p_user_id,
    jsonb_build_array(
      jsonb_build_object(
        'package_id', p_package_id,
        'quantity', p_quantity,
        'target_inputs', COALESCE(p_target_inputs, '{}'::jsonb)
      )
    ),
    p_idempotency_key
  );
END;
$$;

-- Submit Deposit Request (authenticated users)
CREATE OR REPLACE FUNCTION public.submit_deposit(
  p_payment_method TEXT,
  p_amount_usd NUMERIC,
  p_transaction_ref TEXT,
  p_receipt_path TEXT DEFAULT '',
  p_user_note TEXT DEFAULT ''
)
RETURNS public.deposits
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_profile public.profiles%ROWTYPE;
  v_method public.payment_methods%ROWTYPE;
  v_rate NUMERIC(12,4);
  v_fee NUMERIC(12,4);
  v_bonus NUMERIC(12,4);
  v_net NUMERIC(12,4);
  v_clean_ref TEXT;
  v_row public.deposits%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'UNAUTHORIZED';
  END IF;

  SELECT * INTO v_profile FROM public.profiles WHERE id = v_uid;
  IF NOT FOUND OR v_profile.is_banned THEN
    RAISE EXCEPTION 'ACCOUNT_RESTRICTED';
  END IF;

  SELECT * INTO v_method
    FROM public.payment_methods
   WHERE id = p_payment_method AND is_enabled = true;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'PAYMENT_METHOD_UNAVAILABLE';
  END IF;

  IF p_amount_usd < v_method.min_deposit_usd OR p_amount_usd > v_method.max_deposit_usd THEN
    RAISE EXCEPTION 'AMOUNT_OUT_OF_RANGE';
  END IF;

  v_clean_ref := upper(btrim(COALESCE(p_transaction_ref, '')));
  IF length(v_clean_ref) < 3 THEN
    RAISE EXCEPTION 'INVALID_TRANSACTION_REF';
  END IF;

  IF length(btrim(COALESCE(p_receipt_path, ''))) > 0
     AND split_part(btrim(p_receipt_path), '/', 1) <> v_uid::TEXT THEN
    RAISE EXCEPTION 'INVALID_RECEIPT_OWNERSHIP';
  END IF;

  SELECT usd_to_syp_rate INTO v_rate FROM public.store_settings WHERE id = 1;
  v_rate := COALESCE(v_rate, 15200.0000);

  v_fee := ROUND(p_amount_usd * (v_method.fee_percent / 100.0000), 4);
  v_bonus := ROUND(p_amount_usd * (v_method.bonus_percent / 100.0000), 4);
  v_net := GREATEST(0.0100, ROUND(p_amount_usd - v_fee + v_bonus, 4));

  INSERT INTO public.deposits (
    user_id,
    payment_method,
    amount_usd,
    fee_usd,
    bonus_usd,
    net_credit_usd,
    exchange_rate_snapshot,
    transaction_ref,
    receipt_path,
    user_note,
    status
  )
  VALUES (
    v_uid,
    v_method.id,
    ROUND(p_amount_usd, 4),
    v_fee,
    v_bonus,
    v_net,
    v_rate,
    v_clean_ref,
    COALESCE(btrim(p_receipt_path), ''),
    COALESCE(btrim(p_user_note), ''),
    'pending'
  )
  RETURNING * INTO v_row;

  RETURN v_row;
END;
$$;

-- Admin: Atomic Approve Deposit
CREATE OR REPLACE FUNCTION public.approve_deposit(
  p_deposit_id UUID,
  p_admin_note TEXT DEFAULT ''
)
RETURNS public.deposits
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_admin_id UUID := public.require_admin();
  v_dep public.deposits%ROWTYPE;
  v_profile public.profiles%ROWTYPE;
  v_method_name_ar TEXT;
  v_method_name_en TEXT;
  v_bal_after NUMERIC(12,4);
BEGIN
  SELECT * INTO v_dep
    FROM public.deposits
   WHERE id = p_deposit_id
   FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'DEPOSIT_NOT_FOUND';
  END IF;

  IF v_dep.status <> 'pending' THEN
    RAISE EXCEPTION 'DEPOSIT_ALREADY_REVIEWED';
  END IF;

  SELECT * INTO v_profile
    FROM public.profiles
   WHERE id = v_dep.user_id
   FOR UPDATE;

  SELECT name_ar, name_en INTO v_method_name_ar, v_method_name_en
    FROM public.payment_methods
   WHERE id = v_dep.payment_method;

  v_bal_after := ROUND(v_profile.balance_usd + v_dep.net_credit_usd, 4);

  UPDATE public.profiles
     SET balance_usd = v_bal_after,
         updated_at = NOW()
   WHERE id = v_profile.id;

  UPDATE public.deposits
     SET status = 'approved',
         admin_note = COALESCE(btrim(p_admin_note), ''),
         reviewed_by = v_admin_id,
         reviewed_at = NOW()
   WHERE id = v_dep.id
   RETURNING * INTO v_dep;

  INSERT INTO public.wallet_transactions (
    user_id,
    type,
    amount_usd,
    balance_before,
    balance_after,
    reference_type,
    reference_id,
    title_ar,
    title_en,
    note,
    created_by
  )
  VALUES (
    v_profile.id,
    'deposit',
    v_dep.net_credit_usd,
    v_profile.balance_usd,
    v_bal_after,
    'deposit',
    v_dep.id,
    'إيداع رصيد — ' || COALESCE(v_method_name_ar, v_dep.payment_method),
    'Wallet Deposit — ' || COALESCE(v_method_name_en, v_dep.payment_method),
    COALESCE(btrim(p_admin_note), ''),
    v_admin_id
  );

  RETURN v_dep;
END;
$$;

-- Admin: Reject Deposit
CREATE OR REPLACE FUNCTION public.reject_deposit(
  p_deposit_id UUID,
  p_rejection_reason TEXT
)
RETURNS public.deposits
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_admin_id UUID := public.require_admin();
  v_dep public.deposits%ROWTYPE;
  v_clean_reason TEXT := btrim(COALESCE(p_rejection_reason, ''));
BEGIN
  IF length(v_clean_reason) < 3 THEN
    RAISE EXCEPTION 'REJECTION_REASON_REQUIRED';
  END IF;

  SELECT * INTO v_dep
    FROM public.deposits
   WHERE id = p_deposit_id
   FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'DEPOSIT_NOT_FOUND';
  END IF;

  IF v_dep.status <> 'pending' THEN
    RAISE EXCEPTION 'DEPOSIT_ALREADY_REVIEWED';
  END IF;

  UPDATE public.deposits
     SET status = 'rejected',
         rejection_reason = v_clean_reason,
         reviewed_by = v_admin_id,
         reviewed_at = NOW()
   WHERE id = v_dep.id
   RETURNING * INTO v_dep;

  RETURN v_dep;
END;
$$;

-- Admin: Complete / Process / Reject Order with Automatic Wallet Refund on Rejection
CREATE OR REPLACE FUNCTION public.update_order_status(
  p_order_id UUID,
  p_new_status TEXT,
  p_note TEXT DEFAULT ''
)
RETURNS public.orders
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_admin_id UUID := public.require_admin();
  v_order public.orders%ROWTYPE;
  v_profile public.profiles%ROWTYPE;
  v_clean_note TEXT := btrim(COALESCE(p_note, ''));
  v_bal_after NUMERIC(12,4);
BEGIN
  IF p_new_status NOT IN ('processing', 'completed', 'rejected') THEN
    RAISE EXCEPTION 'INVALID_ORDER_STATUS';
  END IF;

  SELECT * INTO v_order
    FROM public.orders
   WHERE id = p_order_id
   FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'ORDER_NOT_FOUND';
  END IF;

  IF v_order.status IN ('completed', 'rejected') THEN
    RAISE EXCEPTION 'ORDER_FINALIZED';
  END IF;

  IF p_new_status = 'rejected' THEN
    IF length(v_clean_note) < 3 THEN
      RAISE EXCEPTION 'REJECTION_REASON_REQUIRED';
    END IF;

    SELECT * INTO v_profile
      FROM public.profiles
     WHERE id = v_order.user_id
     FOR UPDATE;

    v_bal_after := ROUND(v_profile.balance_usd + v_order.total_price_usd, 4);

    UPDATE public.profiles
       SET balance_usd = v_bal_after,
           total_spent_usd = GREATEST(0, total_spent_usd - v_order.total_price_usd),
           updated_at = NOW()
     WHERE id = v_profile.id;

    INSERT INTO public.wallet_transactions (
      user_id,
      type,
      amount_usd,
      balance_before,
      balance_after,
      reference_type,
      reference_id,
      title_ar,
      title_en,
      note,
      created_by
    )
    VALUES (
      v_profile.id,
      'refund',
      v_order.total_price_usd,
      v_profile.balance_usd,
      v_bal_after,
      'order',
      v_order.id,
      'استرداد تلقائي — طلب #' || v_order.order_number,
      'Auto Refund — Order #' || v_order.order_number,
      v_clean_note,
      v_admin_id
    );

    -- Restore manual stock on rejected non-code orders if applicable
    IF v_order.delivery_type <> 'digital_code' THEN
      UPDATE public.product_packages
         SET manual_stock = manual_stock + v_order.quantity
       WHERE id = v_order.package_id;
    END IF;

    UPDATE public.orders
       SET status = 'rejected',
           rejection_reason = v_clean_note,
           refunded_at = NOW(),
           processed_by = v_admin_id,
           processed_at = NOW(),
           updated_at = NOW()
     WHERE id = v_order.id
     RETURNING * INTO v_order;
  ELSE
    UPDATE public.orders
       SET status = p_new_status,
           delivery_note = CASE WHEN v_clean_note <> '' THEN v_clean_note ELSE delivery_note END,
           processed_by = v_admin_id,
           processed_at = CASE WHEN p_new_status = 'completed' THEN NOW() ELSE processed_at END,
           updated_at = NOW()
     WHERE id = v_order.id
     RETURNING * INTO v_order;
  END IF;

  RETURN v_order;
END;
$$;

-- Admin: Audited Manual Balance Adjustment
CREATE OR REPLACE FUNCTION public.admin_adjust_balance(
  p_target_user_id UUID,
  p_amount_usd NUMERIC,
  p_reason TEXT
)
RETURNS public.profiles
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_admin_id UUID := public.require_admin();
  v_profile public.profiles%ROWTYPE;
  v_clean_reason TEXT := btrim(COALESCE(p_reason, ''));
  v_bal_before NUMERIC(12,4);
  v_bal_after NUMERIC(12,4);
BEGIN
  IF p_amount_usd = 0 THEN
    RAISE EXCEPTION 'AMOUNT_NON_ZERO_REQUIRED';
  END IF;

  IF length(v_clean_reason) < 3 THEN
    RAISE EXCEPTION 'ADJUSTMENT_REASON_REQUIRED';
  END IF;

  SELECT * INTO v_profile
    FROM public.profiles
   WHERE id = p_target_user_id
   FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'USER_NOT_FOUND';
  END IF;

  v_bal_before := v_profile.balance_usd;
  v_bal_after := ROUND(v_bal_before + p_amount_usd, 4);

  IF v_bal_after < 0 THEN
    RAISE EXCEPTION 'RESULTING_BALANCE_NEGATIVE';
  END IF;

  UPDATE public.profiles
     SET balance_usd = v_bal_after,
         updated_at = NOW()
   WHERE id = v_profile.id
   RETURNING * INTO v_profile;

  INSERT INTO public.wallet_transactions (
    user_id,
    type,
    amount_usd,
    balance_before,
    balance_after,
    reference_type,
    reference_id,
    title_ar,
    title_en,
    note,
    created_by
  )
  VALUES (
    v_profile.id,
    'admin_adjustment',
    ROUND(p_amount_usd, 4),
    v_bal_before,
    v_bal_after,
    'admin',
    v_admin_id,
    CASE WHEN p_amount_usd > 0 THEN 'إضافة رصيد إدارية' ELSE 'خصم رصيد إداري' END,
    CASE WHEN p_amount_usd > 0 THEN 'Admin Balance Credit' ELSE 'Admin Balance Debit' END,
    v_clean_reason,
    v_admin_id
  );

  RETURN v_profile;
END;
$$;

-- Safe Public Stock Aggregation (no direct digital_codes exposure)
CREATE OR REPLACE FUNCTION public.get_package_stock_counts()
RETURNS TABLE (package_id UUID, available_count INTEGER)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    pkg.id AS package_id,
    CASE
      WHEN prod.delivery_type = 'digital_code' THEN (
        SELECT COUNT(*)::INTEGER
          FROM public.digital_codes dc
         WHERE dc.package_id = pkg.id AND dc.status = 'available'
      )
      ELSE pkg.manual_stock
    END AS available_count
  FROM public.product_packages pkg
  JOIN public.products prod ON prod.id = pkg.product_id
  WHERE pkg.is_active = true AND prod.is_active = true;
$$;

-- Safe Anonymized Top Buyers Leaderboard
CREATE OR REPLACE FUNCTION public.get_top_buyers(p_limit INTEGER DEFAULT 10)
RETURNS TABLE (
  rank INTEGER,
  masked_handle TEXT,
  vip_tier TEXT,
  orders_count INTEGER,
  total_spent_usd NUMERIC(12,4)
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    ROW_NUMBER() OVER (ORDER BY p.total_spent_usd DESC, p.orders_count DESC)::INTEGER AS rank,
    '@' || LEFT(
      COALESCE(NULLIF(regexp_replace(p.telegram_username, '^@', ''), ''), split_part(p.email, '@', 1)),
      3
    ) || '***' AS masked_handle,
    p.vip_tier,
    p.orders_count,
    p.total_spent_usd
  FROM public.profiles p
  WHERE p.orders_count > 0
    AND p.is_banned = false
    AND p.role = 'customer'
  ORDER BY p.total_spent_usd DESC, p.orders_count DESC
  LIMIT GREATEST(1, LEAST(COALESCE(p_limit, 10), 25));
$$;

-- Safe Anonymized Live Ticker Orders (returns empty when disabled)
CREATE OR REPLACE FUNCTION public.get_recent_live_dispatches(p_limit INTEGER DEFAULT 6)
RETURNS TABLE (
  order_number TEXT,
  product_name_ar TEXT,
  product_name_en TEXT,
  package_label_ar TEXT,
  package_label_en TEXT,
  created_at TIMESTAMPTZ
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    o.order_number,
    o.product_name_ar,
    o.product_name_en,
    o.package_label_ar,
    o.package_label_en,
    o.created_at
  FROM public.orders o
  JOIN public.store_settings s ON s.id = 1
  WHERE s.live_ticker_enabled = true
    AND o.status = 'completed'
  ORDER BY o.created_at DESC
  LIMIT GREATEST(1, LEAST(COALESCE(p_limit, 6), 12));
$$;

-- Function execution permissions
REVOKE ALL ON FUNCTION public._execute_place_order_for_user(UUID, JSONB, TEXT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.place_order_via_api(UUID, UUID, INTEGER, JSONB, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.place_order_via_api(UUID, UUID, INTEGER, JSONB, TEXT) TO service_role;

REVOKE ALL ON FUNCTION public.place_order(JSONB, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.place_order(JSONB, TEXT) TO authenticated;

REVOKE ALL ON FUNCTION public.submit_deposit(TEXT, NUMERIC, TEXT, TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.submit_deposit(TEXT, NUMERIC, TEXT, TEXT, TEXT) TO authenticated;

REVOKE ALL ON FUNCTION public.approve_deposit(UUID, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.approve_deposit(UUID, TEXT) TO authenticated;

REVOKE ALL ON FUNCTION public.reject_deposit(UUID, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.reject_deposit(UUID, TEXT) TO authenticated;

REVOKE ALL ON FUNCTION public.update_order_status(UUID, TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.update_order_status(UUID, TEXT, TEXT) TO authenticated;

REVOKE ALL ON FUNCTION public.admin_adjust_balance(UUID, NUMERIC, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_adjust_balance(UUID, NUMERIC, TEXT) TO authenticated;

GRANT EXECUTE ON FUNCTION public.get_package_stock_counts() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_top_buyers(INTEGER) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_recent_live_dispatches(INTEGER) TO anon, authenticated;

-- ----------------------------------------------------------------------------
-- 6. STORAGE BUCKETS & ACCESS POLICIES
-- ----------------------------------------------------------------------------

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  (
    'product-images',
    'product-images',
    true,
    5242880,
    ARRAY['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml']
  ),
  (
    'deposit-receipts',
    'deposit-receipts',
    false,
    8388608,
    ARRAY['image/png', 'image/jpeg', 'image/webp']
  )
ON CONFLICT (id) DO UPDATE
  SET public = EXCLUDED.public,
      file_size_limit = EXCLUDED.file_size_limit,
      allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Public product images: everyone reads, only admins upload/modify/delete
DROP POLICY IF EXISTS "product_images_public_read" ON storage.objects;
CREATE POLICY "product_images_public_read" ON storage.objects
  FOR SELECT USING (bucket_id = 'product-images');

DROP POLICY IF EXISTS "product_images_admin_insert" ON storage.objects;
CREATE POLICY "product_images_admin_insert" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'product-images' AND public.is_admin());

DROP POLICY IF EXISTS "product_images_admin_update" ON storage.objects;
CREATE POLICY "product_images_admin_update" ON storage.objects
  FOR UPDATE USING (bucket_id = 'product-images' AND public.is_admin())
  WITH CHECK (bucket_id = 'product-images' AND public.is_admin());

DROP POLICY IF EXISTS "product_images_admin_delete" ON storage.objects;
CREATE POLICY "product_images_admin_delete" ON storage.objects
  FOR DELETE USING (bucket_id = 'product-images' AND public.is_admin());

-- Private deposit receipts: user uploads under own uid folder, owner or admin reads via Signed URL
DROP POLICY IF EXISTS "deposit_receipts_owner_insert" ON storage.objects;
CREATE POLICY "deposit_receipts_owner_insert" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'deposit-receipts'
    AND auth.role() = 'authenticated'
    AND (storage.foldername(name))[1] = auth.uid()::TEXT
  );

DROP POLICY IF EXISTS "deposit_receipts_owner_or_admin_read" ON storage.objects;
CREATE POLICY "deposit_receipts_owner_or_admin_read" ON storage.objects
  FOR SELECT USING (
    bucket_id = 'deposit-receipts'
    AND (
      public.is_admin()
      OR (storage.foldername(name))[1] = auth.uid()::TEXT
    )
  );

DROP POLICY IF EXISTS "deposit_receipts_admin_delete" ON storage.objects;
CREATE POLICY "deposit_receipts_admin_delete" ON storage.objects
  FOR DELETE USING (bucket_id = 'deposit-receipts' AND public.is_admin());

-- ----------------------------------------------------------------------------
-- 7. INITIAL CLEAN PRODUCTION SEED DATA
-- ----------------------------------------------------------------------------

-- Default Store Settings (empty support links as requested; editable from /admin)
INSERT INTO public.store_settings (
  id,
  usd_to_syp_rate,
  live_ticker_enabled,
  telegram_support_url,
  whatsapp_support_number,
  faq_content,
  terms_content_ar,
  terms_content_en,
  refund_policy_ar,
  refund_policy_en
)
VALUES (
  1,
  15200.0000,
  true,
  '',
  '',
  '[
    {
      "q_ar": "كيف تتم عملية الشحن في متجر أدرين؟",
      "q_en": "How does delivery work on ADREN STORE?",
      "a_ar": "تُسلم البطاقات والأكواد الرقمية تلقائياً فور الدفع في صفحة الطلبات، بينما تُنفذ طلبات الشحن المباشر بالمعرّف (ID) خلال ثوانٍ إلى دقائق.",
      "a_en": "Digital codes dispense immediately after checkout inside Orders, while direct ID top-ups process within seconds to a few minutes."
    },
    {
      "q_ar": "ماذا يحدث إذا تعذّر تنفيذ طلب شحن ID؟",
      "q_en": "What happens if an ID top-up cannot be fulfilled?",
      "a_ar": "عند رفض أي طلب غير مكتمل، يعود كامل المبلغ فوراً وبشكل آلي إلى رصيد محفظتك في المتجر مع توضيح سبب الرفض.",
      "a_en": "If any order is rejected, the full order total is automatically refunded to your store wallet balance along with the exact reason."
    },
    {
      "q_ar": "كم يستغرق تأكيد طلبات الإيداع اليدوي؟",
      "q_en": "How long does manual deposit verification take?",
      "a_ar": "تُراجع طلبات شام كاش وسيريتل كاش وUSDT خلال 5 إلى 15 دقيقة بعد رفع إشعار التحويل ورقم العملية.",
      "a_en": "Manual Sham Cash, Syriatel Cash, Binance Pay, and USDT deposits are typically verified within 5 to 15 minutes after receipt upload."
    }
  ]'::jsonb,
  'باستخدامك متجر أدرين فأنت توافق على مراجعة بيانات المعرّفات المدخلة بدقة قبل التأكيد. جميع الأسعار تُحتسب بالدولار الأمريكي وتُعرض بالليرة السورية وفق سعر الصرف المعتمد لحظة إنشاء الطلب.',
  'By using ADREN STORE, you agree to verify player IDs and target handles carefully prior to checkout. All balances and snapshots settle in USD with live SYP conversion.',
  'المنتجات الرقمية والأكواد المسلمة تلقائياً غير قابلة للاسترجاع بعد كشف الكود. في حال فشل تنفيذ أي طلب شحن مباشر قبل الإتمام، يُرد المبلغ تلقائياً وبنسبة 100% إلى محفظتك.',
  'Auto-delivered digital voucher keys are final once unlocked. Any unfulfilled direct ID top-up is refunded 100% automatically back to your ADREN wallet.'
)
ON CONFLICT (id) DO NOTHING;

-- Payment Methods (disabled with empty placeholder addresses for /admin setup)
INSERT INTO public.payment_methods (
  id, name_ar, name_en, instructions_ar, instructions_en,
  account_address, account_label_ar, account_label_en,
  fee_percent, bonus_percent, min_deposit_usd, max_deposit_usd, mode, is_enabled, sort_order
)
VALUES
  (
    'usdt',
    'USDT (TRC20 / BEP20)',
    'USDT (TRC20 / BEP20)',
    'حوّل المبلغ الدقيق إلى عنوان المحفظة الظاهر أدناه ثم أدخل رقم TXID وارفع صورة الإشعار.',
    'Transfer the exact USDT amount to the address below, enter the TXID hash, and upload a receipt screenshot.',
    '',
    'عنوان محفظة USDT',
    'USDT Deposit Address',
    0.00, 0.00, 5.0000, 10000.0000, 'manual', false, 1
  ),
  (
    'binance',
    'Binance Pay',
    'Binance Pay',
    'أرسل عبر Binance Pay ID بدون عمولة شبكة ثم أدخل رقم Order ID وارفع لقطة الشاشة.',
    'Send via Binance Pay ID with zero network fee, then paste your Pay Order ID and receipt.',
    '',
    'معرّف Binance Pay ID',
    'Binance Pay ID',
    0.00, 0.00, 5.0000, 10000.0000, 'manual', false, 2
  ),
  (
    'sham_cash',
    'شام كاش',
    'Sham Cash',
    'قم بالتحويل إلى حساب شام كاش المعتمد ثم أدخل رقم الحوالة وارفع صورة الإشعار.',
    'Transfer to our verified Sham Cash account, enter the transfer reference, and upload the receipt.',
    '',
    'حساب شام كاش',
    'Sham Cash Account',
    0.00, 0.00, 2.0000, 2000.0000, 'manual', false, 3
  ),
  (
    'syriatel_cash',
    'سيريتل كاش',
    'Syriatel Cash',
    'حوّل المبلغ عبر سيريتل كاش بالتحويل اليدوي ثم أرفق رقم العملية وصورة رسالة التأكيد.',
    'Transfer via Syriatel Cash manual payment, attach the confirmation reference and receipt image.',
    '',
    'رقم سيريتل كاش',
    'Syriatel Cash Number',
    1.50, 0.00, 2.0000, 1000.0000, 'manual', false, 4
  )
ON CONFLICT (id) DO NOTHING;

-- Core Categories
INSERT INTO public.categories (slug, name_ar, name_en, sort_order, is_active)
VALUES
  ('games_id', 'ألعاب ID', 'Games ID', 1, true),
  ('gift_cards', 'بطاقات رقمية', 'Gift Cards', 2, true),
  ('apps_ai', 'تطبيقات و AI', 'Apps & AI', 3, true),
  ('telegram', 'تيليجرام', 'Telegram', 4, true),
  ('social', 'خدمات سوشيال', 'Social', 5, true),
  ('balance', 'رصيد', 'Balance', 6, true)
ON CONFLICT (slug) DO NOTHING;

-- Initial Catalog Products matching local /products/*.svg artwork (zero mock orders/codes)
WITH cat AS (SELECT id, slug FROM public.categories)
INSERT INTO public.products (
  slug, category_id, name_ar, name_en, brand_tag, subtitle_ar, subtitle_en,
  delivery_type, delivery_speed_ar, delivery_speed_en, image_url,
  accent_hex, surface_tint, custom_fields, is_featured, is_best_seller, sort_order
)
VALUES
  (
    'pubg-uc',
    (SELECT id FROM cat WHERE slug = 'games_id'),
    'ببجي موبايل — شدات UC', 'PUBG Mobile — UC', 'PUBG MOBILE',
    'شحن فوري عبر معرّف اللاعب', 'Instant top-up via Player ID',
    'id_topup', '5-15 ثانية', '5-15 sec', '/products/pubg.svg',
    '#38BDF8', '#16202C',
    '[{"key":"player_id","label_ar":"معرّف اللاعب (Player ID)","label_en":"Player ID","placeholder":"5148920341","required":true,"type":"text"}]'::jsonb,
    true, true, 1
  ),
  (
    'free-fire',
    (SELECT id FROM cat WHERE slug = 'games_id'),
    'فري فاير — جواهر', 'Free Fire — Diamonds', 'GARENA',
    'شحن مباشر عبر Player ID', 'Direct top-up via Player ID',
    'id_topup', '10-30 ثانية', '10-30 sec', '/products/freefire.svg',
    '#FB7185', '#23161E',
    '[{"key":"player_id","label_ar":"معرّف اللاعب (Player ID)","label_en":"Player ID","placeholder":"2891044122","required":true,"type":"text"}]'::jsonb,
    false, true, 2
  ),
  (
    'mlbb-diamonds',
    (SELECT id FROM cat WHERE slug = 'games_id'),
    'موبايل ليجندز — ألماس', 'Mobile Legends — Diamonds', 'MOONTON',
    'شحن مباشر عبر معرّف اللاعب والسيرفر', 'Direct top-up via Player ID & Server',
    'id_topup', '15-30 ثانية', '15-30 sec', '/products/mlbb.svg',
    '#60A5FA', '#161D2C',
    '[{"key":"player_id","label_ar":"معرّف اللاعب (User ID)","label_en":"User ID","placeholder":"90817263","required":true,"type":"text"},{"key":"server_id","label_ar":"رقم السيرفر (Zone ID)","label_en":"Zone / Server ID","placeholder":"2041","required":true,"type":"text"}]'::jsonb,
    false, false, 3
  ),
  (
    'jawaker-tokens',
    (SELECT id FROM cat WHERE slug = 'games_id'),
    'جواكر — توكنز Jawaker', 'Jawaker — Tokens', 'JAWAKER',
    'تعبئة توكنز مباشرة برقم اللاعب', 'Direct token top-up via Player ID',
    'id_topup', '30 ثانية', '30 sec', '/products/jawaker.svg',
    '#10B981', '#141E1B',
    '[{"key":"player_id","label_ar":"معرّف جواكر (Player ID)","label_en":"Jawaker Player ID","placeholder":"11223344","required":true,"type":"text"}]'::jsonb,
    false, false, 4
  ),
  (
    'psn-us',
    (SELECT id FROM cat WHERE slug = 'gift_cards'),
    'بلايستيشن ستور — أمريكي', 'PlayStation Store — US', 'PLAYSTATION',
    'كود رقمي رسمي يسلّم فوراً', 'Official US PSN key delivered instantly',
    'digital_code', 'فوري آلي', 'Instant Key', '/products/psn.svg',
    '#3B82F6', '#141B2D',
    '[]'::jsonb,
    true, true, 5
  ),
  (
    'steam-global',
    (SELECT id FROM cat WHERE slug = 'gift_cards'),
    'ستيم والت — عالمي USD', 'Steam Wallet — Global USD', 'STEAM',
    'مفتاح شحن فوري لحسابات Steam', 'Instant Steam Wallet global key',
    'digital_code', 'فوري آلي', 'Instant Key', '/products/steam.svg',
    '#60A5FA', '#161F2D',
    '[]'::jsonb,
    false, true, 6
  ),
  (
    'xbox-gamepass',
    (SELECT id FROM cat WHERE slug = 'gift_cards'),
    'إكس بوكس جيم باس Ultimate', 'Xbox Game Pass Ultimate', 'XBOX',
    'كود تفعيل رسمي ألتيميت', 'Official Xbox Ultimate key',
    'digital_code', 'فوري آلي', 'Instant Key', '/products/xbox.svg',
    '#10B981', '#112218',
    '[]'::jsonb,
    false, false, 7
  ),
  (
    'valorant-vp',
    (SELECT id FROM cat WHERE slug = 'gift_cards'),
    'فالورانت — نقاط VP', 'Valorant — VP Points', 'RIOT GAMES',
    'كود شحن نقاط VP رسمي', 'Official Riot VP PIN code',
    'digital_code', 'فوري آلي', 'Instant Key', '/products/valorant.svg',
    '#F43F5E', '#25151C',
    '[]'::jsonb,
    false, false, 8
  ),
  (
    'chatgpt-plus',
    (SELECT id FROM cat WHERE slug = 'apps_ai'),
    'شات جي بي تي بلس — ChatGPT', 'ChatGPT Plus — Subscription', 'OPENAI',
    'اشتراك رسمي وكود تفعيل سريع', 'Official Plus access key',
    'digital_code', 'فوري آلي', 'Instant Key', '/products/chatgpt.svg',
    '#10B981', '#11221C',
    '[]'::jsonb,
    true, false, 9
  ),
  (
    'claude-pro',
    (SELECT id FROM cat WHERE slug = 'apps_ai'),
    'كلود برو — Claude Pro', 'Claude Pro — Subscription', 'ANTHROPIC',
    'كود تفعيل اشتراك Claude Pro', 'Claude Pro subscription access key',
    'digital_code', 'فوري آلي', 'Instant Key', '/products/claude.svg',
    '#D4D4D8', '#1A1A20',
    '[]'::jsonb,
    false, false, 10
  ),
  (
    'netflix-4k',
    (SELECT id FROM cat WHERE slug = 'apps_ai'),
    'نتفليكس 4K UHD — بروفايل خاص', 'Netflix 4K UHD — Private Pass', 'NETFLIX',
    'تسليم فوري لبيانات الاشتراك الرسمي', 'Instant official 4K profile pass',
    'digital_code', 'فوري آلي', 'Instant Key', '/products/netflix.svg',
    '#E11D48', '#221318',
    '[]'::jsonb,
    false, false, 11
  ),
  (
    'spotify-premium',
    (SELECT id FROM cat WHERE slug = 'apps_ai'),
    'سبوتيفاي بريميوم فردي', 'Spotify Premium Individual', 'SPOTIFY',
    'كود تفعيل اشتراك Spotify بدون إعلانات', 'Official ad-free Spotify key',
    'digital_code', 'فوري آلي', 'Instant Key', '/products/spotify.svg',
    '#22C55E', '#112018',
    '[]'::jsonb,
    false, false, 12
  ),
  (
    'telegram-premium',
    (SELECT id FROM cat WHERE slug = 'telegram'),
    'تيليجرام بريميوم — إهداء مباشر', 'Telegram Premium — Direct Gift', 'TELEGRAM',
    'تفعيل عبر معرّف تيليجرام بدون كلمة مرور', 'Direct gift to @username without password',
    'id_topup', '1-5 دقائق', '1-5 mins', '/products/telegram.svg',
    '#38BDF8', '#131D29',
    '[{"key":"username","label_ar":"معرّف تيليجرام (@Username)","label_en":"Telegram @Username","placeholder":"@username","required":true,"type":"text"}]'::jsonb,
    false, false, 13
  ),
  (
    'telegram-stars',
    (SELECT id FROM cat WHERE slug = 'telegram'),
    'نجوم تيليجرام — Telegram Stars', 'Telegram Stars — Direct', 'TELEGRAM',
    'إرسال مباشر للنجوم عبر معرّف الحساب', 'Direct Stars top-up to @username',
    'id_topup', '1-3 دقائق', '1-3 mins', '/products/stars.svg',
    '#60A5FA', '#16202C',
    '[{"key":"username","label_ar":"معرّف تيليجرام (@Username)","label_en":"Telegram @Username","placeholder":"@username","required":true,"type":"text"}]'::jsonb,
    false, false, 14
  ),
  (
    'tiktok-boost',
    (SELECT id FROM cat WHERE slug = 'social'),
    'خدمات تيك توك — دعم ومشاهدات', 'TikTok Growth & Engagement', 'TIKTOK',
    'تنفيذ متدرج وآمن لروابط تيك توك', 'Safe organic-paced TikTok delivery',
    'id_topup', '5-20 دقيقة', '5-20 mins', '/products/tiktok.svg',
    '#FB7185', '#1C161D',
    '[{"key":"target_url","label_ar":"رابط الفيديو أو الحساب","label_en":"Video or Profile URL","placeholder":"https://tiktok.com/@...","required":true,"type":"text"}]'::jsonb,
    false, false, 15
  ),
  (
    'discord-nitro',
    (SELECT id FROM cat WHERE slug = 'social'),
    'ديسكورد نايترو — Discord Nitro', 'Discord Nitro — Monthly Pass', 'DISCORD',
    'كود تفعيل نايترو رسمي مع بوست', 'Official Nitro activation code',
    'digital_code', 'فوري آلي', 'Instant Key', '/products/discord.svg',
    '#818CF8', '#171929',
    '[]'::jsonb,
    false, false, 16
  ),
  (
    'adren-gift-balance',
    (SELECT id FROM cat WHERE slug = 'balance'),
    'بطاقة هدية رصيد أدرين', 'ADREN Store Gift Balance', 'ADREN VAULT',
    'قسيمة شحن رصيد لمتجر أدرين', 'Redeemable ADREN store wallet key',
    'digital_code', 'فوري آلي', 'Instant Key', '/products/adren-card.svg',
    '#10B981', '#111E1A',
    '[]'::jsonb,
    false, false, 17
  )
ON CONFLICT (slug) DO NOTHING;

-- Initial Packages & Wholesale Cost Rows
WITH prod AS (SELECT id, slug FROM public.products),
ins_pkgs AS (
  INSERT INTO public.product_packages (
    product_id, slug, label_ar, label_en, price_usd, silver_price_usd, noir_price_usd, manual_stock, is_popular, sort_order
  )
  VALUES
    ((SELECT id FROM prod WHERE slug = 'pubg-uc'), 'pubg-60', '60 UC', '60 UC', 0.9500, 0.9200, 0.8900, 150, false, 1),
    ((SELECT id FROM prod WHERE slug = 'pubg-uc'), 'pubg-325', '325 UC', '325 UC', 4.7500, 4.6500, 4.5000, 100, false, 2),
    ((SELECT id FROM prod WHERE slug = 'pubg-uc'), 'pubg-660', '660 UC', '660 UC', 9.4500, 9.2500, 8.9500, 80, true, 3),
    ((SELECT id FROM prod WHERE slug = 'pubg-uc'), 'pubg-1800', '1800 UC', '1800 UC', 23.9000, 23.4000, 22.8000, 50, false, 4),
    ((SELECT id FROM prod WHERE slug = 'free-fire'), 'ff-100', '100 جوهرة', '100 Diamonds', 1.0500, 1.0200, 0.9800, 120, false, 1),
    ((SELECT id FROM prod WHERE slug = 'free-fire'), 'ff-520', '520 جوهرة', '520 Diamonds', 4.9500, 4.8500, 4.7000, 75, true, 2),
    ((SELECT id FROM prod WHERE slug = 'mlbb-diamonds'), 'mlbb-257', '257 ألماسة', '257 Diamonds', 4.8000, 4.7000, 4.5500, 90, true, 1),
    ((SELECT id FROM prod WHERE slug = 'jawaker-tokens'), 'jaw-10k', '10,000 توكنز', '10,000 Tokens', 1.6500, 1.6000, 1.5500, 100, true, 1),
    ((SELECT id FROM prod WHERE slug = 'psn-us'), 'psn-10', 'بطاقة $10 أمريكي', '$10 US Card', 9.9000, 9.7500, 9.5000, 0, false, 1),
    ((SELECT id FROM prod WHERE slug = 'psn-us'), 'psn-25', 'بطاقة $25 أمريكي', '$25 US Card', 24.4000, 24.0000, 23.6000, 0, true, 2),
    ((SELECT id FROM prod WHERE slug = 'steam-global'), 'steam-20', 'بطاقة $20 عالمي', '$20 Global Card', 20.1000, 19.8000, 19.4000, 0, true, 1),
    ((SELECT id FROM prod WHERE slug = 'xbox-gamepass'), 'xbox-1m', 'شهر واحد Ultimate', '1 Month Ultimate', 12.9000, 12.6000, 12.2000, 0, true, 1),
    ((SELECT id FROM prod WHERE slug = 'valorant-vp'), 'val-1000', '1000 نقطة VP', '1000 VP Points', 9.9500, 9.7500, 9.5000, 0, true, 1),
    ((SELECT id FROM prod WHERE slug = 'chatgpt-plus'), 'gpt-1m', 'شهر واحد Plus', '1 Month Plus', 19.5000, 19.1000, 18.6000, 0, true, 1),
    ((SELECT id FROM prod WHERE slug = 'claude-pro'), 'claude-1m', 'شهر واحد Pro', '1 Month Pro', 20.5000, 20.0000, 19.4000, 0, true, 1),
    ((SELECT id FROM prod WHERE slug = 'netflix-4k'), 'nf-1m', 'اشتراك شهر 4K', '1 Month 4K UHD', 4.9000, 4.7500, 4.6000, 0, true, 1),
    ((SELECT id FROM prod WHERE slug = 'spotify-premium'), 'spot-3m', '3 أشهر فردي', '3 Months Individual', 7.5000, 7.3000, 7.0000, 0, true, 1),
    ((SELECT id FROM prod WHERE slug = 'telegram-premium'), 'tg-3m', '3 أشهر بريميوم', '3 Months Premium', 11.9000, 11.6000, 11.2000, 60, false, 1),
    ((SELECT id FROM prod WHERE slug = 'telegram-premium'), 'tg-12m', 'سنة كاملة بريميوم', '12 Months Premium', 32.5000, 31.8000, 30.9000, 40, true, 2),
    ((SELECT id FROM prod WHERE slug = 'telegram-stars'), 'stars-250', '250 نجمة تيليجرام', '250 Telegram Stars', 4.9000, 4.7500, 4.6000, 100, true, 1),
    ((SELECT id FROM prod WHERE slug = 'tiktok-boost'), 'tt-10k', '10,000 مشاهدة فورية', '10,000 Instant Views', 1.4000, 1.3500, 1.2500, 200, true, 1),
    ((SELECT id FROM prod WHERE slug = 'discord-nitro'), 'nitro-1m', 'شهر واحد Nitro', '1 Month Nitro', 8.9000, 8.7000, 8.4000, 0, true, 1),
    ((SELECT id FROM prod WHERE slug = 'adren-gift-balance'), 'adr-25', 'قسيمة $25 محفظة', '$25 Vault Key', 25.0000, 25.0000, 25.0000, 0, true, 1)
  ON CONFLICT (product_id, slug) DO NOTHING
  RETURNING id, price_usd
)
INSERT INTO public.product_package_costs (package_id, cost_usd)
SELECT id, ROUND(price_usd * 0.90, 4) FROM ins_pkgs
ON CONFLICT (package_id) DO NOTHING;
