-- ============================================================================
-- ADREN STORE — Migration 0004: Multi-Supplier Fulfillment Router & Bulk Epin
-- Target: Supabase PostgreSQL
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. EXTEND product_packages FOR MULTI-SUPPLIER ROUTING & MARGIN GUARD
-- ----------------------------------------------------------------------------

ALTER TABLE public.product_packages
  ADD COLUMN IF NOT EXISTS fulfillment_mode TEXT NOT NULL DEFAULT 'manual'
    CHECK (fulfillment_mode IN ('vault', 'supplier_api', 'manual')),
  ADD COLUMN IF NOT EXISTS supplier_provider TEXT NULL,
  ADD COLUMN IF NOT EXISTS supplier_product_id TEXT NULL,
  ADD COLUMN IF NOT EXISTS supplier_meta JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS max_supplier_cost_usd NUMERIC(12,4) NULL
    CHECK (max_supplier_cost_usd IS NULL OR max_supplier_cost_usd >= 0),
  ADD COLUMN IF NOT EXISTS auto_fallback_to_manual BOOLEAN NOT NULL DEFAULT true;

-- Backfill existing vault (digital_code) packages cleanly while keeping id_topup manual
UPDATE public.product_packages pkg
   SET fulfillment_mode = 'vault'
  FROM public.products prod
 WHERE pkg.product_id = prod.id
   AND prod.delivery_type = 'digital_code'
   AND pkg.fulfillment_mode = 'manual'
   AND pkg.supplier_provider IS NULL;

-- ----------------------------------------------------------------------------
-- 2. EXTEND orders FOR EXTERNAL SUPPLIER TRACKING (SERVICE_ROLE ONLY WRITES)
-- ----------------------------------------------------------------------------

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS supplier_provider TEXT NULL,
  ADD COLUMN IF NOT EXISTS supplier_order_id TEXT NULL,
  ADD COLUMN IF NOT EXISTS supplier_status TEXT NULL,
  ADD COLUMN IF NOT EXISTS supplier_cost_usd NUMERIC(12,4) NULL,
  ADD COLUMN IF NOT EXISTS supplier_response JSONB NULL;

CREATE INDEX IF NOT EXISTS idx_orders_supplier_lookup
  ON public.orders (supplier_provider, supplier_order_id)
  WHERE supplier_order_id IS NOT NULL;

CREATE OR REPLACE FUNCTION public.protect_order_supplier_columns()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF current_user IN ('anon', 'authenticated') THEN
    IF TG_OP = 'INSERT' THEN
      NEW.supplier_provider := NULL;
      NEW.supplier_order_id := NULL;
      NEW.supplier_status := NULL;
      NEW.supplier_cost_usd := NULL;
      NEW.supplier_response := NULL;
    ELSIF TG_OP = 'UPDATE' THEN
      IF NEW.supplier_provider IS DISTINCT FROM OLD.supplier_provider
         OR NEW.supplier_order_id IS DISTINCT FROM OLD.supplier_order_id
         OR NEW.supplier_status IS DISTINCT FROM OLD.supplier_status
         OR NEW.supplier_cost_usd IS DISTINCT FROM OLD.supplier_cost_usd
         OR NEW.supplier_response IS DISTINCT FROM OLD.supplier_response THEN
        RAISE EXCEPTION 'FORBIDDEN_ORDER_SUPPLIER_UPDATE';
      END IF;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_order_supplier_cols ON public.orders;
CREATE TRIGGER trg_protect_order_supplier_cols
  BEFORE INSERT OR UPDATE ON public.orders
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_order_supplier_columns();

