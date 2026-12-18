-- ============================================================================
-- ADREN STORE — Migration 0003: Dual 24/7 Auto Crypto Deposits & Partner Admins
-- Target: Supabase PostgreSQL
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. PAYMENT METHODS: DIRECT AUTO USDT (TRC20 / BEP20) + OXAPAY GATEWAY
--    Keeps existing manual methods (binance, sham_cash, syriatel_cash) intact.
-- ----------------------------------------------------------------------------

-- Cleanly retire legacy generic 'usdt' method: remove only if unused in deposits;
-- otherwise keep disabled for foreign-key integrity on historical records.
DELETE FROM public.payment_methods pm
 WHERE pm.id = 'usdt'
   AND NOT EXISTS (
     SELECT 1 FROM public.deposits d WHERE d.payment_method = 'usdt'
   );

UPDATE public.payment_methods
   SET is_enabled = false,
       sort_order = 99,
       name_ar = 'USDT (نسخة قديمة — معطّل)',
       name_en = 'USDT (Legacy — Disabled)'
 WHERE id = 'usdt';

INSERT INTO public.payment_methods (
  id,
  name_ar,
  name_en,
  instructions_ar,
  instructions_en,
  account_address,
  account_label_ar,
  account_label_en,
  fee_percent,
  bonus_percent,
  min_deposit_usd,
  max_deposit_usd,
  mode,
  is_enabled,
  sort_order
)
VALUES
  (
    'usdt_trc20',
    'USDT TRC20 — تحقق تلقائي فوري 24/7 بدون عمولة',
    'USDT TRC20 — 24/7 Instant Auto-Verify (0% Fee)',
    'أرسل USDT عبر شبكة TRON (TRC20) فقط إلى العنوان أدناه ثم الصق رمز العملية TXID ليتم شحن رصيدك فوراً خلال ثوانٍ وبعمولة 0%.',
    'Send USDT via TRON (TRC20) network ONLY to the address below, then paste your TXID hash for instant 24/7 wallet crediting with 0% fee.',
    '',
    'عنوان محفظة USDT (TRC20)',
    'USDT TRC20 Wallet Address',
    0.00,
    0.00,
    5.0000,
    10000.0000,
    'auto',
    false,
    -2
  ),
  (
    'usdt_bep20',
    'USDT BEP20 — تحقق تلقائي فوري 24/7 بدون عمولة',
    'USDT BEP20 — 24/7 Instant Auto-Verify (0% Fee)',
    'أرسل USDT عبر شبكة BNB Smart Chain (BEP20) فقط إلى العنوان أدناه ثم الصق رمز العملية TXID (0x...) ليتم شحن رصيدك فوراً خلال ثوانٍ وبعمولة 0%.',
    'Send USDT via BNB Smart Chain (BEP20) ONLY to the address below, then paste your TXID hash (0x...) for instant 24/7 crediting with 0% fee.',
    '',
    'عنوان محفظة USDT (BEP20 / BSC)',
    'USDT BEP20 Wallet Address',
    0.00,
    0.00,
    5.0000,
    10000.0000,
    'auto',
    false,
    -1
  ),
  (
    'oxapay',
    'بوابة الدفع الفوري OxaPay — كريبتو متعدد الشبكات 24/7',
    'OxaPay Instant Gateway — Multi-Crypto 24/7',
    'ادفع آلياً على مدار الساعة بمختلف العملات والشبكات (USDT, TON, BTC, ETH, LTC وغيرها) وسيُضاف الرصيد فور تأكيد الدفع.',
    'Pay 24/7 across supported coins & networks via OxaPay hosted checkout. Balance credits automatically upon confirmation.',
    'OxaPay Hosted Checkout',
    'بوابة OxaPay الآلية',
    'OxaPay Automated Checkout',
    0.00,
    0.00,
    2.0000,
    10000.0000,
    'auto',
    false,
    0
  )
