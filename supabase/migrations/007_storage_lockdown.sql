-- =============================================================================
-- VIFORGE 3D DATABASE MIGRATION: 007_storage_lockdown.sql
-- Restricts private-customer-files bucket INSERTs to service_role only
-- =============================================================================

DROP POLICY IF EXISTS "Customers can upload request files" ON storage.objects;
DROP POLICY IF EXISTS "Allow uploads to private-customer-files" ON storage.objects;
DROP POLICY IF EXISTS "private_customer_files_insert" ON storage.objects;

CREATE POLICY "private_customer_files_service_role_insert"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'private-customer-files'
    AND auth.role() = 'service_role'
  );
