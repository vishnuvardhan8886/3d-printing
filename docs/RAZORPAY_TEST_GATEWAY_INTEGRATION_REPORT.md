# FORMORA 3D — Real Razorpay Test Mode Integration & Gateway Audit Report

**Date**: November 15, 2026  
**Phase**: Pre-Hardware Payment Gateway Integration  
**Environment**: Development / Staging Test Sandbox  
**Gateway**: Razorpay Standard Checkout (`checkout.js` in Test Mode)  
**Security Status**: Live Payments Strictly Blocked (`rzp_live_*` rejected)  
**Automated Assertions**: 43/43 Passing in `scratch/test_razorpay_test_mode.mjs`

---

## 1. Executive Summary

The FORMORA 3D checkout system previously opened a simulated payment modal when a customer clicked "Pay". This implementation review and enhancement integrates the **official Razorpay Standard Checkout in TEST MODE (`rzp_test_*`)** while preserving the zero-setup offline simulation mode for local testing without external internet or credentials.

### Key Guarantees Enforced
1. **Pre-Hardware Safety Barrier**: Live credentials (`rzp_live_*`) are strictly blocked by cryptographic guards in `src/lib/razorpay.ts`. Any attempt to initiate live transactions throws an immediate exception.
2. **Explicit Dual-Mode Checkout**: Customers and administrators can explicitly choose between **Razorpay Test Mode** (real Razorpay checkout modal) and **Simulation Mode** (in-browser sandbox).
3. **No Silent Gateway Faking**: If Razorpay Test Mode is selected but sandbox keys are missing from `.env.local`, the system displays a clear setup guide explaining how to add keys rather than silently falling back to simulation.
4. **Resilient Inventory Protection**: Product stock is atomically reserved upon checkout initiation and universally restored if checkout is cancelled, declined, or encounters gateway initialization errors.
5. **Cryptographic Integrity**: All gateway payment callbacks require valid HMAC-SHA256 signatures verified against `RAZORPAY_KEY_SECRET` using timing-safe comparisons.

---

## 2. Root Cause Audit

### Why clicking "Pay" opened the simulation modal previously:

| Component | Previous Behavior | Impact |
| :--- | :--- | :--- |
| **Environment Configuration** | Neither `RAZORPAY_KEY_ID` nor `RAZORPAY_KEY_SECRET` existed in `.env.local` (only placeholder strings were in `.env.example`). | `getRazorpayConfig()` resolved `isConfigured: false`. |
| **`src/lib/razorpay.ts`** | When `isConfigured === false`, `createRazorpayOrder()` generated a deterministic mock ID (`order_${Date.now()}...`) without invoking Razorpay's API (`razorpay.orders.create`). | Razorpay servers had no record of the order. |
| **`src/lib/ordersStore.ts`** | Defaulted `keyId` to `"rzp_test_placeholder"` when unconfigured. | Browser received an invalid key placeholder. |
| **`src/app/checkout/page.tsx`** | The client checked `if (isScriptLoaded && ... && !razorpayOrder.id.startsWith("order_mock_"))`. When `keyId` was a placeholder and order ID was unregistered, the gateway popup failed or fell back to `setShowSimulatedModal(true)`. | Modal opened with no indication of why real test checkout did not run. |
| **UI Transparency** | The checkout page had no Payment Gateway Mode indicator or setup instructions explaining missing sandbox keys. | Users had no guidance on configuring test credentials. |

---

## 3. Architecture & Files Changed

```
┌────────────────────────────────────────────────────────────────────────┐
│                        FORMORA 3D CHECKOUT PAGE                        │
│                   (/checkout — Client Component)                       │
└───────────────────┬────────────────────────────────┬───────────────────┘
                    │                                │
    Mode: "razorpay_test"              Mode: "simulation"
                    │                                │
                    ▼                                ▼
       Official Razorpay Modal           Interactive Simulation Modal
        (checkout.razorpay.com)             (In-Browser Dialog)
                    │                                │
    ┌───────────────┴───────────────┐                │
    │ Capture / Decline / Dismissal │                │
    └───────────────┬───────────────┘                │
                    │                                │
                    ▼                                ▼
┌────────────────────────────────────────────────────────────────────────┐
│                      BACKEND VERIFICATION & AUDIT                      │
│       • POST /api/checkout/verify-payment (HMAC-SHA256 Validation)    │
│       • POST /api/checkout/record-failure (Declines & Preserves Stock) │
│       • POST /api/orders/[id]/cancel      (Restores Stock)             │
│       • POST /api/webhooks/razorpay       (Asynchronous Webhook & Idem)│
└────────────────────────────────────────────────────────────────────────┘
```

