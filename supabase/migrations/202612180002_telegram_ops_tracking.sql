-- ============================================================================
-- ADREN STORE — Migration 0002: Telegram Operations Room Tracking Columns
-- Target: Supabase PostgreSQL
-- Purpose: Store Telegram message references on deposits, orders, and tickets
--          so server actions can edit status cards live via editMessageText.
-- ============================================================================

-- 1. Add tracking columns to deposits, orders, and support_tickets
ALTER TABLE public.deposits
  ADD COLUMN IF NOT EXISTS telegram_chat_id TEXT NULL,
  ADD COLUMN IF NOT EXISTS telegram_thread_id INTEGER NULL,
  ADD COLUMN IF NOT EXISTS telegram_message_id BIGINT NULL;

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS telegram_chat_id TEXT NULL,
  ADD COLUMN IF NOT EXISTS telegram_thread_id INTEGER NULL,
  ADD COLUMN IF NOT EXISTS telegram_message_id BIGINT NULL;

ALTER TABLE public.support_tickets
  ADD COLUMN IF NOT EXISTS telegram_chat_id TEXT NULL,
  ADD COLUMN IF NOT EXISTS telegram_thread_id INTEGER NULL,
  ADD COLUMN IF NOT EXISTS telegram_message_id BIGINT NULL;

-- 2. Trigger preventing anon/authenticated clients from setting or tampering with
--    Telegram message tracking columns (only server-side service_role writes them).
CREATE OR REPLACE FUNCTION public.protect_telegram_ops_columns()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF current_user IN ('anon', 'authenticated') THEN
    IF TG_OP = 'INSERT' THEN
      NEW.telegram_chat_id := NULL;
      NEW.telegram_thread_id := NULL;
      NEW.telegram_message_id := NULL;
    ELSIF TG_OP = 'UPDATE' THEN
      IF NEW.telegram_chat_id IS DISTINCT FROM OLD.telegram_chat_id
         OR NEW.telegram_thread_id IS DISTINCT FROM OLD.telegram_thread_id
         OR NEW.telegram_message_id IS DISTINCT FROM OLD.telegram_message_id THEN
        RAISE EXCEPTION 'FORBIDDEN_TELEGRAM_TRACKING_UPDATE';
      END IF;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_deposits_tg_cols ON public.deposits;
CREATE TRIGGER trg_protect_deposits_tg_cols
  BEFORE INSERT OR UPDATE ON public.deposits
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_telegram_ops_columns();

DROP TRIGGER IF EXISTS trg_protect_orders_tg_cols ON public.orders;
CREATE TRIGGER trg_protect_orders_tg_cols
  BEFORE INSERT OR UPDATE ON public.orders
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_telegram_ops_columns();

DROP TRIGGER IF EXISTS trg_protect_tickets_tg_cols ON public.support_tickets;
CREATE TRIGGER trg_protect_tickets_tg_cols
  BEFORE INSERT OR UPDATE ON public.support_tickets
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_telegram_ops_columns();