-- ----------------------------------------------------------------------------
-- 3. PACKAGE STOCK COUNTS & ATOMIC CHECKOUT ROUTING AWARENESS
-- ----------------------------------------------------------------------------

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
      WHEN pkg.fulfillment_mode = 'vault' THEN (
        SELECT COUNT(*)::INTEGER
          FROM public.digital_codes dc
         WHERE dc.package_id = pkg.id AND dc.status = 'available'
      )
      WHEN pkg.fulfillment_mode = 'supplier_api' THEN
        CASE
          WHEN pkg.manual_stock > 0 THEN pkg.manual_stock
          ELSE 999
        END
      ELSE pkg.manual_stock
    END AS available_count
  FROM public.product_packages pkg
  JOIN public.products prod ON prod.id = pkg.product_id
  WHERE pkg.is_active = true AND prod.is_active = true;
$$;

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

  -- Idempotency check
  SELECT jsonb_agg(
    jsonb_build_object(
      'id', o.id,
      'order_number', o.order_number,
      'status', o.status,
      'delivery_type', o.delivery_type,
      'fulfillment_mode', COALESCE(pkg.fulfillment_mode, 'manual'),
      'supplier_provider', o.supplier_provider,
      'total_price_usd', o.total_price_usd,
      'product_name_ar', o.product_name_ar,
      'product_name_en', o.product_name_en,
      'package_label_ar', o.package_label_ar,
      'package_label_en', o.package_label_en,
      'target_inputs', o.target_inputs,
      'idempotent_replay', true
    ) ORDER BY o.created_at ASC
  )
    INTO v_existing_orders
    FROM public.orders o
    LEFT JOIN public.product_packages pkg ON pkg.id = o.package_id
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

    IF v_pkg.fulfillment_mode = 'vault' THEN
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
    ELSIF v_pkg.fulfillment_mode = 'supplier_api' THEN
      -- Supplier API packages rely on live upstream stock & balance checks
      v_remaining_stock := CASE WHEN v_pkg.manual_stock > 0 THEN v_pkg.manual_stock ELSE 999 END;
      v_order_status := 'processing';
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
      supplier_provider,
      supplier_status,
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
      CASE WHEN v_pkg.fulfillment_mode = 'supplier_api' THEN v_pkg.supplier_provider ELSE NULL END,
      CASE WHEN v_pkg.fulfillment_mode = 'supplier_api' THEN 'queued' ELSE NULL END,
      CASE WHEN v_order_status = 'completed' THEN NOW() ELSE NULL END
    )
    RETURNING id, order_number INTO v_order_id, v_order_num;

    INSERT INTO public.order_costs (order_id, unit_cost_usd, total_cost_usd)
    VALUES (v_order_id, v_unit_cost, ROUND(v_unit_cost * v_qty, 4));

    IF v_pkg.fulfillment_mode = 'vault' AND v_claimed_ids IS NOT NULL THEN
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
      'fulfillment_mode', v_pkg.fulfillment_mode,
      'supplier_provider', CASE WHEN v_pkg.fulfillment_mode = 'supplier_api' THEN v_pkg.supplier_provider ELSE NULL END,
      'product_name_ar', v_prod.name_ar,
      'product_name_en', v_prod.name_en,
      'package_label_ar', CASE WHEN v_qty > 1 THEN v_pkg.label_ar || ' ×' || v_qty::TEXT ELSE v_pkg.label_ar END,
      'package_label_en', CASE WHEN v_qty > 1 THEN v_pkg.label_en || ' ×' || v_qty::TEXT ELSE v_pkg.label_en END,
      'total_price_usd', v_line_total,
      'target_inputs', v_targets,
      'codes', COALESCE(to_jsonb(v_claimed_codes), '[]'::jsonb),
      'remaining_stock', v_remaining_stock,
      'low_stock_alert', (v_pkg.fulfillment_mode <> 'supplier_api' AND v_remaining_stock <= v_pkg.low_stock_threshold)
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

-- Avoid phantom manual_stock increments when an admin rejects a supplier fallback order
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
  v_pkg_mode TEXT;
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

    IF v_order.refunded_at IS NOT NULL THEN
      RAISE EXCEPTION 'ORDER_ALREADY_REFUNDED';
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

    SELECT fulfillment_mode INTO v_pkg_mode
      FROM public.product_packages
     WHERE id = v_order.package_id;

    IF COALESCE(v_pkg_mode, 'manual') = 'manual' AND v_order.delivery_type <> 'digital_code' THEN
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

