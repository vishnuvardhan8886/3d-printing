# FORMORA 3D — First Customer Launch Checklist
## 18-Dimension Operational Readiness Audit

This checklist outlines the steps required to transition FORMORA 3D from staging verification to welcoming real paying customers. Each item clearly distinguishes between **[CODE IMPLEMENTED]** (already built and verified in the codebase) and **[ACTION REQUIRED BY BUSINESS OWNER]** (physical setup, legal registration, or live credentials that the owner must supply).

---

## Dimension 1: Legal & Business Identity
- [x] **[CODE IMPLEMENTED]**: Terms of Service (`/terms`), Privacy Policy (`/privacy`), Cancellation & Refund Policy (`/refund-policy`), and Shipping Policy pages deployed with complete statutory consumer protection disclosures.
- [ ] **[ACTION REQUIRED BY BUSINESS OWNER]**: Supply official legal business entity name (e.g., Sole Proprietorship, LLP, or Private Limited).
- [ ] **[ACTION REQUIRED BY BUSINESS OWNER]**: Provide official GSTIN (Goods and Services Tax Identification Number) in `/admin/settings` (or confirm exemption if turnover is under statutory threshold).
- [ ] **[ACTION REQUIRED BY BUSINESS OWNER]**: Provide registered studio physical address and official support phone number for invoice and contact displays.

---

## Dimension 2: Domain, DNS & SSL Security
- [x] **[CODE IMPLEMENTED]**: Responsive Next.js application, dynamic URL resolution (`getBaseUrl()`), and HTTP security headers (`nosniff`, `SAMEORIGIN`, `strict-origin-when-cross-origin`).
- [ ] **[ACTION REQUIRED BY BUSINESS OWNER]**: Register primary production domain (e.g. `formora3d.com` or `formora.in`).
- [ ] **[ACTION REQUIRED BY BUSINESS OWNER]**: Configure DNS A/CNAME records pointing to hosting provider (e.g., Vercel / Cloudflare).
- [ ] **[ACTION REQUIRED BY BUSINESS OWNER]**: Confirm automated SSL/TLS certificate activation (HTTPS lock).

---

## Dimension 3: Database & Cloud Persistence
- [x] **[CODE IMPLEMENTED]**: All 13 SQL migrations (`001` through `013`), schema tables, views, RLS policies, storage bucket initialization, and production database enforcement gate (`assertProductionDatabase`).
- [ ] **[ACTION REQUIRED BY BUSINESS OWNER]**: Create production Supabase project (separate from staging) in Mumbai region (`ap-south-1`).
- [ ] **[ACTION REQUIRED BY BUSINESS OWNER]**: Execute migrations 001–013 in the Supabase SQL Editor.
- [ ] **[ACTION REQUIRED BY BUSINESS OWNER]**: Configure production `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY`.
- [ ] **[ACTION REQUIRED BY BUSINESS OWNER]**: Verify 30-day WAL Point-in-Time Recovery (PITR) is active on Supabase Pro.

---

## Dimension 4: Customer Authentication & Account Security
- [x] **[CODE IMPLEMENTED]**: Customer registration, login, profile management, password change/reset, guest checkout linking, HTTP-only session cookies, and Row Level Security isolation.
- [ ] **[ACTION REQUIRED BY BUSINESS OWNER]**: Create primary studio admin account and verify secure multi-factor authentication (MFA) on Supabase dashboard.
- [ ] **[ACTION REQUIRED BY BUSINESS OWNER]**: Set custom sender brand name in Supabase Auth email settings.

---

## Dimension 5: Payment Gateway (Razorpay Live)
- [x] **[CODE IMPLEMENTED]**: Razorpay SDK integration, paise math precision, HMAC-SHA256 signature verification, 50% advance / 50% balance payments, automated webhook processing with deduplication, and refund workflows.
- [ ] **[ACTION REQUIRED BY BUSINESS OWNER]**: Complete Razorpay business KYC and activate **Live Mode** in the Razorpay Dashboard.
- [ ] **[ACTION REQUIRED BY BUSINESS OWNER]**: Switch environment variables from `rzp_test_...` to `rzp_live_...` with live key secret.
- [ ] **[ACTION REQUIRED BY BUSINESS OWNER]**: Configure production Webhook endpoint (`https://formora3d.com/api/payments/webhook`) with secret token.