ON CONFLICT (id) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 2. DEPOSITS VERIFICATION METADATA, NORMALIZATION & PROTECTION
-- ----------------------------------------------------------------------------

ALTER TABLE public.deposits
  ADD COLUMN IF NOT EXISTS verification_source TEXT NOT NULL DEFAULT 'manual',
  ADD COLUMN IF NOT EXISTS external_reference TEXT NULL,
  ADD COLUMN IF NOT EXISTS onchain_payload JSONB NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_deposits_unique_method_ext_ref
  ON public.deposits (payment_method, external_reference)
  WHERE external_reference IS NOT NULL;

-- Normalize hex/blockchain TXIDs to lowercase for auto crypto methods,
-- while preserving uppercase normalization for manual reference numbers.
CREATE OR REPLACE FUNCTION public.normalize_deposit_ref()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.payment_method IN ('usdt_trc20', 'usdt_bep20', 'oxapay', 'usdt') THEN
    NEW.transaction_ref := lower(btrim(COALESCE(NEW.transaction_ref, '')));
  ELSE
    NEW.transaction_ref := upper(btrim(COALESCE(NEW.transaction_ref, '')));
  END IF;

  NEW.external_reference := NULLIF(btrim(COALESCE(NEW.external_reference, '')), '');
  RETURN NEW;
END;
$$;

-- Prevent anon/authenticated clients from tampering with verification metadata
CREATE OR REPLACE FUNCTION public.protect_deposit_crypto_columns()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF current_user IN ('anon', 'authenticated') THEN
    IF TG_OP = 'INSERT' THEN
      NEW.verification_source := 'manual';
      NEW.external_reference := NULL;
      NEW.onchain_payload := NULL;
    ELSIF TG_OP = 'UPDATE' THEN
      IF NEW.verification_source IS DISTINCT FROM OLD.verification_source
         OR NEW.external_reference IS DISTINCT FROM OLD.external_reference
         OR NEW.onchain_payload IS DISTINCT FROM OLD.onchain_payload THEN
        RAISE EXCEPTION 'FORBIDDEN_DEPOSIT_VERIFICATION_UPDATE';
      END IF;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_deposit_crypto_cols ON public.deposits;
CREATE TRIGGER trg_protect_deposit_crypto_cols
  BEFORE INSERT OR UPDATE ON public.deposits
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_deposit_crypto_columns();

-- Restrict manual submit_deposit RPC strictly to manual payment methods
-- so authenticated users cannot forge unverified auto crypto deposits.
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

  IF v_method.mode <> 'manual' THEN
    RAISE EXCEPTION 'PAYMENT_METHOD_AUTO_ONLY';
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
    status,
    verification_source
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
    'pending',
    'manual'
  )
  RETURNING * INTO v_row;

  RETURN v_row;
END;
$$;

