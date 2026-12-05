# FORMORA 3D — Razorpay Test Mode Setup & Verification Guide

This guide details how to configure and verify Razorpay Test Mode for FORMORA 3D. Razorpay Test Mode allows testing the complete customer checkout, 50% advance payments, balance collections, webhooks, and refunds using simulated funds without charging real credit cards or bank accounts.

---

## 1. Accessing Razorpay Dashboard & Test Mode

1. Log in to the [Razorpay Dashboard](https://dashboard.razorpay.com).
2. At the top of the dashboard, locate the mode toggle switch.
3. Switch from **Live Mode** to **Test Mode**. The dashboard theme will change to show a prominent "TEST MODE" badge.
4. Navigate to **Settings** (gear icon) -> **API Keys**.
5. Click **"Generate Key"** (or "Regenerate Key" if you previously had one).
6. Copy both the **Key Id** (which begins with `rzp_test_`) and the **Key Secret**.

---

## 2. Environment Variables Configuration

Add the following keys to your `.env.local` or Vercel Staging Environment:

```env
# Razorpay Test Mode Credentials
NEXT_PUBLIC_RAZORPAY_KEY_ID="rzp_test_YOUR_KEY_ID_HERE"
RAZORPAY_KEY_ID="rzp_test_YOUR_KEY_ID_HERE"
RAZORPAY_KEY_SECRET="YOUR_RAZORPAY_KEY_SECRET_HERE"

# Razorpay Webhook Secret (defined by you in Razorpay Webhooks settings)
RAZORPAY_WEBHOOK_SECRET="formora3d_staging_webhook_secret_key"
```

> [!NOTE]
> `NEXT_PUBLIC_RAZORPAY_KEY_ID` is exposed to the customer's browser to mount the Razorpay Checkout modal. `RAZORPAY_KEY_SECRET` and `RAZORPAY_WEBHOOK_SECRET` are strictly kept server-side to generate order tokens and cryptographically verify payment signatures.

---

## 3. Configuring Staging Webhooks

Razorpay webhooks ensure asynchronous order fulfillment even if a customer closes their browser before returning to the confirmation page.

1. In Razorpay Test Dashboard, go to **Settings** -> **Webhooks**.
2. Click **"Add New Webhook"**.
3. **Webhook URL**: `https://staging.formora3d.com/api/payments/webhook` (or your staging ngrok / preview URL).
4. **Secret**: Enter the exact value configured in `RAZORPAY_WEBHOOK_SECRET`.
5. **Alert Email**: Enter your developer or studio email for failure notifications.
6. **Active Events**: Check the following events:
   - `order.paid`
   - `payment.captured`
   - `payment.failed`
   - `refund.processed`
7. Click **"Save"**.

---

## 4. Test Payment Instruments (Indian Rupees)

When testing checkout in Razorpay Test Mode, use the following test credentials:

| Payment Method | Test Input | OTP / PIN | Outcome |
|---|---|---|---|
| **Domestic Card (Success)** | `4111 1111 1111 1111` (Any future MM/YY, CVV `123`) | `123456` or click "Success" | Payment Captured |
| **Domestic Card (Failure)** | `4000 0000 0000 0002` | Click "Failure" | Payment Failed / Retry |
| **UPI (Auto-Approve)** | `success@razorpay` | Instant simulation | Payment Captured |
| **UPI (Reject / Expire)** | `failure@razorpay` | Instant simulation | Payment Rejected |
| **Netbanking** | Select any bank (e.g. HDFC, SBI, ICICI) | Click "Success" | Payment Captured |

---

## 5. Paise Mathematical Precision & Integrity

All Indian payment gateways require amounts in integer paise (₹1.00 = 100 paise).
FORMORA 3D guarantees decimal rounding prevention:

```ts
// Safe integer paise calculation used throughout FORMORA 3D:
const amountInPaise = Math.round(Number(amountInRupees) * 100);
if (!Number.isInteger(amountInPaise) || amountInPaise <= 0) {
  throw new Error("Invalid payment amount");
}
```

This prevents floating point rounding discrepancies (e.g., `499.99 * 100 = 49999.00000000001`).

---

## 6. Two-Stage Payment Lifecycle for Custom Prints

FORMORA 3D implements custom 3D printing payment terms:

1. **Stage 1 — Advance Payment (50%)**:
   - Customer submits CAD file -> Admin approves quotation.
   - Customer accepts quotation and pays a 50% non-refundable advance to cover dedicated filament allocation and machine reservation.
   - Status transitions to `in_production`.
2. **Stage 2 — Balance Payment (50%)**:
   - Studio completes printing, cleans support structures, and passes Quality Inspection.
   - System notifies customer that the print is finished.
   - Customer logs in to `/account/orders` and completes the remaining 50% balance.
   - Upon balance capture, the order moves to `ready_for_dispatch` and shipping label/pickup PIN is generated.

---

## 7. Cryptographic Verification & Security

FORMORA 3D verifies every payment on the server using HMAC-SHA256 before updating order states:

```ts
const text = `${razorpayOrderId}|${razorpayPaymentId}`;
const expectedSignature = crypto
  .createHmac("sha256", secret)
  .update(text)
  .digest("hex");

// Timing-safe comparison to prevent timing attacks
const isValid = crypto.timingSafeEqual(
  Buffer.from(expectedSignature, "utf-8"),
  Buffer.from(razorpaySignature, "utf-8")
);
```

Untrusted callbacks with invalid or forged signatures are immediately rejected with HTTP 400.

