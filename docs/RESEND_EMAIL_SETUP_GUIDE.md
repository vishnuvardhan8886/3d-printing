# FORMORA 3D — Resend Email Integration & Setup Guide

This guide details how to configure Resend for automated transactional email delivery across FORMORA 3D's customer lifecycle, quotation notifications, payment receipts, and dispatch updates.

---

## 1. Creating a Resend Account & API Key

1. Sign up or log in at [Resend](https://resend.com).
2. From the dashboard, navigate to **API Keys** in the left sidebar.
3. Click **"Create API Key"**.
4. Name the key: `formora3d-staging` (or `formora3d-prod`).
5. Set permission to **"Sending access"** (or "Full access").
6. Select domain (or restrict if desired).
7. Click **"Add"** and copy the generated token starting with `re_`.

---

## 2. Domain Verification & DNS Records (Custom Domain)

To send emails from your branded address (`orders@formora3d.com`), you must verify ownership of your domain:

1. In the Resend dashboard, click **Domains** -> **"Add Domain"**.
2. Enter your domain: `formora3d.com` (or subdomain `mail.formora3d.com`).
3. Select your region: **Singapore** or **North Virginia** (choose closest to India).
4. Resend will display DNS records to add at your DNS provider (Cloudflare, GoDaddy, Namecheap, Vercel DNS):

| Type | Name / Host | Value / Target | Purpose |
|---|---|---|---|
| **TXT** | `bounces` | `v=spf1 include:amazonses.com ~all` | SPF (Sender Policy Framework) |
| **CNAME** | `resend._domainkey` | `resend._domainkey.formora3d.com...` | DKIM (Digital Signature) |
| **TXT** | `_dmarc` | `v=DMARC1; p=none;` | DMARC Policy |

5. Once added in DNS, click **"Verify DNS Records"** in Resend. Propagation usually completes within 5–15 minutes.

> [!TIP]
> **Free Sandbox Testing Without Custom Domain**:
> Before your DNS records are verified, Resend allows immediate free sandbox testing using the verified sender `onboarding@resend.dev` to deliver to your own registered account email address.

---

## 3. Environment Variable Configuration

Add the following environment variables to `.env.local` or Vercel:

```env
# Resend API Key
RESEND_API_KEY="re_YOUR_RESEND_API_KEY_HERE"

# Branded Sender Address
EMAIL_FROM="FORMORA 3D Studio <orders@formora3d.com>"
# Or for immediate sandbox testing before custom domain DNS verification:
# EMAIL_FROM="FORMORA 3D <onboarding@resend.dev>"
```

---

## 4. Verification of the 6 Core Customer Lifecycle Events

FORMORA 3D triggers transactional emails across key business moments:

### 1. Customer Welcome & Account Registration
- **Event**: `customer_registration`
- **Trigger**: New user signs up at `/account/login` or completes guest checkout.
- **Content**: Welcome greeting, link to customer portal, instructions for custom print submissions.

### 2. Custom Print Quotation Ready
- **Event**: `quotation_availability`
- **Trigger**: Studio engineer approves custom CAD request in `/admin/quotations`.
- **Content**: Quoted price in INR, filament breakdown, link to accept and pay 50% advance.

### 3. Order Confirmation
- **Event**: `order_confirmation`
- **Trigger**: Successful payment capture for ready-made catalog products or custom print advance.
- **Content**: Order ID (`FR-ORD-XXXXX`), itemized receipt, estimated print completion date.

### 4. Payment Receipt (Advance & Full)
- **Event**: `payment_confirmation` / `advance_payment_received`
- **Trigger**: Razorpay payment capture webhook or client callback.
- **Content**: Payment reference (`pay_XXXXX`), amount in ₹, remaining balance (if custom print).

### 5. Production & Dispatch Notification with Tracking
- **Event**: `production_update` -> `ready_for_dispatch` -> `dispatch` / `shipped`
- **Trigger**: Order transitions through production hub and courier dispatch.
- **Content**: Courier name (Shiprocket/BlueDart/Delhivery), AWB tracking number, direct tracking link, local pickup PIN (if pickup).

### 6. Password Reset Email
- **Event**: `password_reset`
- **Trigger**: User requests reset at `/account/forgot-password`.
- **Content**: Secure, time-limited token link to set a new password.

---

## 5. Delivery Status Lifecycle & Audit Log

FORMORA 3D tracks delivery states with strict truthfulness:

| Status | Definition |
|---|---|
| **`simulated`** | Resend API key is unconfigured; email is logged to `notifications_log.json` for development inspection. |
| **`queued`** | Email is waiting in the background job queue for transmission. |
| **`sent`** | Resend API returned HTTP 200/201 with a valid message ID (`provider_reference`). |
| **`delivered`** | Recipient mail server confirmed receipt via Resend webhook. |
| **`failed`** | Provider rejected the call (invalid key, unverified domain, or rate limit); error captured in `error_message`. |

Admins can inspect the delivery log anytime via `src/data/notifications_log.json` or in `/admin/marketing`.

