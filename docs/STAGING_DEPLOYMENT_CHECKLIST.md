# FORMORA 3D — STAGING DEPLOYMENT & VERIFICATION CHECKLIST

**Target Environment:** Staging / Production  
**Platform:** Next.js 14 App Router on Vercel  
**Database:** Supabase PostgreSQL & Storage  
**Payment Gateway:** Razorpay (Test Mode: `rzp_test_*`)  
**Notifications:** Resend Email & WhatsApp Direct  

---

## 1. Environment Variables Configuration

Ensure the following environment variables are securely populated in Vercel Dashboard under **Settings > Environment Variables** (Environment: Staging / Preview):

| Variable Name | Environment | Sample / Format | Required For |
| :--- | :--- | :--- | :--- |
| `NEXT_PUBLIC_SUPABASE_URL` | Staging/Prod | `https://[project-id].supabase.co` | Supabase Database & Auth API |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Staging/Prod | `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...` | Browser Client Authentication |
| `SUPABASE_SERVICE_ROLE_KEY` | Staging/Prod (Secret) | `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...` | Elevated Admin Queries & Storage RLS |
| `NEXT_PUBLIC_RAZORPAY_KEY_ID` | Staging | `rzp_test_[a-zA-Z0-9]+` | Razorpay Checkout SDK (Test Mode) |
| `RAZORPAY_KEY_SECRET` | Staging (Secret) | `[a-zA-Z0-9]+` | HMAC Payment Verification & Refunds |
| `RAZORPAY_WEBHOOK_SECRET` | Staging (Secret) | `[a-zA-Z0-9]+` | Webhook Deduplication & Signature Check |
| `RESEND_API_KEY` | Staging/Prod (Secret) | `re_[a-zA-Z0-9]+` | Automated Email Dispatch |
| `EMAIL_FROM` | Staging/Prod | `FORMORA 3D <orders@formora3d.com>` | Verified Sender Address |
| `CRON_SECRET` | Staging/Prod (Secret) | High-entropy 64-char string | Authenticates Daily 05:30 IST Cron |
| `NEXT_PUBLIC_SITE_URL` | Staging | `https://staging.formora3d.com` | Base URL Resolution (Zero Localhost) |
| `NEXT_PUBLIC_WHATSAPP_NUMBER`| Staging/Prod | `919876543210` | Studio WhatsApp Click-to-Chat |

> [!CAUTION]
> In Staging environments, **only use Razorpay Test Mode keys** (`rzp_test_...`). Never input live credentials (`rzp_live_...`) into staging or test environments.

---

## 2. Supabase Staging Database Setup

### Step A: Execute Database Migrations (001 to 013)
Apply the complete migration sequence via Supabase CLI or the SQL Editor:
```bash
# Using Supabase CLI:
supabase db push
# Or run sequentially in SQL Editor:
# 001_initial_schema.sql
# 002_security_rls.sql
# 003_storage_buckets.sql
# 004_seed_data.sql
# 005_materials_pricing.sql
# 006_product_template_fields.sql
# 007_materials_multi_and_snapshots.sql
# 008_custom_requests_workflow.sql
# 009_market_price_tracking.sql
# 010_phase3_orders_payments_razorpay.sql
# 011_phase4_production_inventory_delivery.sql
# 012_phase5_bi_sales_customer_experience.sql
# 013_phase6_production_readiness_security.sql
```

### Step B: Storage Buckets Verification
Confirm the following three buckets are initialized under **Storage > Buckets**:
1. `public-product-images`: Public bucket, 10MB file limit, MIME types: `image/jpeg`, `image/png`, `image/webp`.
2. `private-customer-files`: Private bucket, 100MB file limit, MIME types: `.stl`, `.obj`, `.3mf`, `.step`.
3. `private-order-documents`: Private bucket, 25MB file limit, MIME types: `.pdf`, `.xlsx`, `.csv`.

### Step C: Authentication Callback URLs
In Supabase Dashboard under **Authentication > URL Configuration**:
- **Site URL**: `https://staging.formora3d.com`
- **Redirect URLs**:
  - `https://staging.formora3d.com/**`
  - `https://staging.formora3d.com/account`
  - `http://localhost:3005/**` (for local development)

---

## 3. Razorpay Test Mode Configuration

1. In Razorpay Dashboard, toggle the top switch to **Test Mode**.
2. Navigate to **Settings > API Keys** and generate Test Key Pair.
3. Navigate to **Settings > Webhooks** and add endpoint:
   - **Webhook URL**: `https://staging.formora3d.com/api/webhooks/razorpay`
   - **Secret**: Set a secure secret and save in `RAZORPAY_WEBHOOK_SECRET`.
   - **Active Events**:
     - `order.paid`
     - `payment.captured`
     - `payment.failed`
     - `refund.processed`

---

## 4. Vercel Hosting & Domain Deployment

1. Connect the Git repository to Vercel.
2. Verify Framework Preset: **Next.js**.
3. Root Directory: `./`.
4. Build Command: `npm run build` (outputs 70 optimized routes).
5. Verify `vercel.json` deployment rules:
   - Daily cron schedule: `0 0 * * *` (00:00 UTC = 05:30 IST) to `/api/cron/update-material-prices`.
   - Security headers: `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`.
6. Verify `next.config.mjs`:
   - Strict Transport Security (HSTS) max-age: 63072000 seconds.
   - Remote patterns for images: `images.unsplash.com` and `*.supabase.co`.

---

## 5. Resend Email Domain Verification

1. In Resend Dashboard, add and verify your sending domain (e.g. `formora3d.com`).
2. Add DNS records (DKIM, SPF, MX) to your domain registrar.
3. Test dispatch by registering a test customer and checking the Resend delivery log.

---

## 6. Daily Material Price Cron Verification

Verify scheduled scraping and dynamic quotation engine:
```bash
# Test manual forced execution on staging:
curl -X GET "https://staging.formora3d.com/api/cron/update-material-prices?force=true" \
  -H "Authorization: Bearer YOUR_CRON_SECRET"
```
Expected response:
```json
{
  "success": true,
  "job": "daily_material_market_price_tracking",
  "status": "completed",
  "summary": {
    "total_checked": 16,
    "updated_count": 0,
    "unavailable_count": 0
  }
}
```

---

## 7. Staging End-to-End Business Journey Smoke Test

Run the automated 24-step simulation against your staging URL:
```bash
BASE_URL="https://staging.formora3d.com" node scratch/test_phase6_production_readiness.mjs
```
Confirm that:
1. Product checkout with coupon completes in test mode.
2. Advance payment (50%) records against the order.
3. Production job card assigns printer and updates stages.
4. Courier shipment generates printable HTML label.
5. Remaining 50% balance payment captures.
6. Tax invoice generates with 200 OK.
7. Verified customer review posts cleanly.