-- ----------------------------------------------------------------------------
-- 3. SERVICE-ROLE ATOMIC AUTO-CREDIT RPC (system_auto_credit_deposit)
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.system_auto_credit_deposit(
  p_user_id UUID,
  p_payment_method TEXT,
  p_amount_usd NUMERIC,
  p_transaction_ref TEXT,
  p_verification_source TEXT,
  p_external_reference TEXT DEFAULT NULL,
  p_onchain_payload JSONB DEFAULT NULL,
  p_user_note TEXT DEFAULT '',
  p_existing_deposit_id UUID DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_clean_ref TEXT;
  v_clean_ext TEXT;
  v_lock_key TEXT;
  v_dep public.deposits%ROWTYPE;
  v_method public.payment_methods%ROWTYPE;
  v_target_uid UUID;
  v_profile public.profiles%ROWTYPE;
  v_rate NUMERIC(12,4);
  v_fee NUMERIC(12,4);
  v_bonus NUMERIC(12,4);
  v_net NUMERIC(12,4);
  v_bal_after NUMERIC(12,4);
  v_source TEXT := btrim(COALESCE(p_verification_source, 'auto'));
BEGIN
  IF p_user_id IS NULL AND p_existing_deposit_id IS NULL THEN
    RAISE EXCEPTION 'USER_ID_REQUIRED';
  END IF;

  IF p_amount_usd IS NULL OR p_amount_usd <= 0 THEN
    RAISE EXCEPTION 'INVALID_AMOUNT';
  END IF;

  v_clean_ref := lower(btrim(COALESCE(p_transaction_ref, '')));
  IF length(v_clean_ref) < 3 THEN
    RAISE EXCEPTION 'INVALID_TRANSACTION_REF';
  END IF;

  v_clean_ext := NULLIF(btrim(COALESCE(p_external_reference, '')), '');

  -- Serialize concurrent auto-credit attempts for the same TXID / external reference
  v_lock_key := COALESCE(p_payment_method, '') || ':' || COALESCE(v_clean_ext, v_clean_ref);
  PERFORM pg_advisory_xact_lock(hashtext(v_lock_key));
  IF v_clean_ext IS NOT NULL THEN
    PERFORM pg_advisory_xact_lock(hashtext(COALESCE(p_payment_method, '') || ':tx:' || v_clean_ref));
  END IF;

  SELECT * INTO v_method
    FROM public.payment_methods
   WHERE id = p_payment_method;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'PAYMENT_METHOD_UNAVAILABLE';
  END IF;

  -- Locate existing deposit row if present (by explicit ID, external_reference, or method+ref)
  IF p_existing_deposit_id IS NOT NULL THEN
    SELECT * INTO v_dep
      FROM public.deposits
     WHERE id = p_existing_deposit_id
     FOR UPDATE;
  END IF;

  IF v_dep.id IS NULL AND v_clean_ext IS NOT NULL THEN
    SELECT * INTO v_dep
      FROM public.deposits
     WHERE payment_method = p_payment_method
       AND external_reference = v_clean_ext
     FOR UPDATE;
  END IF;

  IF v_dep.id IS NULL THEN
    SELECT * INTO v_dep
      FROM public.deposits
     WHERE payment_method = p_payment_method
       AND transaction_ref = v_clean_ref
     FOR UPDATE;
  END IF;

  -- Idempotent replay check: never double-credit an already approved deposit
  IF v_dep.id IS NOT NULL THEN
    IF v_dep.status = 'approved' THEN
      SELECT balance_usd INTO v_bal_after
        FROM public.profiles
       WHERE id = v_dep.user_id;

      RETURN jsonb_build_object(
        'status', 'already_credited',
        'already_credited', true,
        'deposit', to_jsonb(v_dep),
        'balance_usd', COALESCE(v_bal_after, 0)
      );
    END IF;

    IF v_dep.status = 'rejected' THEN
      RAISE EXCEPTION 'DEPOSIT_ALREADY_REVIEWED';
    END IF;
  END IF;

  -- Direct on-chain TXID methods require enabled payment method & minimum threshold
  IF v_source IN ('txid_trc20', 'txid_bep20') THEN
    IF NOT v_method.is_enabled THEN
      RAISE EXCEPTION 'PAYMENT_METHOD_UNAVAILABLE';
    END IF;
    IF p_amount_usd < v_method.min_deposit_usd THEN
      RAISE EXCEPTION 'AMOUNT_BELOW_MINIMUM:%', v_method.min_deposit_usd;
    END IF;
  END IF;

  v_target_uid := COALESCE(v_dep.user_id, p_user_id);

  SELECT * INTO v_profile
    FROM public.profiles
   WHERE id = v_target_uid
   FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'PROFILE_NOT_FOUND';
  END IF;

  IF v_profile.is_banned THEN
    RAISE EXCEPTION 'ACCOUNT_RESTRICTED';
  END IF;

  SELECT usd_to_syp_rate INTO v_rate
    FROM public.store_settings
   WHERE id = 1;
  v_rate := COALESCE(v_rate, 15200.0000);

  v_fee := ROUND(p_amount_usd * (v_method.fee_percent / 100.0000), 4);
  v_bonus := ROUND(p_amount_usd * (v_method.bonus_percent / 100.0000), 4);
  v_net := GREATEST(0.0100, ROUND(p_amount_usd - v_fee + v_bonus, 4));
  v_bal_after := ROUND(v_profile.balance_usd + v_net, 4);

  UPDATE public.profiles
     SET balance_usd = v_bal_after,
         updated_at = NOW()
   WHERE id = v_profile.id;

  IF v_dep.id IS NOT NULL THEN
    UPDATE public.deposits
       SET amount_usd = ROUND(p_amount_usd, 4),
           fee_usd = v_fee,
           bonus_usd = v_bonus,
           net_credit_usd = v_net,
           exchange_rate_snapshot = v_rate,
           status = 'approved',
           verification_source = v_source,
           external_reference = COALESCE(v_clean_ext, external_reference),
           onchain_payload = COALESCE(p_onchain_payload, onchain_payload),
           admin_note = 'Auto-verified 24/7 (' || v_source || ')',
           reviewed_at = NOW()
     WHERE id = v_dep.id
     RETURNING * INTO v_dep;
  ELSE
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
      status,
      verification_source,
      external_reference,
      onchain_payload,
      admin_note,
      reviewed_at
    )
    VALUES (
      v_profile.id,
      v_method.id,
      ROUND(p_amount_usd, 4),
      v_fee,
      v_bonus,
      v_net,
      v_rate,
      v_clean_ref,
      '',
      COALESCE(btrim(p_user_note), ''),
      'approved',
      v_source,
      v_clean_ext,
      p_onchain_payload,
      'Auto-verified 24/7 (' || v_source || ')',
      NOW()
    )
    RETURNING * INTO v_dep;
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
    note,
    created_by
  )
  VALUES (
    v_profile.id,
    'deposit',
    v_net,
    v_profile.balance_usd,
    v_bal_after,
    'deposit',
    v_dep.id,
    'شحن تلقائي 24/7 — ' || v_method.name_ar,
    'Auto Deposit 24/7 — ' || v_method.name_en,
    v_source || ' • ' || v_dep.transaction_ref,
    v_profile.id
  );

  RETURN jsonb_build_object(
    'status', 'credited',
    'already_credited', false,
    'deposit', to_jsonb(v_dep),
    'balance_before', v_profile.balance_usd,
    'balance_usd', v_bal_after
  );
