-- =============================================================================
-- FORMORA 3D DATABASE MIGRATION: 002_security_rls.sql
-- Row Level Security (RLS) & Authorization Functions
-- =============================================================================

-- Enable Row Level Security on all 15 tables
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE custom_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE request_files ENABLE ROW LEVEL SECURITY;
ALTER TABLE quotes ENABLE ROW LEVEL SECURITY;
ALTER TABLE quote_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE shipments ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_webhook_events ENABLE ROW LEVEL SECURITY;

-- -----------------------------------------------------------------------------
-- Helper Function: Check if currently authenticated user is an admin
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
$$;

-- -----------------------------------------------------------------------------
-- Automatic Profile Sync on Supabase Auth Signup
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email, phone, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
    NEW.email,
    NEW.raw_user_meta_data->>'phone',
    COALESCE(NEW.raw_user_meta_data->>'role', 'customer')
  )
  ON CONFLICT (id) DO UPDATE
  SET email = EXCLUDED.email,
      full_name = COALESCE(EXCLUDED.full_name, profiles.full_name);
  RETURN NEW;
END;
$$;

-- Drop trigger if exists and recreate
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT OR UPDATE ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- -----------------------------------------------------------------------------
-- 1. PROFILES POLICIES
-- -----------------------------------------------------------------------------
CREATE POLICY "Users can view own profile"
  ON profiles FOR SELECT
  USING (auth.uid() = id OR public.is_admin());

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  USING (auth.uid() = id OR public.is_admin());

-- -----------------------------------------------------------------------------
-- 2. CATEGORIES POLICIES
-- -----------------------------------------------------------------------------
CREATE POLICY "Public can view active categories"
  ON categories FOR SELECT
  USING (is_active = true OR public.is_admin());

CREATE POLICY "Admins can manage categories"
  ON categories FOR ALL
  USING (public.is_admin());

-- -----------------------------------------------------------------------------
-- 3. PRODUCTS & PRODUCT IMAGES POLICIES
-- -----------------------------------------------------------------------------
CREATE POLICY "Public can view published products"
  ON products FOR SELECT
  USING ((is_published = true AND is_deleted = false) OR public.is_admin());

CREATE POLICY "Admins can manage products"
  ON products FOR ALL
  USING (public.is_admin());

CREATE POLICY "Public can view product images"
  ON product_images FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM products p
    WHERE p.id = product_images.product_id
      AND ((p.is_published = true AND p.is_deleted = false) OR public.is_admin())
  ));

CREATE POLICY "Admins can manage product images"
  ON product_images FOR ALL
  USING (public.is_admin());

-- -----------------------------------------------------------------------------
-- 4. CUSTOM REQUESTS & FILES POLICIES
-- -----------------------------------------------------------------------------
CREATE POLICY "Customers can view own requests"
  ON custom_requests FOR SELECT
  USING (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "Anyone can submit a custom request"
  ON custom_requests FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Admins can update requests"
  ON custom_requests FOR UPDATE
  USING (public.is_admin());

CREATE POLICY "Customers can view own request files"
  ON request_files FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM custom_requests r
    WHERE r.id = request_files.request_id
      AND (r.user_id = auth.uid() OR public.is_admin())
  ));

CREATE POLICY "Anyone can insert request files"
  ON request_files FOR INSERT
  WITH CHECK (true);

-- -----------------------------------------------------------------------------
-- 5. QUOTATIONS & ITEMS POLICIES
-- -----------------------------------------------------------------------------
CREATE POLICY "Customers can view their quotes"
  ON quotes FOR SELECT
  USING (
    customer_id = auth.uid() 
    OR customer_email = (SELECT email FROM auth.users WHERE id = auth.uid())
    OR public.is_admin()
  );

CREATE POLICY "Customers can accept or request changes on quotes"
  ON quotes FOR UPDATE
  USING (customer_id = auth.uid())
  WITH CHECK (
    customer_id = auth.uid()
    AND total_amount = (SELECT total_amount FROM quotes q WHERE q.id = quotes.id)
    AND advance_amount = (SELECT advance_amount FROM quotes q WHERE q.id = quotes.id)
    AND balance_amount = (SELECT balance_amount FROM quotes q WHERE q.id = quotes.id)
  );

CREATE POLICY "Admins can manage all quotes"
  ON quotes FOR ALL
  USING (public.is_admin());

-- Column-level privilege lockdown (defense-in-depth):
-- Restricts authenticated users to only update status, change notes, and updated_at.
-- Prevents tampering with total_amount, advance_amount, or pricing at the PostgreSQL privilege layer.
REVOKE UPDATE ON quotes FROM authenticated;
GRANT UPDATE (status, change_request_notes, updated_at) ON quotes TO authenticated;

CREATE POLICY "Customers can view quote items for their quotes"
  ON quote_items FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM quotes q
    WHERE q.id = quote_items.quote_id
      AND (
        q.customer_id = auth.uid() 
        OR q.customer_email = (SELECT email FROM auth.users WHERE id = auth.uid())
        OR public.is_admin()
      )
  ));

CREATE POLICY "Admins can manage quote items"
  ON quote_items FOR ALL
  USING (public.is_admin());

-- -----------------------------------------------------------------------------
-- 6. ORDERS & ORDER ITEMS POLICIES
-- -----------------------------------------------------------------------------
CREATE POLICY "Customers can view own orders"
  ON orders FOR SELECT
  USING (user_id = auth.uid() OR public.is_admin());

CREATE POLICY "Admins can manage all orders"
  ON orders FOR ALL
  USING (public.is_admin());

CREATE POLICY "Customers can view order items for own orders"
  ON order_items FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM orders o
    WHERE o.id = order_items.order_id
      AND (o.user_id = auth.uid() OR public.is_admin())
  ));

CREATE POLICY "Admins can manage order items"
  ON order_items FOR ALL
  USING (public.is_admin());

-- -----------------------------------------------------------------------------
-- 7. PAYMENTS, SHIPMENTS, STATUS HISTORY
-- -----------------------------------------------------------------------------
CREATE POLICY "Customers can view own payments"
  ON payments FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM orders o
    WHERE o.id = payments.order_id
      AND (o.user_id = auth.uid() OR public.is_admin())
  ));

CREATE POLICY "Admins can view and manage payments"
  ON payments FOR ALL
  USING (public.is_admin());

CREATE POLICY "Customers can view own shipments"
  ON shipments FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM orders o
    WHERE o.id = shipments.order_id
      AND (o.user_id = auth.uid() OR public.is_admin())
  ));

CREATE POLICY "Admins can manage shipments"
  ON shipments FOR ALL
  USING (public.is_admin());

CREATE POLICY "Customers can view order status history"
  ON order_status_history FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM orders o
    WHERE o.id = order_status_history.order_id
      AND (o.user_id = auth.uid() OR public.is_admin())
  ));

CREATE POLICY "Admins can manage status history"
  ON order_status_history FOR ALL
  USING (public.is_admin());

-- -----------------------------------------------------------------------------
-- 8. NOTIFICATIONS & WEBHOOK EVENTS
-- -----------------------------------------------------------------------------
CREATE POLICY "Users can view and update own notifications"
  ON notifications FOR ALL
  USING (user_id = auth.uid() OR public.is_admin());

CREATE POLICY "Only admins or server can access webhook events"
  ON payment_webhook_events FOR ALL
  USING (public.is_admin());