---

## Dimension 6: Transactional Email Notifications
- [x] **[CODE IMPLEMENTED]**: Automated email dispatch for 8 customer lifecycle events, customizable email templates, Resend API integration, and fallback logging.
- [ ] **[ACTION REQUIRED BY BUSINESS OWNER]**: Register production domain on Resend and add DNS verification records (SPF, DKIM, DMARC).
- [ ] **[ACTION REQUIRED BY BUSINESS OWNER]**: Configure production `RESEND_API_KEY` and set `EMAIL_FROM="FORMORA 3D <orders@formora3d.com>"`.

---

## Dimension 7: Product Storefront & Catalogue
- [x] **[CODE IMPLEMENTED]**: Dynamic product catalogue, category filtering, search, 3D model specs, live price calculator, stock availability, and image gallery.
- [ ] **[ACTION REQUIRED BY BUSINESS OWNER]**: Take high-resolution studio photographs of initial catalog items.
- [ ] **[ACTION REQUIRED BY BUSINESS OWNER]**: Publish at least 5–10 initial ready-made products with accurate dimensions, weight, and infill parameters.

---

## Dimension 8: Custom 3D Print Request Workflow
- [x] **[CODE IMPLEMENTED]**: Three.js 3D CAD model interactive viewer, multi-file upload (`.stl`, `.obj`, `.3mf`), bounding box calculation, infill/material selector, automated price estimator, and admin quotation workflow.
- [ ] **[ACTION REQUIRED BY BUSINESS OWNER]**: Upload sample slicing profiles and define standard layer height recommendations (0.12mm detail, 0.20mm standard, 0.28mm draft).

---

## Dimension 9: Physical Material Inventory
- [x] **[CODE IMPLEMENTED]**: Spool tracking, brand/type cataloging, remaining weight decrementing upon job completion, reorder alert thresholds, and purchase log.
- [ ] **[ACTION REQUIRED BY BUSINESS OWNER]**: Weigh all physical filament spools currently on studio shelves with a precision digital scale.
- [ ] **[ACTION REQUIRED BY BUSINESS OWNER]**: Enter existing spools into `/admin/inventory` (Name, Brand, Spool Weight, Net Weight, Cost).
- [ ] **[ACTION REQUIRED BY BUSINESS OWNER]**: Ensure at least 2 reserve spools of standard Black and White PLA/PETG are in stock.

---

## Dimension 10: Machine Costing & Pricing Parameters
- [x] **[CODE IMPLEMENTED]**: Multi-factor pricing formula: Material cost + Electricity + Machine operating wear + Labor + Post-processing + Packaging + Configurable profit markup (%).
- [ ] **[ACTION REQUIRED BY BUSINESS OWNER]**: Review and adjust hourly studio operating cost in `/admin/materials` and `/admin/settings` (e.g. electricity rate ₹8/kWh, technician labor rate ₹150/hr).
- [ ] **[ACTION REQUIRED BY BUSINESS OWNER]**: Calibrate target gross profit margin percentage (default: 35%).

---

## Dimension 11: Production Fleet Calibration
- [x] **[CODE IMPLEMENTED]**: Fleet management hub (`/admin/production` and `/admin/printers`), job card queuing, printer status tracking, Moonraker/OctoPrint/Bambu Lab connectors, and manual studio mode.
- [ ] **[ACTION REQUIRED BY BUSINESS OWNER]**: Run bed leveling and first-layer calibration on all production printers (`PRN-01` to `PRN-04`).
- [ ] **[ACTION REQUIRED BY BUSINESS OWNER]**: Clean print beds with 99% Isopropyl Alcohol (IPA) and inspect PEI sheets.
- [ ] **[ACTION REQUIRED BY BUSINESS OWNER]**: Replace worn brass nozzles or ensure hardened steel nozzles are installed for abrasive filaments.

---

## Dimension 12: Quality Control & Tolerance Guidelines
- [x] **[CODE IMPLEMENTED]**: 8-point digital Quality Inspection checklist: Dimensional Accuracy, Layer Adhesion, Surface Finish, Stringing/Oozing, Support Removal, Infill Density, Thread/Fit Test, Weight Verification.
- [ ] **[ACTION REQUIRED BY BUSINESS OWNER]**: Keep digital vernier calipers, de-burring tool, needle files, and digital scale at the QC workstation.
- [ ] **[ACTION REQUIRED BY BUSINESS OWNER]**: Train studio staff to complete the digital inspection form in `/admin/production` before packaging any print.