-- ----------------------------------------------------------------------------
-- 4. SERVICE-ROLE ATOMIC SUPPLIER FINALIZATION & AUTO-REFUND RPC
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.system_finalize_supplier_order(
  p_order_id UUID,
  p_action TEXT, -- 'completed' | 'processing' | 'fallback_manual' | 'rejected'
  p_supplier_provider TEXT DEFAULT NULL,
  p_supplier_order_id TEXT DEFAULT NULL,
  p_supplier_status TEXT DEFAULT NULL,
  p_supplier_cost_usd NUMERIC DEFAULT NULL,
  p_supplier_response JSONB DEFAULT NULL,
  p_delivered_codes TEXT[] DEFAULT NULL,
  p_delivery_note TEXT DEFAULT '',
  p_rejection_reason TEXT DEFAULT ''
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_order public.orders%ROWTYPE;
  v_profile public.profiles%ROWTYPE;
  v_bal_after NUMERIC(12,4);
  v_code TEXT;
  v_clean_note TEXT := btrim(COALESCE(p_delivery_note, ''));
  v_clean_reason TEXT := btrim(COALESCE(p_rejection_reason, ''));
BEGIN
  IF p_action NOT IN ('completed', 'processing', 'fallback_manual', 'rejected') THEN
    RAISE EXCEPTION 'INVALID_FINALIZE_ACTION';
  END IF;

  SELECT * INTO v_order
    FROM public.orders
   WHERE id = p_order_id
   FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'ORDER_NOT_FOUND';
  END IF;

  -- Idempotency guard: never double-finalize or double-refund an order
  IF v_order.status IN ('completed', 'rejected') THEN
    RETURN jsonb_build_object(
      'ok', true,
      'already_finalized', true,
      'order', to_jsonb(v_order)
    );
  END IF;

  IF p_action = 'completed' THEN
    UPDATE public.orders
       SET status = 'completed',
           supplier_provider = COALESCE(NULLIF(btrim(p_supplier_provider), ''), supplier_provider),
           supplier_order_id = COALESCE(NULLIF(btrim(p_supplier_order_id), ''), supplier_order_id),
           supplier_status = COALESCE(NULLIF(btrim(p_supplier_status), ''), 'completed'),
           supplier_cost_usd = COALESCE(ROUND(p_supplier_cost_usd, 4), supplier_cost_usd),
           supplier_response = COALESCE(p_supplier_response, supplier_response),
           delivery_note = CASE WHEN v_clean_note <> '' THEN v_clean_note ELSE delivery_note END,
           processed_at = NOW(),
           updated_at = NOW()
     WHERE id = v_order.id
     RETURNING * INTO v_order;

    IF p_supplier_cost_usd IS NOT NULL THEN
      INSERT INTO public.order_costs (order_id, unit_cost_usd, total_cost_usd)
      VALUES (
        v_order.id,
        ROUND(p_supplier_cost_usd / GREATEST(1, v_order.quantity), 4),
        ROUND(p_supplier_cost_usd, 4)
      )
      ON CONFLICT (order_id) DO UPDATE
        SET unit_cost_usd = EXCLUDED.unit_cost_usd,
            total_cost_usd = EXCLUDED.total_cost_usd;
    END IF;

    IF p_delivered_codes IS NOT NULL AND array_length(p_delivered_codes, 1) > 0 THEN
      FOREACH v_code IN ARRAY p_delivered_codes
      LOOP
        v_code := btrim(COALESCE(v_code, ''));
        IF length(v_code) >= 3 THEN
          INSERT INTO public.digital_codes (
            package_id,
            code,
            status,
            claimed_order_id,
            claimed_by,
            claimed_at
          )
          VALUES (
            v_order.package_id,
            v_code,
            'claimed',
            v_order.id,
            v_order.user_id,
            NOW()
          )
          ON CONFLICT (package_id, code) DO UPDATE
            SET status = 'claimed',
                claimed_order_id = v_order.id,
                claimed_by = v_order.user_id,
                claimed_at = COALESCE(public.digital_codes.claimed_at, NOW());
        END IF;
      END LOOP;
    END IF;

  ELSIF p_action = 'processing' THEN
    UPDATE public.orders
       SET status = 'processing',
           supplier_provider = COALESCE(NULLIF(btrim(p_supplier_provider), ''), supplier_provider),
           supplier_order_id = COALESCE(NULLIF(btrim(p_supplier_order_id), ''), supplier_order_id),
           supplier_status = COALESCE(NULLIF(btrim(p_supplier_status), ''), 'processing'),
           supplier_cost_usd = COALESCE(ROUND(p_supplier_cost_usd, 4), supplier_cost_usd),
           supplier_response = COALESCE(p_supplier_response, supplier_response),
           updated_at = NOW()
     WHERE id = v_order.id
     RETURNING * INTO v_order;

    IF p_supplier_cost_usd IS NOT NULL THEN
      INSERT INTO public.order_costs (order_id, unit_cost_usd, total_cost_usd)
      VALUES (
        v_order.id,
        ROUND(p_supplier_cost_usd / GREATEST(1, v_order.quantity), 4),
        ROUND(p_supplier_cost_usd, 4)
      )
      ON CONFLICT (order_id) DO UPDATE
        SET unit_cost_usd = EXCLUDED.unit_cost_usd,
            total_cost_usd = EXCLUDED.total_cost_usd;
    END IF;

  ELSIF p_action = 'fallback_manual' THEN
    UPDATE public.orders
       SET status = 'pending',
           supplier_provider = COALESCE(NULLIF(btrim(p_supplier_provider), ''), supplier_provider),
           supplier_order_id = COALESCE(NULLIF(btrim(p_supplier_order_id), ''), supplier_order_id),
           supplier_status = COALESCE(NULLIF(btrim(p_supplier_status), ''), 'fallback_manual'),
           supplier_response = COALESCE(p_supplier_response, supplier_response),
           updated_at = NOW()
     WHERE id = v_order.id
     RETURNING * INTO v_order;

  ELSIF p_action = 'rejected' THEN
    IF v_order.refunded_at IS NOT NULL THEN
      RETURN jsonb_build_object(
        'ok', true,
        'already_finalized', true,
        'order', to_jsonb(v_order)
      );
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
      COALESCE(NULLIF(v_clean_reason, ''), 'Supplier order failed'),
      v_profile.id
    );

    UPDATE public.orders
       SET status = 'rejected',
           rejection_reason = COALESCE(NULLIF(v_clean_reason, ''), 'Supplier fulfillment failed'),
           supplier_provider = COALESCE(NULLIF(btrim(p_supplier_provider), ''), supplier_provider),
           supplier_order_id = COALESCE(NULLIF(btrim(p_supplier_order_id), ''), supplier_order_id),
           supplier_status = COALESCE(NULLIF(btrim(p_supplier_status), ''), 'failed'),
           supplier_cost_usd = COALESCE(ROUND(p_supplier_cost_usd, 4), supplier_cost_usd),
           supplier_response = COALESCE(p_supplier_response, supplier_response),
           refunded_at = NOW(),
           processed_at = NOW(),
           updated_at = NOW()
     WHERE id = v_order.id
     RETURNING * INTO v_order;
  END IF;

  RETURN jsonb_build_object(
    'ok', true,
    'already_finalized', false,
    'order', to_jsonb(v_order)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.system_finalize_supplier_order(
  UUID, TEXT, TEXT, TEXT, TEXT, NUMERIC, JSONB, TEXT[], TEXT, TEXT
) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.system_finalize_supplier_order(
  UUID, TEXT, TEXT, TEXT, TEXT, NUMERIC, JSONB, TEXT[], TEXT, TEXT
) TO service_role;
