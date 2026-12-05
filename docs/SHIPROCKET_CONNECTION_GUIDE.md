# FORMORA 3D — Shiprocket Courier & Delivery Setup Guide

This guide details how to configure Shiprocket shipping automation, serviceability checks, parcel rate estimation, shipping labels, and manual studio dispatch fallbacks for FORMORA 3D.

---

## 1. Obtaining Shiprocket API Credentials

1. Register or log in to your account at [Shiprocket](https://app.shiprocket.in).
2. Navigate to **Settings** -> **API** -> **API Users**.
3. Click **"Create an API User"**.
4. Enter an email address and password dedicated to API access.
5. Shiprocket issues an authentication token upon login. To generate the persistent bearer token via cURL:

```bash
curl -X POST "https://apiv2.shiprocket.in/v2/console/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"email": "your-shiprocket-email@example.com", "password": "your-password"}'
```

The response returns a JSON token:
```json
{
  "token": "eyJ0eXAiOiJKV1QiLCJhbGciOi..."
}
```

---

## 2. Environment Variable Configuration

Add the token to `.env.local` or Vercel:

```env
# Shiprocket Logistics Token
SHIPROCKET_API_TOKEN="eyJ0eXAiOiJKV1QiLCJhbGciOi..."
```

---

## 3. Pincode Serviceability & Real-Time Rate Estimation

FORMORA 3D validates all delivery addresses against the official 6-digit Indian Postal Code index:

1. **Validation**: Must match regex `/^[1-9][0-9]{5}$/` (e.g. `560001`, `110001`, `400001`).
2. **Local Delivery Zone**: Bengaluru addresses (`560xxx`) qualify for same-day/next-day local courier or complimentary studio pickup.
3. **Weight Tiers**:
   - **Small Models (<250g)**: ₹60 intra-state, ₹90 national.
   - **Standard Spools & Medium Assemblies (250g–1kg)**: ₹120.
   - **Large Multi-part Builds (1kg–2kg)**: ₹180.
   - **Orders exceeding ₹1,999**: Complimentary Free Shipping applied automatically.

---

## 4. Shipping Label Printing

FORMORA 3D includes a high-density, thermal-printer-compatible (4x6 inch standard format) shipping label generator accessible in `/admin/delivery`.

The label includes:
- Prominent **TAX INVOICE / PRECISION 3D PRINT** header
- Sender Studio Address & Contact Phone
- Recipient Name, Full Address, Contact Number, and 6-digit Pincode
- Barcode & AWB Tracking Number
- Package Gross Weight (grams)
- Routing Carrier & Mode (Air / Surface)
- Bold **"FRAGILE — HANDLE WITH CARE (PRECISION 3D PRINT)"** warning

To print or preview a label:
1. Navigate to `/admin/delivery`.
2. Locate the packaged order.
3. Click **"Print Thermal Label"** or call `POST /api/admin/delivery/carrier` with `{ "action": "generate_label", "orderId": "..." }`.

---

## 5. Fallback Mode: Studio Manual Dispatch

If Shiprocket is not configured or an alternative courier partner is preferred (e.g. BlueDart Express, Delhivery Direct, DTDC, India Post Speed Post):

1. Studio staff packages the finished 3D print in protective bubble wrap and desiccant.
2. The parcel is booked over-the-counter or through a studio business account.
3. The courier issues a physical receipt with an actual AWB tracking number.
4. In `/admin/delivery`:
   - Click **"Mark as Dispatched"**.
   - Select the Carrier Partner (e.g., `BlueDart`, `Delhivery`, `DTDC`, `Speed Post`).
   - Enter the exact AWB number (e.g., `BLU9821381290`).
   - Click **"Confirm Dispatch"**.
5. The system records the shipment, updates the order status to `shipped`, constructs the public tracking URL, and automatically dispatches a notification email with the tracking link to the customer.

> [!IMPORTANT]
> FORMORA 3D never fabricates fake AWB tracking numbers. If a carrier integration is unconfigured, the system prompts for the studio's actual consignment number.

---

## 6. Local Studio Pickup Workflow

For local customers who prefer to collect their prints directly from the studio:

1. Customer selects **"Local Studio Pickup"** during checkout.
2. Delivery fee is set to ₹0.
3. When quality inspection completes, the order status changes to `ready_for_pickup`.
4. The system sends a pickup email containing the studio physical address, operating hours, and a unique 6-digit **Verification PIN** (e.g. `PIN: 849201`).
5. When the customer arrives, studio staff enters the customer's PIN in `/admin/delivery` -> **"Verify & Release"**.
6. The order status immediately updates to `delivered` upon successful PIN match.

