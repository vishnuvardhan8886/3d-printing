# FORMORA 3D — DATABASE & STORAGE BACKUP, RECOVERY & DISASTER RECOVERY POLICY

## 1. Executive Overview

This operational policy outlines the data retention, automated backup, and disaster recovery procedures for the FORMORA 3D digital manufacturing and e-commerce platform.

---

## 2. PostgreSQL Database Backup Procedures

### A. Point-In-Time Recovery (PITR) & Continuous WAL Archiving
- **Provider**: Supabase PostgreSQL (Managed High-Availability Engine)
- **Granularity**: Continuous Write-Ahead Log (WAL) archiving allows restoring the database state to any specific minute within the retention window.
- **Retention Period**:
  - Development / Staging: 7 Days
  - Production: 30 Days

### B. Daily Logical Snapshot (`pg_dump`)
In addition to automated PITR, an automated encrypted logical dump is scheduled daily at 02:00 UTC (07:30 IST):
```bash
# Encrypted pg_dump execution command
pg_dump -h db.YOUR_PROJECT.supabase.co -U postgres -d postgres -F c -b -v -f "formora_backup_$(date +%Y%m%d_%H%M%S).dump"
```
- Dumps are stored in an offsite immutable S3/GCS bucket with Object Lock (WORM - Write Once, Read Many).
- Backups older than 90 days are archived to Cold Glacier storage.

---

## 3. Storage Bucket Backup & Retention

FORMORA 3D maintains three distinct storage buckets:

| Bucket ID | Access Control | File Types | Max File Size | Backup & Replication |
| :--- | :--- | :--- | :--- | :--- |
| `public-product-images` | Public (CDN Cached) | WEBP, PNG, JPEG | 10 MB | Multi-region replica |
| `private-customer-files` | Private (Strict RLS) | STL, OBJ, 3MF, STEP | 100 MB | Encrypted versioned replica |
| `private-order-documents` | Private (Strict RLS) | PDF, XLSX, CSV | 25 MB | Immutable audit archive |

### Customer CAD File Retention Policy
1. **Unaccepted Quotations**: Custom CAD models uploaded without quotation acceptance are retained for 30 days, after which they are purged.
2. **Completed Orders**: Manufactured CAD models are archived in cold storage for 180 days to support customer re-orders, after which customer deletion can be requested.
3. **Signed URLs**: All private model download links expire after 300 seconds (5 minutes).

---

## 4. Disaster Recovery & Restoration Playbook

### Scenario 1: Accidental Schema Deletion or Table Corruption
1. Freeze write access by activating maintenance mode in Vercel / edge proxy.
2. Identify the target timestamp prior to corruption in the Supabase Dashboard > Database > Backups.
3. Execute Point-In-Time Recovery (PITR) to a new branch database.
4. Verify record integrity with the test suite:
   ```bash
   node scratch/test_product_lifecycle.mjs
   node scratch/test_phase3_orders_and_payments.mjs
   ```
5. Switch connection string in production environment variables.

### Scenario 2: Complete Primary Region Outage
1. Point DNS / Cloudflare proxy to secondary failover cluster.
2. Restore latest logical snapshot (`pg_dump`) to standby instance:
   ```bash
   pg_restore -h standby.supabase.co -U postgres -d postgres -v "formora_backup_latest.dump"
   ```
3. Update `NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`.

---

## 5. Verification Schedule
- **Automated Verification**: Daily checksum generation against database dumps.
- **Manual Drill**: Quarterly staging restoration drill simulating full data restore from offsite snapshot.

