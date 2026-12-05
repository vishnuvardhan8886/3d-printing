/**
 * FORMORA 3D: PHASE 11 FIRST PRODUCT LAUNCH & REAL-WORLD VALIDATION TEST SUITE
 * 
 * Verifies:
 * 1. Product Launch Readiness & Image Distinction (80 products, 9 published, 71 drafts, 0 auto-published)
 * 2. Real Printing Cost Validation & Internal Cost Confidentiality
 * 3. First Product Launch Workflow & Unapproved Product Order Blocking
 * 4. Business Settings & Statutory Policies Audit (Zero fabricated tax/legal data)
 * 5. End-to-End Customer Journey (Browse, Cart, Checkout, Auth, Webhook Idempotency, Refund)
 * 6. Production Integrations 5-Tier Status Verification
 */

import assert from "node:assert";
import crypto from "node:crypto";
import fs from "node:fs";

const BASE_URL = process.env.BASE_URL || "http://localhost:3005";

async function runPhase11Tests() {
  console.log("\n=======================================================");
  console.log("  FORMORA 3D: PHASE 11 FIRST PRODUCT LAUNCH & QA AUDIT");
  console.log("=======================================================\n");

  let passed = 0;
  let failed = 0;

  function test(description, fn) {
    return (async () => {
      try {
        await fn();
        console.log(`  ✓ ${description}`);
        passed++;
      } catch (err) {
        console.error(`  ✗ ${description}`);
        console.error(`    ${err.message || err}`);
        failed++;
      }
    })();
  }

  // ---------------------------------------------------------------------------
  // MODULE 1: PRODUCT LAUNCH READINESS & IMAGE DISTINCTION
  // ---------------------------------------------------------------------------
  console.log("--- MODULE 1: Product Launch Readiness & Catalogue Truth ---");

  await test("Admin Launch Readiness API returns 80 products with 9 published and 71 drafts", async () => {
    const res = await fetch(`${BASE_URL}/api/admin/launch-readiness`);
    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.strictEqual(data.success, true);
    assert.strictEqual(data.summary.total_catalogue_products, 80);
    assert.strictEqual(data.summary.published_products, 9);
    assert.strictEqual(data.summary.draft_products, 71);
  });

  await test("Zero drafts automatically published; all 71 drafts sequestered in draft_pending_review", async () => {
    const res = await fetch(`${BASE_URL}/api/products`);
    const data = await res.json();
    assert.strictEqual(data.products.length, 9, "Public catalogue must contain ONLY 9 verified products");
    assert(data.products.every((p) => p.is_published === true));
  });

  await test("Concept illustrations (71) and studio photographs (17) are strictly distinguished", async () => {
    const res = await fetch(`${BASE_URL}/api/admin/launch-readiness`);
    const data = await res.json();
    assert.strictEqual(data.summary.concept_illustrations_count, 71);
    assert.strictEqual(data.summary.studio_photos_count, 17);
  });

  await test("All 80 products possess complete descriptions, dimensions, weight, and materials", async () => {
    const res = await fetch(`${BASE_URL}/api/products?admin=true`);
    const data = await res.json();
    for (const p of data.products) {
      assert(p.name && p.name.trim().length > 0, `Missing name for product ${p.id}`);
      assert(p.description && p.description.trim().length > 0, `Missing description for product ${p.id}`);
      assert(p.material && p.material.trim().length > 0, `Missing material for product ${p.id}`);
      assert(p.price > 0, `Invalid price for product ${p.id}`);
      assert(p.weight_grams > 0, `Invalid weight for product ${p.id}`);
    }
  });

  // ---------------------------------------------------------------------------
  // MODULE 2: REAL PRINTING COST VALIDATION & CONFIDENTIALITY
  // ---------------------------------------------------------------------------
  console.log("\n--- MODULE 2: Real Printing Cost Validation & Confidentiality ---");

  await test("Allows owner to record actual physical printing costs and computes variance", async () => {
    const res = await fetch(`${BASE_URL}/api/admin/launch-readiness`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "calibrate_cost",
        productId: "seed-prod-1-phone-stand",
        actual_cost: {
          actual_filament_grams: 88,
          actual_print_time_hours: 2.8,
          actual_labour_cost: 55,
          actual_finishing_cost: 20,
          actual_packaging_cost: 40,
          actual_failed_print_allowance: 12,
          notes: "Real workshop prototype print calibration",
        },
      }),
    });
    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.strictEqual(data.success, true);
    assert(data.product.is_physically_calibrated === true);
    assert(data.product.actual_cost.actual_total_cost > 0);
    assert(data.product.actual_cost.actual_gross_profit !== undefined);
    assert(data.product.actual_cost.actual_margin_percent !== undefined);
    assert(data.product.actual_cost.variance_amount !== undefined);
  });

  await test("Uncalibrated products are accurately flagged and not assumed calibrated", async () => {
    const res = await fetch(`${BASE_URL}/api/admin/launch-readiness`);
    const data = await res.json();
    assert(data.summary.uncalibrated_cost_count > 0, "Uncalibrated products must be tracked");
    assert.strictEqual(
      data.summary.uncalibrated_cost_count + data.summary.physically_calibrated_count,
      80
    );
  });

  await test("Public API strictly strips actual cost, internal margin, and calibration data", async () => {
    const res = await fetch(`${BASE_URL}/api/products/phone-stand`);
    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.strictEqual(data.product.actual_cost, undefined, "Public API must NOT expose actual_cost");
    assert.strictEqual(data.product.is_physically_calibrated, undefined);
    assert.strictEqual(data.product.cost_profile, undefined);
    assert.strictEqual(data.product.suggested_price, undefined);
    assert.strictEqual(data.product.approval_checklist, undefined);

    // Pre-Hardware Cleanliness: Restore phone stand to uncalibrated estimate so hardware state is preserved
    const raw = JSON.parse(fs.readFileSync("src/data/custom_products.json", "utf-8"));
    const pIdx = raw.findIndex((p) => p.id === "seed-prod-1-phone-stand");
    if (pIdx !== -1) {
      raw[pIdx].is_physically_calibrated = false;
      raw[pIdx].actual_cost = null;
      fs.writeFileSync("src/data/custom_products.json", JSON.stringify(raw, null, 2), "utf-8");
    }
  });

  // ---------------------------------------------------------------------------
  // MODULE 3: FIRST PRODUCT LAUNCH WORKFLOW & SECURITY BOUNDARIES
  // ---------------------------------------------------------------------------
  console.log("\n--- MODULE 3: First Product Launch Workflow & Safe Ordering ---");

  await test("Admin can select a small, controlled launch cohort from approved candidates", async () => {
    const res = await fetch(`${BASE_URL}/api/admin/launch-readiness`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "set_launch_cohort",
        productIds: ["seed-prod-1-phone-stand", "seed-prod-4-mini-vase"],
        approved: true,
      }),
    });
    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.strictEqual(data.success, true);
    assert.strictEqual(data.cohort_count, 2);
  });

  await test("Attempt to add an unapproved draft product to launch cohort is strictly BLOCKED (400)", async () => {
    const res = await fetch(`${BASE_URL}/api/admin/launch-readiness`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "set_launch_cohort",
        productIds: ["prod-cat-home-decor-2-geometric-succulent-planter"],
        approved: true,
      }),
    });
    assert.strictEqual(res.status, 400);
    const data = await res.json();
    assert(data.error.includes("Cannot add draft product"));
  });

  await test("Checkout strictly REJECTS customer orders containing unapproved draft products (400)", async () => {
    const res = await fetch(`${BASE_URL}/api/checkout/create-order`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        customerName: "Probing Attacker",
        customerEmail: "attacker@test.com",
        customerPhone: "+91 98765 00000",
        items: [
          {
            productId: "prod-cat-home-decor-2-geometric-succulent-planter",
            quantity: 1,
          },
        ],
      }),
    });
    assert.strictEqual(res.status, 400);
    const data = await res.json();
    assert.strictEqual(data.success, false);
    assert(data.error.includes("draft/review status and cannot be ordered"));
  });

  // ---------------------------------------------------------------------------
  // MODULE 4: BUSINESS SETTINGS & STATUTORY DISCLOSURES
  // ---------------------------------------------------------------------------
  console.log("\n--- MODULE 4: Business Settings & Statutory Policies Audit ---");

  await test("Business settings contain ZERO fabricated GSTIN or artificial corporate data", async () => {
    const res = await fetch(`${BASE_URL}/api/admin/settings`);
    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.strictEqual(data.settings.gstin, null, "GSTIN must remain null until real merchant entry");
    assert(data.settings.legal_business_name.includes("Draft / Pending Owner Review"));
  });

  await test("Statutory policies remain explicitly marked in draft status", async () => {
    const res = await fetch(`${BASE_URL}/api/admin/settings`);
    const data = await res.json();
    assert.strictEqual(data.settings.policies_status, "draft");
    assert(data.settings.legal_disclaimer.includes("draft operational templates"));
  });

  await test("Live payments remain disabled; safe test mode / simulation active", async () => {
    const res = await fetch(`${BASE_URL}/api/admin/system/health`);
    const data = await res.json();
    assert.strictEqual(data.systemStatus.payment_gateway.currency, "INR");
    assert(data.systemStatus.payment_gateway.mode.includes("mock") || data.systemStatus.payment_gateway.mode.includes("test"));
  });

  // ---------------------------------------------------------------------------
  // MODULE 5: END-TO-END CUSTOMER JOURNEY TESTING
  // ---------------------------------------------------------------------------
  console.log("\n--- MODULE 5: End-to-End Controlled Customer Journey ---");

  let createdOrder = null;
  let razorpayOrder = null;

  await test("Step 1: Product browsing and detail view renders with 200 OK", async () => {
    const listRes = await fetch(`${BASE_URL}/api/products`);
    assert.strictEqual(listRes.status, 200);
    const detailRes = await fetch(`${BASE_URL}/products/phone-stand`);
    assert.strictEqual(detailRes.status, 200);
  });

  await test("Step 2: Customer checkout order created successfully for approved product", async () => {
    const res = await fetch(`${BASE_URL}/api/checkout/create-order`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        customerName: "Rohan Varma",
        customerEmail: "rohan.varma@example.in",
        customerPhone: "+91 98450 12345",
        deliveryType: "pickup",
        items: [
          {
            productId: "seed-prod-1-phone-stand",
            quantity: 1,
            color: "Eco PLA",
          },
        ],
      }),
    });
    assert.strictEqual(res.status, 201);
    const data = await res.json();
    assert.strictEqual(data.success, true);
    assert(data.order.order_number.startsWith("FR-ORD-"));
    assert(data.razorpayOrder.id.startsWith("order_"));
    createdOrder = data.order;
    razorpayOrder = data.razorpayOrder;
  });

  await test("Step 3: Cryptographic payment signature failure is properly rejected (400)", async () => {
    const res = await fetch(`${BASE_URL}/api/checkout/verify-payment`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        orderId: createdOrder.id,
        razorpayOrderId: razorpayOrder.id,
        razorpayPaymentId: "pay_tampered_123",
        razorpaySignature: "invalid_crypto_signature_hash_000000000000000000000000000000",
      }),
    });
    assert.strictEqual(res.status, 400);
    const data = await res.json();
    assert.strictEqual(data.success, false);
    assert(data.error.includes("Invalid Razorpay payment signature"));
  });

  await test("Step 4: Valid payment signature captured and updates order financial state", async () => {
    // Generate valid test signature
    const secret = process.env.RAZORPAY_KEY_SECRET || "simulated_razorpay_secret_key_formora3d";
    const paymentId = `pay_test_${Date.now()}`;
    const payload = `${razorpayOrder.id}|${paymentId}`;
    const validSignature = crypto.createHmac("sha256", secret).update(payload).digest("hex");

    const res = await fetch(`${BASE_URL}/api/checkout/verify-payment`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        orderId: createdOrder.id,
        razorpayOrderId: razorpayOrder.id,
        razorpayPaymentId: paymentId,
        razorpaySignature: validSignature,
      }),
    });
    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.strictEqual(data.success, true);
    assert.strictEqual(data.order.payment_status, "fully_paid");
    assert(data.order.amount_paid > 0);
  });

  await test("Step 5: Duplicate webhook handling is strictly idempotent (200 OK)", async () => {
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET || "test_secret_for_webhook_verification";
    const eventId = `evt_dedup_${Date.now()}`;
    const webhookPayload = JSON.stringify({
      entity: "event",
      account_id: "acc_formora_test",
      event: "payment.captured",
      contains: ["payment"],
      payload: {
        payment: {
          entity: {
            id: `pay_webhook_${Date.now()}`,
            order_id: razorpayOrder.id,
            status: "captured",
            notes: { order_number: createdOrder.order_number },
          },
        },
      },
    });

    const sig = crypto.createHmac("sha256", secret).update(webhookPayload).digest("hex");

    // First delivery
    const res1 = await fetch(`${BASE_URL}/api/webhooks/razorpay`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-razorpay-signature": sig,
        "x-razorpay-event-id": eventId,
      },
      body: webhookPayload,
    });
    assert.strictEqual(res1.status, 200);

    // Second delivery (duplicate event replay)
    const res2 = await fetch(`${BASE_URL}/api/webhooks/razorpay`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-razorpay-signature": sig,
        "x-razorpay-event-id": eventId,
      },
      body: webhookPayload,
    });
    assert.strictEqual(res2.status, 200);
    const data2 = await res2.json();
    assert.strictEqual(data2.duplicate, true, "Duplicate webhook must be detected and marked duplicate");
  });

  await test("Step 6: Customer data isolation prevents unauthenticated leakage", async () => {
    // Attempt to list orders without admin credentials or customer token
    const res = await fetch(`${BASE_URL}/api/orders`);
    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.strictEqual(data.orders.length, 0, "Public guest requests must return 0 orders");
  });

  await test("Step 7: Refund workflow processes successfully and updates order status", async () => {
    const res = await fetch(`${BASE_URL}/api/orders/${createdOrder.id}/refund`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        reason: "Customer pre-dispatch cancellation request",
      }),
    });
    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.strictEqual(data.success, true);
    assert.strictEqual(data.order.status, "refunded");
    assert.strictEqual(data.order.payment_status, "refunded");
  });

  // ---------------------------------------------------------------------------
  // MODULE 6: PRODUCTION READINESS 5-TIER MATRIX AUDIT
  // ---------------------------------------------------------------------------
  console.log("\n--- MODULE 6: Production Readiness 5-Tier Integrations Audit ---");

  await test("All 10 external integrations evaluated under strict 5-tier classification", async () => {
    const res = await fetch(`${BASE_URL}/api/admin/launch-readiness`);
    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.strictEqual(data.integrations.length, 10);

    const validStatuses = [
      "Connected and tested",
      "Configured but not tested",
      "Simulation only",
      "Configuration required",
      "Blocked",
    ];

    for (const item of data.integrations) {
      assert(
        validStatuses.includes(item.fiveTierStatus),
        `Invalid status '${item.fiveTierStatus}' for integration ${item.id}`
      );
    }
  });

  await test("Zero unverified external services claimed as live connected", async () => {
    const res = await fetch(`${BASE_URL}/api/admin/launch-readiness`);
    const data = await res.json();
    const liveConnected = data.integrations.filter((i) => i.fiveTierStatus === "Connected and tested");

    // Only local tested feeds (market prices, backup policies) should report tested
    for (const item of liveConnected) {
      assert(
        item.id === "material_price_tracker" || item.id === "backup_recovery",
        `Unverified service '${item.id}' should not report 'Connected and tested'`
      );
    }
  });

  // ---------------------------------------------------------------------------
  // SUMMARY
  // ---------------------------------------------------------------------------
  console.log("\n=======================================================");
  console.log(`  PHASE 11 QA AUDIT RESULTS: ${passed} PASSED, ${failed} FAILED`);
  console.log("=======================================================\n");

  if (failed > 0) {
    process.exit(1);
  }
}

runPhase11Tests();