---

## Dimension 13: Packaging & Shipping Supplies
- [x] **[CODE IMPLEMENTED]**: Thermal 4x6 inch printable shipping label generator, packing slip generator, and fragile handle-with-care disclosures.
- [ ] **[ACTION REQUIRED BY BUSINESS OWNER]**: Stock corrugated cardboard shipping boxes in three sizes (Small: 15x15x10cm, Medium: 25x20x15cm, Large: 35x35x30cm).
- [ ] **[ACTION REQUIRED BY BUSINESS OWNER]**: Stock anti-static bubble wrap, biodegradable void fill, and 10g silica gel desiccant packs.
- [ ] **[ACTION REQUIRED BY BUSINESS OWNER]**: Stock heavy-duty packaging tape and printed "FRAGILE — 3D PRINT" warning stickers.

---

## Dimension 14: Courier & Logistics Setup
- [x] **[CODE IMPLEMENTED]**: Shiprocket integration adapter, Indian 6-digit postal code validation, rate calculator, studio manual dispatch with tracking URLs, and local pickup 6-digit PIN verification.
- [ ] **[ACTION REQUIRED BY BUSINESS OWNER]**: Recharge Shiprocket prepaid wallet balance or sign local courier counter agreement (BlueDart / Delhivery / DTDC).
- [ ] **[ACTION REQUIRED BY BUSINESS OWNER]**: Set studio dispatch cutoff time (e.g. orders approved before 14:00 ship same day).

---

## Dimension 15: Customer Support & SLA
- [x] **[CODE IMPLEMENTED]**: Customer ticket submission portal, admin support hub (`/admin/support`), ticket priority routing, email notifications for replies, and WhatsApp direct chat link.
- [ ] **[ACTION REQUIRED BY BUSINESS OWNER]**: Set up dedicated WhatsApp Business account on studio smartphone.
- [ ] **[ACTION REQUIRED BY BUSINESS OWNER]**: Define customer support response SLA (e.g., questions answered within 2 business hours).

---

## Dimension 16: Business Intelligence & Daily Health Audit
- [x] **[CODE IMPLEMENTED]**: Real-time sales analytics (`/admin/analytics`), gross margin monitoring, revenue tracking, material consumption charts, customer reviews hub, and Excel/CSV export.
- [ ] **[ACTION REQUIRED BY BUSINESS OWNER]**: Define monthly revenue and custom print inquiry targets.
- [ ] **[ACTION REQUIRED BY BUSINESS OWNER]**: Bookmark `/admin/system-health` and check daily at 09:00 IST for service status.

---

## Dimension 17: Security Audit & Protection
- [x] **[CODE IMPLEMENTED]**: Sanitized credentials on all client endpoints, strict Row Level Security (RLS), timing-safe crypto comparison on payment and webhook signatures, production database fallback prevention, rate limiting on sensitive routes.
- [ ] **[ACTION REQUIRED BY BUSINESS OWNER]**: Ensure database master passwords, service-role keys, and payment secrets are stored in an encrypted password vault (e.g. 1Password / Bitwarden).
- [ ] **[ACTION REQUIRED BY BUSINESS OWNER]**: Ensure two-factor authentication (2FA) is enabled on GitHub, Vercel, Supabase, and Razorpay accounts.

---

## Dimension 18: First Customer Dry Run (End-to-End Live Test)
- [ ] **[ACTION REQUIRED BY BUSINESS OWNER]**: Before public announcement:
  1. Register a personal test customer account with a real email.
  2. Order a small ready-made product (₹199) and pay via real UPI/Card on Razorpay Live.
  3. Verify payment capture and email confirmation delivery.
  4. Print the order on the physical machine, complete QC checklist, and print the thermal shipping label.
  5. Dispatch the parcel via actual courier or perform a local studio pickup test.
  6. Verify delivery confirmation and tax invoice generation.
  7. Process a partial or full refund test on Razorpay to verify refund settlement.
  8. Once confirmed, announce public launch!