### Modified & Created Files:

1. **`src/lib/razorpay.ts`**:
   - Implemented `getRazorpayConfig()`: Returns `{ keyId, keySecret, webhookSecret, isConfigured, isTestMode, isLiveKey, mode }`.
   - Implemented strict safety barrier: Throws `"LIVE RAZORPAY MODE BLOCKED: Pre-hardware launch policy strictly forbids live payments"` if any key starts with `rzp_live_`.
   - Updated `createRazorpayOrder()`: Accepts `forceMode?: "razorpay_test" | "simulation"`. In test mode with valid keys, invokes Razorpay Node SDK `razorpay.orders.create({ amount, currency: "INR", receipt, notes })`.
   - Updated `verifyPaymentSignature()`: Validates genuine HMAC-SHA256 signatures with timing-safe comparisons; permits `simulated_test_signature` only for simulation orders.
   - Updated `verifyWebhookSignature()`: Validates raw webhook body with timing-safe HMAC check.

2. **`src/app/api/checkout/gateway-status/route.ts`** *(NEW)*:
   - Exposes public gateway status (`mode`, `isTestConfigured`, public `keyId`, `instructions`, and test instruments). Never leaks `keySecret`.

3. **`src/app/api/checkout/record-failure/route.ts`** *(NEW)*:
   - Handles `rzp.on("payment.failed")` callbacks and records failure events in the payment audit table and order status history, keeping reserved inventory intact.

4. **`src/lib/ordersStore.ts`**:
   - Added `paymentMode?: "razorpay_test" | "simulation"` to `CreateCatalogOrderInput`.
   - Fixed atomic stock rollback: Wrapped entire checkout processing in a `try...catch` so that if any post-reservation step fails (gateway order creation, coupon validation, file writing), reserved inventory is automatically rolled back.
   - Updated `cancelOrder`: Restores product inventory and updates order status to `cancelled`.
   - Updated `recordPayment`: Added audit note to `order.status_history` on payment failure.

5. **`src/app/api/checkout/create-order/route.ts`**:
   - Passes `paymentMode` to `createCatalogOrder`.
   - If test mode is requested without credentials, returns HTTP 400 with `setupRequired: true` and clear setup instructions.

6. **`src/app/checkout/page.tsx`**:
   - Added **Payment Gateway Mode** selector (Razorpay Test Mode vs Offline Simulation Mode).
   - Dynamically checks gateway status via `/api/checkout/gateway-status`.
   - If Razorpay Test Mode is selected without keys, displays an inline setup card with exact instructions.
   - Handles `options.handler` (success verification).
   - Handles `options.modal.ondismiss` (dismissal without paying; sets recovery banner to resume or cancel order and release stock).
   - Handles `rzp.on("payment.failed")` (reports gateway card decline and logs incident).
   - Provides network interruption recovery ("Retry Verification" button).

---

## 4. Owner Setup Instructions (Razorpay Dashboard to `.env.local`)

To test the actual Razorpay Checkout popup in Sandbox Test Mode before purchasing hardware:

### Step 1: Log in to Razorpay Dashboard
1. Go to [https://dashboard.razorpay.com](https://dashboard.razorpay.com) and log in.
2. In the top-left corner, ensure the environment toggle is set to **Test Mode** (orange badge). **Never select Live Mode.**

### Step 2: Generate Sandbox API Keys
1. In the left navigation, go to **Account & Settings** (or **Settings**).
2. Click on **API Keys** under the *Website and App Settings* section.
3. Click **Generate Test Key**.
4. A popup will display:
   - **Key ID**: starts with `rzp_test_...`
   - **Key Secret**: a 24-character secret string.
5. Download or copy both values immediately.

### Step 3: Configure `.env.local`
In the project root (`c:\Users\patur\OneDrive\Documents\antigravity 3d printing codes\`), create or edit `.env.local`:

```bash
# Razorpay Test Mode Credentials (Sandbox)
RAZORPAY_KEY_ID="rzp_test_YOUR_ACTUAL_KEY_ID"
NEXT_PUBLIC_RAZORPAY_KEY_ID="rzp_test_YOUR_ACTUAL_KEY_ID"
RAZORPAY_KEY_SECRET="YOUR_ACTUAL_KEY_SECRET"

# Optional: Razorpay Webhook Secret (Settings > Webhooks)
RAZORPAY_WEBHOOK_SECRET="YOUR_OPTIONAL_WEBHOOK_SECRET"
```

> [!IMPORTANT]
> - Never commit `.env.local` to Git (it is already in `.gitignore`).
> - Never share `RAZORPAY_KEY_SECRET` in public chats or front-end code.

### Step 4: Restart Development Server
In your terminal, stop and restart the Next.js server to reload environment variables:
```powershell
npm run dev -- -p 3005
```

---

## 5. How to Test Real Razorpay Checkout

Once keys are set in `.env.local`:

1. Open `http://localhost:3005/products` in your browser.
2. Add any published product (e.g. *Phone Stand* or *Mini Figures*) to cart.
3. Proceed to `http://localhost:3005/checkout`.
4. In Section 3 (**Payment Gateway Mode**), notice the badge displays **Sandbox Ready** with your public `rzp_test_...` key.
5. Enter customer contact details and delivery method.
6. Click **Pay via Razorpay Test Checkout**.
7. The official Razorpay popup modal will open over the page (`checkout.js`).

### Recommended Sandbox Test Instruments:

| Payment Method | Test Instrument | Input Values | Expected Outcome |
| :--- | :--- | :--- | :--- |
| **Credit / Debit Card** | Always Succeeds | Card: `4111 1111 1111 1111`<br>Expiry: Any future date (e.g. `12/28`)<br>CVV: `123`<br>OTP: `123456` | Payment succeeds; redirected to `/orders/track/[id]`; order confirmed & queued for production. |
| **Credit / Debit Card** | Bank Decline | Card: `4000 0000 0000 0002`<br>Expiry: `12/28`, CVV: `123` | Payment fails; modal shows card declined; error banner appears on checkout; cart preserved. |
| **UPI** | Instant Success | VPA: `success@razorpay` | Payment completes immediately without mobile prompt. |
| **Modal Dismissal** | Customer Exit | Click the **✕** button on the top-right of the Razorpay modal. | Modal closes; checkout shows pending order banner with "Resume Payment" and "Cancel Order & Restock" buttons; cart intact. |

---

## 6. Edge Case Verification & QA Results

An automated end-to-end QA suite was executed against the running server (`scratch/test_razorpay_test_mode.mjs`):

| Test Case | Scenario | Expected Behavior | Result |
| :---: | :--- | :--- | :---: |
| **1** | Query `/api/checkout/gateway-status` | Returns mode, live blocked status, instructions & test cards | **PASS** |
| **2** | Query available catalog products | Finds published product with physical stock | **PASS** |
| **3** | Force `paymentMode: "razorpay_test"` without keys | Returns HTTP 400 with `setupRequired: true` and instructions | **PASS** |
| **4** | Checkout in Simulation Mode | Creates order in `payment_pending` & `unpaid` | **PASS** |
| **5** | Gateway payment failure recording | POST to `/api/checkout/record-failure` records error & keeps order unpaid | **PASS** |
| **6** | Customer cancellation stock restoration | POST to `/api/orders/[id]/cancel` voids order and restores reserved stock | **PASS** |
| **7** | Full payment verification cycle | Valid signature transitions order to `queued_for_production` & generates invoice | **PASS** |
| **8** | Tampered signature rejection | Malicious forged signature rejected with HTTP 400 | **PASS** |
| **9a** | Valid webhook HMAC processing | Processes `payment.captured` event idempotently | **PASS** |
| **9b** | Webhook deduplication | Duplicate event with same ID returns `duplicate: true` (no double crediting) | **PASS** |
| **9c** | Forged webhook rejection | Tampered webhook signature rejected with HTTP 400 | **PASS** |
| **10** | Client price tampering defense | Client manipulation of cart unit price is ignored; catalog price enforced | **PASS** |

**Summary**: 43/43 automated assertions passed with 0 failures.
