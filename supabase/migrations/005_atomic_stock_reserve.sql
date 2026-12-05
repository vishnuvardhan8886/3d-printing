-- =============================================================================
-- VIFORGE 3D DATABASE MIGRATION: 005_atomic_stock_reserve.sql
-- Atomic conditional stock reservation to prevent concurrent overselling
-- (Skips stock decrement for is_made_to_order products)
-- =============================================================================

CREATE OR REPLACE FUNCTION public.reserve_product_stock(p_product_id uuid, p_qty int)
RETURNS int
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_made_to_order boolean;
  updated int;
BEGIN
  IF p_qty IS NULL OR p_qty <= 0 THEN
    RAISE EXCEPTION 'INVALID_QUANTITY';
  END IF;

  SELECT is_made_to_order INTO v_made_to_order
    FROM products
   WHERE id = p_product_id;

  IF v_made_to_order IS NULL THEN
    RAISE EXCEPTION 'PRODUCT_NOT_FOUND';
  END IF;

  IF v_made_to_order THEN
    RETURN NULL; -- sentinel: no physical stock to decrement, reservation allowed
  END IF;

  UPDATE products
     SET stock_quantity = stock_quantity - p_qty,
         updated_at = NOW()
   WHERE id = p_product_id
     AND stock_quantity >= p_qty
  RETURNING stock_quantity INTO updated;

  IF updated IS NULL THEN
    RAISE EXCEPTION 'INSUFFICIENT_STOCK';
  END IF;

  RETURN updated;
END;
$$;

REVOKE ALL ON FUNCTION public.reserve_product_stock(uuid, int) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.reserve_product_stock(uuid, int) TO authenticated, service_role;
