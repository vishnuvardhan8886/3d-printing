-- =============================================================================
-- VIFORGE 3D DATABASE MIGRATION: 008_refund_pending.sql
-- Inserts a refund_pending row inside process_refund_atomic while holding
-- pg_advisory_xact_lock so concurrent callers across instances see the reservation
-- =============================================================================

ALTER TABLE payments DROP CONSTRAINT IF EXISTS payments_status_check;
ALTER TABLE payments ADD CONSTRAINT payments_status_check
  CHECK (status IN ('pending', 'captured', 'failed', 'refunded', 'refund_pending'));

DROP FUNCTION IF EXISTS public.process_refund_atomic(uuid, numeric, text);

CREATE OR REPLACE FUNCTION public.process_refund_atomic(
  p_order_id uuid,
  p_amount numeric,
  p_reason text
)
RETURNS TABLE(success boolean, message text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_paid numeric;
  v_refunded numeric;
  v_pending numeric;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext('refund:' || p_order_id::text));

  SELECT amount_paid INTO v_paid FROM orders WHERE id = p_order_id FOR UPDATE;
  IF v_paid IS NULL THEN
    RETURN QUERY SELECT false, 'ORDER_NOT_FOUND'::text;
    RETURN;
  END IF;

  SELECT COALESCE(SUM(amount), 0) INTO v_refunded
    FROM payments WHERE order_id = p_order_id AND status = 'refunded';

  SELECT COALESCE(SUM(amount), 0) INTO v_pending
    FROM payments WHERE order_id = p_order_id AND status = 'refund_pending';

  -- Note: 'failed' is intentionally excluded -- a failed Razorpay call does
  -- not reduce the remaining refundable amount. The audit trail is preserved
  -- via the 'failed' row.
  IF p_amount <= 0 OR (v_refunded + v_pending + p_amount) > v_paid THEN
    RETURN QUERY SELECT false, 'REFUND_EXCEEDS_PAID'::text;
    RETURN;
  END IF;

  -- Insert pending row so concurrent callers see the reservation
  INSERT INTO payments (order_id, payment_type, amount, status, created_at, updated_at)
    VALUES (p_order_id, 'full', p_amount, 'refund_pending', now(), now());

  RETURN QUERY SELECT true, 'PENDING_INSERTED'::text;
END;
$$;

REVOKE ALL ON FUNCTION public.process_refund_atomic(uuid, numeric, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.process_refund_atomic(uuid, numeric, text) TO service_role;