END;
$$;

REVOKE ALL ON FUNCTION public.system_auto_credit_deposit(
  UUID, TEXT, NUMERIC, TEXT, TEXT, TEXT, JSONB, TEXT, UUID
) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.system_auto_credit_deposit(
  UUID, TEXT, NUMERIC, TEXT, TEXT, TEXT, JSONB, TEXT, UUID
) TO service_role;

-- ----------------------------------------------------------------------------
-- 4. ADMIN AUDIT LOGS & PARTNER ADMIN MANAGEMENT
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.admin_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID NULL REFERENCES public.profiles(id) ON DELETE SET NULL,
  actor_email TEXT NOT NULL DEFAULT '',
  action TEXT NOT NULL,
  target_type TEXT NOT NULL DEFAULT '',
  target_id TEXT NOT NULL DEFAULT '',
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_admin_audit_logs_created
  ON public.admin_audit_logs (created_at DESC);

ALTER TABLE public.admin_audit_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "admin_audit_logs_admin_read" ON public.admin_audit_logs;
CREATE POLICY "admin_audit_logs_admin_read" ON public.admin_audit_logs
  FOR SELECT USING (public.is_admin());

-- Harden require_admin() so EVERY admin (including newly promoted partners)
-- must have verified TOTP enrolled and an active AAL2 session for admin RPCs.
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

  IF NOT v_has_totp THEN
    RAISE EXCEPTION 'ADMIN_MFA_SETUP_REQUIRED';
  END IF;

  IF COALESCE(auth.jwt()->>'aal', 'aal1') <> 'aal2' THEN
    RAISE EXCEPTION 'ADMIN_MFA_REQUIRED';
  END IF;

  RETURN v_uid;
