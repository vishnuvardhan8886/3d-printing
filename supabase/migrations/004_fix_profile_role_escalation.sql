-- =============================================================================
-- VIFORGE 3D DATABASE MIGRATION: 004_fix_profile_role_escalation.sql
-- Prevents self-service role escalation on signup and profile updates
-- =============================================================================

-- 1. Always force role = 'customer' on signup (ignore client raw_user_meta_data.role)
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
    'customer'
  )
  ON CONFLICT (id) DO UPDATE
  SET email = EXCLUDED.email,
      full_name = COALESCE(EXCLUDED.full_name, profiles.full_name);
  RETURN NEW;
END;
$$;

-- 2. Lock down profiles UPDATE policy with WITH CHECK so non-admins cannot change role
DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  USING (auth.uid() = id OR public.is_admin())
  WITH CHECK (
    public.is_admin()
    OR (
      auth.uid() = id
      AND role = (SELECT p.role FROM profiles p WHERE p.id = auth.uid())
    )
  );

-- 3. Column-level privilege lockdown on profiles.role
REVOKE UPDATE (role) ON profiles FROM authenticated;
GRANT UPDATE (role) ON profiles TO service_role;
