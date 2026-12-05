# FORMORA 3D — Staging Deployment & Environment Guide

This guide details how to deploy FORMORA 3D to a staging environment (such as Vercel, Railway, or AWS) for pre-launch customer testing, verification of external services, and automated build audits.

---

## 1. Hosting Architecture & Prerequisites

FORMORA 3D is built on **Next.js 14+ (App Router)** and requires:
- **Node.js**: Version 18.17+ or 20.x LTS
- **Build Command**: `npm run build`
- **Start Command**: `npm run start` (or native serverless routing on Vercel)
- **Framework Preset**: Next.js

---

## 2. Deploying to Vercel (Recommended)

1. Log in to [Vercel](https://vercel.com).
2. Click **"Add New..."** -> **"Project"**.
3. Import your Git repository (`formora3d`).
4. Select the **Staging** branch (or configure environment targets for `Preview` and `Production`).
5. In **Build and Output Settings**, keep defaults:
   - Framework: **Next.js**
   - Root Directory: `./`
   - Build Command: `npm run build`
   - Output Directory: `.next`

---

## 3. Staging Environment Variable Checklist

Configure the following environment variables in the Vercel Project Settings under **Environment Variables** (check the **Preview** and/or **Production** scopes as appropriate):

| Environment Variable | Description | Staging Value Format / Example |
|---|---|---|
| `NEXT_PUBLIC_APP_URL` | Canonical public URL of the deployment | `https://staging.formora3d.com` |
| `NEXT_PUBLIC_SUPABASE_URL` | Staging Supabase Project URL | `https://[staging-ref].supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase Public Anonymous Key | `eyJhbGciOiJIUzI1NiIsIn...` |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase Admin Service Key | `eyJhbGciOiJIUzI1NiIsIn...` (Server-only) |
| `REQUIRE_SUPABASE` | Database enforcement policy | `"false"` (allows local fallback if staging DB is offline) |
| `NEXT_PUBLIC_RAZORPAY_KEY_ID` | Razorpay Public Key (Test Mode) | `rzp_test_...` |
| `RAZORPAY_KEY_ID` | Razorpay Key ID (Test Mode) | `rzp_test_...` |
| `RAZORPAY_KEY_SECRET` | Razorpay Secret (Test Mode) | `YOUR_TEST_SECRET` (Server-only) |
| `RAZORPAY_WEBHOOK_SECRET` | Webhook verification secret | `staging_whsec_...` |
| `RESEND_API_KEY` | Resend Email API Key | `re_...` |
| `EMAIL_FROM` | Sender address | `FORMORA 3D <orders@formora3d.com>` |
| `CRON_SECRET` | Secret token for cron authentication | `stg_cron_secret_key_...` |
| `SHIPROCKET_API_TOKEN` | Shiprocket Courier API Token | `eyJ...` (Optional, studio manual mode active if omitted) |

---

## 4. Custom Domain & SSL Configuration

1. In Vercel Project Settings, navigate to **Domains**.
2. Add your staging domain: `staging.formora3d.com`.
3. In your DNS manager (Cloudflare, GoDaddy, Namecheap), add the corresponding DNS record:
   - **Type**: `CNAME`
   - **Name**: `staging`
   - **Target**: `cname.vercel-dns.com`
4. Vercel automatically issues an SSL/TLS certificate via Let's Encrypt. HTTPS enforcement is active by default.

---

## 5. Security Headers & Cron Verification

FORMORA 3D includes enterprise-grade HTTP security headers defined in `vercel.json`:

```json
{
  "headers": [
    {
      "source": "/(.*)",
      "headers": [
        { "key": "X-Content-Type-Options", "value": "nosniff" },
        { "key": "X-Frame-Options", "value": "SAMEORIGIN" },
        { "key": "Referrer-Policy", "value": "strict-origin-when-cross-origin" },
        { "key": "Permissions-Policy", "value": "camera=(), microphone=(), geolocation=()" }
      ]
    }
  ]
}
```

The scheduled material price updater runs every day at 00:00 UTC (05:30 IST):
```json
{
  "crons": [
    {
      "path": "/api/cron/update-material-prices",
      "schedule": "0 0 * * *"
    }
  ]
}
```

---

## 6. Strict Database Isolation & Production Protection

To prevent accidental cross-contamination between staging test data and real customer records:

1. **Independent Projects**: Staging and Production MUST use distinct Supabase projects (`formora3d-staging` vs `formora3d-production`).
2. **Distinct API Keys**: Keys must never be shared or reused across environments.
3. **Guard Logic (`assertProductionDatabase`)**: In production (`NODE_ENV === "production"`), silent fallbacks to local files are strictly prohibited. In staging (`NODE_ENV !== "production"` and `REQUIRE_SUPABASE="false"`), developers can safely test edge cases and offline states without affecting database uptime.

