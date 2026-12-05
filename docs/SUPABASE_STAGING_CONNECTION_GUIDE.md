# FORMORA 3D — Supabase Staging Connection & Setup Guide

This guide provides instructions for connecting FORMORA 3D to an actual Supabase PostgreSQL staging instance. Following these steps enables cloud database persistence, Supabase Auth, secure storage buckets, and Row Level Security (RLS).

---

## 1. Prerequisites & Project Creation

1. Log in to [Supabase](https://supabase.com).
2. In the organization dashboard, click **"New Project"**.
3. Choose a dedicated staging name: `formora3d-staging`.
4. Set a strong database password (store this safely in a password manager).
5. Select a region close to your primary customers and studio: **Mumbai, India (`ap-south-1`)** is recommended for minimal latency.
6. Choose the pricing tier (**Free** or **Pro**).
7. Click **"Create new project"** and wait approximately 1–2 minutes for database provisioning.

---

## 2. Locating API Credentials

Once the project is active:
1. Navigate to **Project Settings** (gear icon in the left navigation sidebar).
2. Go to **API**:
   - **Project URL**: Found under *Project URL* (`https://[YOUR-PROJECT-REF].supabase.co`).
   - **Anon Key (Public)**: Found under *Project API keys* -> `anon public`.
   - **Service Role Key (Secret)**: Found under *Project API keys* -> `service_role secret`. Click "Reveal API key".
   > [!WARNING]
   > The `service_role` key bypasses Row Level Security. Never expose it to the browser, commit it to Git, or prefix it with `NEXT_PUBLIC_`. It is strictly used in server-side API routes and admin jobs.

---

## 3. Environment Variable Configuration

Open your local `.env.local` (or staging hosting dashboard on Vercel) and configure the following variables:

```env
# Supabase Staging Credentials
NEXT_PUBLIC_SUPABASE_URL="https://[YOUR-PROJECT-REF].supabase.co"
NEXT_PUBLIC_SUPABASE_ANON_KEY="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
SUPABASE_SERVICE_ROLE_KEY="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."

# Optional: Force production database enforcement
# If set to true, requests fail fast with ProductionDatabaseUnavailableError if Supabase is unreachable
REQUIRE_SUPABASE="false"
```

---

## 4. Database Schema Migration Sequence (001–013)

FORMORA 3D uses 13 modular, idempotent SQL migration files located in `supabase/migrations/`. 

To apply these to your new Supabase staging project:
1. Open the Supabase Dashboard and click **SQL Editor** in the left sidebar.
2. Click **"New query"**.
3. Copy and execute the migrations in the exact numerical sequence below:

| # | Migration File | Description | Core Tables / Types |
|---|---|---|---|
| **001** | `001_initial_schema.sql` | Base schema, categories, products | `categories`, `products` |
| **002** | `002_security_rls.sql` | Row Level Security policies | RLS enablement & policies |
| **003** | `003_storage_buckets.sql` | Supabase storage bucket initialization | Storage buckets & storage RLS |
| **004** | `004_seed_data.sql` | Starter catalogue products | Default categories & starter models |
| **005** | `005_materials_pricing.sql` | Spools, densities, cost tracking | `materials`, `material_purchases` |
| **006** | `006_product_template_fields.sql` | Product template specs & infill defaults | Column additions to `products` |
| **007** | `007_materials_multi_and_snapshots.sql` | Spool batch tracking & cost snapshots | Snapshot structures |
| **008** | `008_custom_requests_workflow.sql` | Custom print request intake & quotes | `custom_requests`, `quotations` |
| **009** | `009_market_price_tracking.sql` | Daily supplier price tracking | `material_market_prices` |
| **010** | `010_phase3_orders_payments_razorpay.sql` | Customer accounts, orders, Razorpay | `customer_profiles`, `orders`, `payment_transactions` |
| **011** | `011_phase4_production_inventory_delivery.sql` | Production hub, fleet, QC, shipping | `printers`, `job_cards`, `material_inventory`, `quality_inspections`, `shipments` |
| **012** | `012_phase5_bi_sales_customer_experience.sql` | Analytics, reviews, coupons, support | `coupons`, `coupon_redemptions`, `product_reviews`, `support_tickets`, `wishlist_items` |
| **013** | `013_phase6_production_readiness_security.sql` | Audit logging, rate limits, webhooks | `operational_audit_logs`, `webhook_events`, `system_health_checks` |

---

## 5. Storage Buckets Verification

Migration `003_storage_buckets.sql` provisions three dedicated storage buckets:

1. **`public-product-images`** (Public):
   - Stores product photographs, category thumbnails, and brand assets.
   - Publicly readable by web visitors.
2. **`private-customer-files`** (Private):
   - Stores customer CAD files (`.stl`, `.obj`, `.3mf`, `.step`) and reference photos.
   - Access restricted: customer can only read/download their own uploaded files. Admins have access via service role.
3. **`private-order-documents`** (Private):
   - Stores generated Tax Invoices, G-code slicing files, and shipping labels.

In Supabase Dashboard, go to **Storage** to confirm all three buckets appear in the bucket list.

---

## 6. Creating the First Admin & Customer Users

### A. Via Supabase Auth Dashboard
1. Go to **Authentication** -> **Users**.
2. Click **"Add user"** -> **"Create user"**.
3. Create an admin user:
   - Email: `admin@formora3d.com`
   - Password: Choose a strong temporary password.
   - Check **"Auto Confirm User?"** to skip email confirmation in staging.
4. Go to **Table Editor** -> `customer_profiles` (or your user role table) and ensure the user's role is set to `admin`.

### B. Customer Signup Test
1. Visit `http://localhost:3005/account/login` or staging URL.
2. Click **"Create account"** and register as a test customer (`testcustomer@formora3d.com`).
3. Confirm that the customer profile is written into the `customer_profiles` table.

---

## 7. Automated Staging CRUD Verification Test

To verify that your staging credentials connect and have read/write/update/delete permissions without corrupting production data:

Run the non-destructive verification script:
```bash
node scratch/test_supabase_staging_crud.mjs
```

This script:
1. Validates connection latency to Supabase PostgreSQL.
2. Performs a temporary test write to `operational_audit_logs`.
3. Reads back the test record.
4. Updates the test record.
5. Deletes the test record cleanly.
6. Reports full database health.