END;
$$;

-- Promote or revoke Partner Admins atomically with self-demotion & last-admin locks
CREATE OR REPLACE FUNCTION public.admin_set_user_role(
  target_user_id UUID,
  new_role TEXT
)
RETURNS public.profiles
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_admin_id UUID := public.require_admin();
  v_actor_email TEXT;
  v_target public.profiles%ROWTYPE;
  v_prev_role TEXT;
  v_remaining_admins INTEGER;
BEGIN
  IF new_role NOT IN ('customer', 'admin') THEN
    RAISE EXCEPTION 'INVALID_USER_ROLE';
  END IF;

  IF target_user_id IS NULL THEN
    RAISE EXCEPTION 'USER_NOT_FOUND';
  END IF;

  IF target_user_id = v_admin_id THEN
    RAISE EXCEPTION 'CANNOT_MODIFY_OWN_ROLE';
  END IF;

  -- Lock all admin rows in deterministic order when revoking admin role
  -- to eliminate race conditions that could remove the last active admin.
  IF new_role = 'customer' THEN
    PERFORM 1
      FROM public.profiles
     WHERE role = 'admin'
     ORDER BY id
     FOR UPDATE;
  END IF;

  SELECT * INTO v_target
    FROM public.profiles
   WHERE id = target_user_id
   FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'USER_NOT_FOUND';
  END IF;

  v_prev_role := v_target.role;

  IF new_role = 'admin' AND v_target.is_banned THEN
    RAISE EXCEPTION 'CANNOT_PROMOTE_BANNED_USER';
  END IF;

  IF v_prev_role = new_role THEN
    RETURN v_target;
  END IF;

  IF v_prev_role = 'admin' AND new_role = 'customer' THEN
    SELECT COUNT(*)::INTEGER INTO v_remaining_admins
      FROM public.profiles
     WHERE role = 'admin'
       AND is_banned = false
       AND id <> target_user_id;

    IF v_remaining_admins < 1 THEN
      RAISE EXCEPTION 'CANNOT_REMOVE_LAST_ADMIN';
    END IF;
  END IF;

  UPDATE public.profiles
     SET role = new_role,
         updated_at = NOW()
   WHERE id = target_user_id
   RETURNING * INTO v_target;

  SELECT email INTO v_actor_email
    FROM public.profiles
   WHERE id = v_admin_id;

  INSERT INTO public.admin_audit_logs (
    actor_id,
    actor_email,
    action,
    target_type,
    target_id,
    details
  )
  VALUES (
    v_admin_id,
    COALESCE(v_actor_email, ''),
    CASE
      WHEN new_role = 'admin' THEN 'promote_partner_admin'
      ELSE 'revoke_partner_admin'
    END,
    'profile',
    target_user_id::TEXT,
    jsonb_build_object(
      'target_email', v_target.email,
      'previous_role', v_prev_role,
      'new_role', new_role
    )
  );

  RETURN v_target;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_set_user_role(UUID, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_set_user_role(UUID, TEXT) TO authenticated;


-- Safe service-role helper to read 2FA enrollment state of admin/partner accounts
CREATE OR REPLACE FUNCTION public.get_admin_mfa_statuses()
RETURNS TABLE (user_id UUID, has_verified_totp BOOLEAN)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT
    p.id AS user_id,
    EXISTS (
      SELECT 1
        FROM auth.mfa_factors f
       WHERE f.user_id = p.id
         AND f.factor_type = 'totp'
         AND f.status = 'verified'
    ) AS has_verified_totp
  FROM public.profiles p
  WHERE p.role = 'admin';
$$;

REVOKE ALL ON FUNCTION public.get_admin_mfa_statuses() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_admin_mfa_statuses() TO service_role;
