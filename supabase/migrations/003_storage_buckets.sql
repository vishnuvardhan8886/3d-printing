-- =============================================================================
-- FORMORA 3D DATABASE MIGRATION: 003_storage_buckets.sql
-- Supabase Storage Buckets & Storage Security Policies
-- =============================================================================

-- Create storage buckets if they do not already exist
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES 
  (
    'public-product-images',
    'public-product-images',
    true,
    10485760, -- 10MB limit per image
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml']
  ),
  (
    'private-customer-files',
    'private-customer-files',
    false,
    104857600, -- 100MB limit for 3D models (STL, OBJ, 3MF, etc.)
    ARRAY[
      'model/stl',
      'application/sla',
      'application/vnd.ms-pki.stl',
      'text/plain',
      'application/octet-stream',
      'application/x-tgif',
      'image/jpeg',
      'image/png',
      'image/webp',
      'application/pdf'
    ]
  )
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- -----------------------------------------------------------------------------
-- STORAGE POLICIES: public-product-images
-- -----------------------------------------------------------------------------
-- Public can read any file in public-product-images
CREATE POLICY "Public can view product images"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'public-product-images');

-- Admins can upload, update, and delete product images
CREATE POLICY "Admins can upload product images"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'public-product-images' 
    AND (public.is_admin() OR auth.role() = 'service_role')
  );

CREATE POLICY "Admins can update product images"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id = 'public-product-images' 
    AND (public.is_admin() OR auth.role() = 'service_role')
  );

CREATE POLICY "Admins can delete product images"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'public-product-images' 
    AND (public.is_admin() OR auth.role() = 'service_role')
  );

-- -----------------------------------------------------------------------------
-- STORAGE POLICIES: private-customer-files
-- -----------------------------------------------------------------------------
-- Authenticated users or public customers with request tokens can upload files
CREATE POLICY "Customers can upload request files"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'private-customer-files');

-- Only admins or the owner can download/view private customer files
CREATE POLICY "Admins and file owners can view private customer files"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'private-customer-files'
    AND (
      public.is_admin() 
      OR auth.role() = 'service_role'
      OR (auth.uid() IS NOT NULL AND (storage.foldername(name))[1] = auth.uid()::text)
    )
  );

CREATE POLICY "Admins can delete private customer files"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'private-customer-files'
    AND (public.is_admin() OR auth.role() = 'service_role')
  );

