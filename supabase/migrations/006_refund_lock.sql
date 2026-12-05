-- =============================================================================
-- VIFORGE 3D DATABASE MIGRATION: 006_refund_lock.sql
-- Advisory lock helper to serialize concurrent refund attempts per order
-- =============================================================================
-- IMPORTANT: This lock is transaction-scoped. It only provides serialization
-- if called INSIDE a transaction that also contains the refund logic.
-- Standalone RPC calls release the lock before the caller proceeds.

CREATE OR REPLACE FUNCTION public.acquire_refund_lock(p_order_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext('refund:' || p_order_id::text));
  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION public.acquire_refund_lock(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.acquire_refund_lock(uuid) TO service_role;

-- Atomic DB-side refund cap validation & advisory lock acquisition
CREATE OR REPLACE FUNCTION public.process_refund_atomic(
  p_order_id uuid,
  p_amount numeric,
  p_reason text
)
RETURNS TABLE(success boolean, refund_id text, message text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_paid numeric;
  v_refunded numeric;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext('refund:' || p_order_id::text));

  SELECT amount_paid INTO v_paid FROM orders WHERE id = p_order_id FOR UPDATE;
  IF v_paid IS NULL THEN
    RETURN QUERY SELECT false, NULL::text, 'ORDER_NOT_FOUND';
    RETURN;
  END IF;

  -- CONTRACT: Refunds are recorded as NEW payment rows with status='refunded'
  -- and amount=refunded_portion. The original captured row MUST NOT be updated
  -- in-place. If the flow ever changes to update-in-place, this SUM must be
  -- changed to SUM(refund_amount) and a refund_amount column added.
  SELECT COALESCE(SUM(amount), 0) INTO v_refunded
    FROM payments WHERE order_id = p_order_id AND status = 'refunded';

  IF p_amount <= 0 OR p_amount > (v_paid - v_refunded) THEN
    RETURN QUERY SELECT false, NULL::text, 'REFUND_EXCEEDS_PAID';
    RETURN;
  END IF;

  RETURN QUERY SELECT true, NULL::text, (v_paid - v_refunded)::text;
END;
$$;

REVOKE ALL ON FUNCTION public.process_refund_atomic(uuid, numeric, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.process_refund_atomic(uuid, numeric, text) TO service_role;
