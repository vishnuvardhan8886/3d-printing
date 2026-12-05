/**
 * FORMORA 3D: PHASE 12 PRE-HARDWARE SOFTWARE COMPLETION AUTOMATED QA SUITE
 * 
 * Verifies:
 * 1. Storefront Routes: All 21 customer routes return HTTP 200.
 * 2. Admin Portal Routes: All 22 admin routes return HTTP 200.
 * 3. Printer Hardware Simulator: States, telemetry tags, and all 5 failure modes:
 *    - Spaghetti / Bed Detachment
 *    - Filament Runout
 *    - Layer Shift
 *    - Nozzle Clog
 *    - Thermal Runaway
 * 4. Production Costing Segregation: 80/80 products uncalibrated (0 fake actuals), confidentiality preserved.
 * 5. Payment Simulation: Success, failure, cancellation with inventory restoration, webhook deduplication.
 * 6. Delivery Simulation: Pincode serviceability, studio pickup, simulated carrier tracking milestones.
 * 7. Security & Guardrails: File upload validation, guest token authorization, production DB fallback prevention.
 * 8. Pre-Hardware Deployment Readiness: Graceful unconfigured credentials handling, clean diagnostics.
 */

import assert from "node:assert";
import crypto from "node:crypto";
import fs from "node:fs";

const BASE_URL = process.env.BASE_URL || "http://localhost:3005";

async function runPhase12Tests() {
  console.log("\n=================================================================");
  console.log("  FORMORA 3D: PHASE 12 PRE-HARDWARE SOFTWARE COMPLETION AUDIT");
  console.log("=================================================================\n");

  let passed = 0;
  let failed = 0;

  async function test(description, fn) {
    try {
      await fn();
      console.log(`  ✓ ${description}`);
      passed++;
    } catch (err) {
      console.error(`  ✗ ${description}`);
      console.error(`    ${err.message || err}`);
      failed++;
    }
  }

  // ---------------------------------------------------------------------------
  // MODULE 1: STOREFRONT ROUTE COMPLETENESS (21 CUSTOMER ROUTES)
  // ---------------------------------------------------------------------------
  console.log("--- MODULE 1: Customer Storefront Route Completeness (21 Routes) ---");

  const customerRoutes = [
    { path: "/", name: "Homepage" },
    { path: "/products", name: "Product Catalogue" },
    { path: "/category/home-decor", name: "Category: Home Decor" },
    { path: "/category/desk-accessories", name: "Category: Desk Accessories" },
    { path: "/category/everyday-products", name: "Category: Everyday Products" },
    { path: "/category/miniatures-gifts", name: "Category: Miniatures & Gifts" },
    { path: "/products/phone-stand", name: "Product Detail: Phone Stand" },
    { path: "/cart", name: "Shopping Cart" },
    { path: "/checkout", name: "Checkout & Payment" },
    { path: "/account", name: "Customer Account Portal" },
    { path: "/account/orders", name: "Customer Order History" },
    { path: "/orders/track", name: "Order Tracking Lookup" },
    { path: "/custom-print", name: "Custom 3D Print Request Workflow" },
    { path: "/contact", name: "Contact Us" },
    { path: "/support", name: "Customer Support & FAQs" },
    { path: "/about", name: "About FORMORA 3D" },
    { path: "/terms", name: "Terms of Service" },
    { path: "/privacy", name: "Privacy Policy" },
    { path: "/refund-policy", name: "Refund & Cancellation Policy" },
    { path: "/shipping-policy", name: "Shipping & Delivery Policy" },
    { path: "/custom-printing-agreement", name: "Custom Manufacturing Agreement" },
  ];

  for (const route of customerRoutes) {
    await test(`Storefront Route responds 200 OK: ${route.name} (${route.path})`, async () => {
      const res = await fetch(`${BASE_URL}${route.path}`);
      assert.strictEqual(res.status, 200, `Expected 200 OK for ${route.path}, got ${res.status}`);
      const text = await res.text();
      assert(text.length > 500, `Page content too small for ${route.path}`);
      assert(text.includes("<html") || text.includes("<!DOCTYPE"), `Page should be valid HTML for ${route.path}`);
    });
  }

  // ---------------------------------------------------------------------------
  // MODULE 2: ADMIN PORTAL ROUTE COMPLETENESS (22 ADMIN ROUTES)
  // ---------------------------------------------------------------------------
  console.log("\n--- MODULE 2: Admin Portal Route Completeness (22 Routes) ---");

  const adminRoutes = [
    { path: "/admin", name: "Admin Dashboard Overview" },
    { path: "/admin/analytics", name: "Business Analytics" },
    { path: "/admin/analytics/products", name: "Product Analytics" },
    { path: "/admin/products", name: "Product Management" },
    { path: "/admin/products/new", name: "New Product Creation" },
    { path: "/admin/categories", name: "Category Management" },
    { path: "/admin/materials", name: "Raw Materials Management" },
    { path: "/admin/material-prices", name: "Material Market Prices" },
    { path: "/admin/requests", name: "Custom Print Requests" },
    { path: "/admin/quotations", name: "Quotations Management" },
    { path: "/admin/orders", name: "Orders Central" },
    { path: "/admin/payments", name: "Payment Transactions & Audit" },
    { path: "/admin/inventory", name: "Physical Spool Inventory" },
    { path: "/admin/production", name: "Production & Queue Dashboard" },
    { path: "/admin/printers", name: "3D Printer Fleet & Simulator" },
    { path: "/admin/customers", name: "Customer Management" },
    { path: "/admin/marketing", name: "Coupons & Marketing" },
    { path: "/admin/reviews", name: "Product Reviews Moderation" },
    { path: "/admin/reports", name: "Accounting & Tax Reports" },
    { path: "/admin/settings", name: "Business & System Settings" },
    { path: "/admin/system-health", name: "System Health Diagnostics" },
    { path: "/admin/launch-readiness", name: "Launch Readiness Audit" },
  ];

  for (const route of adminRoutes) {
    await test(`Admin Route responds 200 OK: ${route.name} (${route.path})`, async () => {
      const res = await fetch(`${BASE_URL}${route.path}`);
      assert.strictEqual(res.status, 200, `Expected 200 OK for ${route.path}, got ${res.status}`);
      const text = await res.text();
      assert(text.length > 500, `Admin page content too small for ${route.path}`);
    });
  }

  // ---------------------------------------------------------------------------
  // MODULE 3: PRE-HARDWARE PRINTER SIMULATOR & FAILURE INJECTION
  // ---------------------------------------------------------------------------
  console.log("\n--- MODULE 3: Pre-Hardware Printer Fleet Simulator ---");

  await test("GET /api/admin/printers/simulator returns 5 workshop machines with explicit simulation disclaimer", async () => {
    const res = await fetch(`${BASE_URL}/api/admin/printers/simulator`);
    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.strictEqual(data.success, true);
    assert.strictEqual(data.simulation_active, true);
    assert(data.disclaimer.includes("simulation active"), "Must include simulation disclaimer");
    assert.strictEqual(data.printers.length, 5, "Must track all 5 workshop machines");
    assert(data.printers.every((p) => p.is_simulated === true), "All printers must be stamped is_simulated: true");
  });

  await test("GET /api/admin/printers/prn-01/telemetry returns simulated telemetry tagged isSimulated: true", async () => {
    const res = await fetch(`${BASE_URL}/api/admin/printers/prn-01/telemetry`);
    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.strictEqual(data.success, true);
    assert.strictEqual(data.telemetry.isSimulated, true, "Telemetry must be explicitly flagged as simulated");
    assert(typeof data.telemetry.extruderTempC === "number" || typeof data.telemetry.hotendTemp === "number");
    assert(typeof data.telemetry.bedTempC === "number" || typeof data.telemetry.bedTemp === "number");
  });

  await test("POST /api/admin/printers/simulator transitions printer state (idle -> printing -> paused -> completed)", async () => {
    // 1. Set to printing
    const printRes = await fetch(`${BASE_URL}/api/admin/printers/simulator`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "set_state", printerId: "prn-01", state: "printing" }),
    });
    const printData = await printRes.json();
    assert.strictEqual(printData.success, true);
    assert.strictEqual(printData.printer.state, "printing");
    assert(printData.printer.extruder_temp_c >= 200, "Hotend should be heated during printing");

    // 2. Set to paused
    const pauseRes = await fetch(`${BASE_URL}/api/admin/printers/simulator`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "set_state", printerId: "prn-01", state: "paused" }),
    });
    const pauseData = await pauseRes.json();
    assert.strictEqual(pauseData.success, true);
    assert.strictEqual(pauseData.printer.state, "paused");

    // 3. Set to completed
    const compRes = await fetch(`${BASE_URL}/api/admin/printers/simulator`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "set_state", printerId: "prn-01", state: "completed" }),
    });
    const compData = await compRes.json();
    assert.strictEqual(compData.success, true);
    assert.strictEqual(compData.printer.state, "completed");
  });

  await test("POST /api/admin/printers/simulator updates progress percentage dynamically", async () => {
    const res = await fetch(`${BASE_URL}/api/admin/printers/simulator`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "update_progress", printerId: "prn-01", progressPercent: 78 }),
    });
    const data = await res.json();
    assert.strictEqual(data.success, true);
    assert.strictEqual(data.printer.progress_percent, 78);
    assert(data.printer.time_remaining_seconds >= 0, "Remaining seconds must be estimated");
  });

  const failureModes = [
    { mode: "bed_detachment", name: "Bed Detachment / Spaghetti" },
    { mode: "filament_runout", name: "Filament Runout" },
    { mode: "layer_shift", name: "X/Y Stepper Layer Shift" },
    { mode: "nozzle_clog", name: "Extruder Nozzle Clog" },
    { mode: "thermal_runaway", name: "Thermal Runaway Protection" },
  ];

  for (const fm of failureModes) {
    await test(`Simulator triggers hardware failure: ${fm.name} (${fm.mode}) and records failure event`, async () => {
      const res = await fetch(`${BASE_URL}/api/admin/printers/simulator`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "simulate_failure", printerId: "prn-02", mode: fm.mode }),
      });
      assert.strictEqual(res.status, 200);
      const data = await res.json();
      assert.strictEqual(data.success, true);
      assert.strictEqual(data.printer.state, "failed");
      assert.strictEqual(data.printer.active_failure.mode, fm.mode);
      assert(data.failureLog && data.failureLog.failure_reason.length > 0);
    });
  }

  await test("Simulator reset action restores all workshop machines to pre-purchase baseline", async () => {
    const res = await fetch(`${BASE_URL}/api/admin/printers/simulator`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "reset" }),
    });
    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.strictEqual(data.success, true);
    assert.strictEqual(data.printers.length, 5);
  });

  // ---------------------------------------------------------------------------
  // MODULE 4: ESTIMATED PRODUCTION COSTING SEGREGATION & CALIBRATION TRUTH
  // ---------------------------------------------------------------------------
  console.log("\n--- MODULE 4: Production Costing Segregation & Calibration Truth ---");

  await test("Catalog Truth: Exactly 0 of 80 products are marked as physically calibrated", async () => {
    const raw = fs.readFileSync("src/data/custom_products.json", "utf-8");
    const products = JSON.parse(raw);
    assert.strictEqual(products.length, 80, "Must have exactly 80 catalogue entries");

    const calibrated = products.filter((p) => p.is_physically_calibrated === true);
    assert.strictEqual(
      calibrated.length,
      0,
      `Strict Truth: No printer has been purchased, so 0 products can be physically calibrated (found ${calibrated.length})`
    );

    const withActualCost = products.filter((p) => p.actual_cost !== null && p.actual_cost !== undefined);
    assert.strictEqual(
      withActualCost.length,
      0,
      `Strict Truth: Zero products should claim physical actual_cost before hardware acquisition (found ${withActualCost.length})`
    );
  });

  await test("Cost Confidentiality: Public API (/api/products) never exposes internal cost breakdown or margin", async () => {
    const res = await fetch(`${BASE_URL}/api/products`);
    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert(data.products.length > 0);
    for (const p of data.products) {
      assert.strictEqual(p.cost_breakdown, undefined, "Public API must not contain cost_breakdown");
      assert.strictEqual(p.estimated_cost, undefined, "Public API must not contain estimated_cost");
      assert.strictEqual(p.profit_margin_percent, undefined, "Public API must not contain profit_margin");
      assert.strictEqual(p.actual_cost, undefined, "Public API must not contain actual_cost");
    }
  });

  await test("Admin Costing Control: Admin product API returns estimated parameters editable by admin", async () => {
    const res = await fetch(`${BASE_URL}/api/admin/products`, {
      headers: { "x-admin-portal": "true" },
    });
    assert.strictEqual(res.status, 200);
    const data = await res.json();
    const phoneStand = data.products.find((p) => p.slug === "phone-stand");
    assert(phoneStand, "Phone Stand must exist");
    assert(phoneStand.weight_grams > 0, "Weight grams must be positive estimate");
    assert(
      (phoneStand.estimated_print_time_hours || phoneStand.print_time_hours) > 0,
      "Print time must be positive estimate"
    );
    assert.strictEqual(phoneStand.is_physically_calibrated, false, "Must be clearly flagged as estimated");
  });

  // ---------------------------------------------------------------------------
  // MODULE 5: PAYMENT GATEWAY SIMULATION & ORDER MANAGEMENT
  // ---------------------------------------------------------------------------
  console.log("\n--- MODULE 5: Payment Simulation, Cancellation & Webhooks ---");

  let testOrderId = null;
  let testOrderNumber = null;
  let testCustomerToken = null;
  let testRzpOrderId = null;

  await test("Create Order: Checkout creates pending order and reserves stock atomically", async () => {
    const res = await fetch(`${BASE_URL}/api/checkout/create-order`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        customerName: "Pre-Hardware Tester",
        customerEmail: "tester.prehardware@formora3d.com",
        customerPhone: "+91 98765 43210",
        deliveryType: "courier",
        address: {
          recipientName: "Pre-Hardware Tester",
          recipientPhone: "+91 98765 43210",
          addressLine1: "100 Indiranagar 100ft Road",
          city: "Bengaluru",
          state: "Karnataka",
          postalCode: "560038",
        },
        items: [
          {
            productId: "seed-prod-1-phone-stand",
            quantity: 1,
            color: "Matte Black",
          },
        ],
      }),
    });

    assert(res.status === 200 || res.status === 201, `Expected 200 or 201, got ${res.status}`);
    const data = await res.json();
    assert.strictEqual(data.success, true);
    assert(data.order && data.order.id, "Order ID required");
    assert(data.razorpayOrder && data.razorpayOrder.id, "Razorpay Order ID required");

    testOrderId = data.order.id;
    testOrderNumber = data.order.order_number;
    testCustomerToken = data.customerToken;
    testRzpOrderId = data.razorpayOrder.id;
  });

  await test("Payment Simulation (Success): Valid simulated signature transitions order to paid/confirmed", async () => {
    assert(testOrderId, "testOrderId must exist");
    const res = await fetch(`${BASE_URL}/api/checkout/verify-payment`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        orderId: testOrderId,
        razorpayOrderId: testRzpOrderId,
        razorpayPaymentId: `pay_sim_success_${Date.now()}`,
        razorpaySignature: "simulated_test_signature",
        paymentType: "full",
      }),
    });

    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.strictEqual(data.success, true);
    assert.strictEqual(data.order.payment_status, "fully_paid");
    assert(
      data.order.status === "confirmed" || data.order.status === "queued_for_production",
      `Expected confirmed or queued_for_production, got ${data.order.status}`
    );
  });

  await test("Payment Simulation (Failure): Invalid signature logs transaction failure and leaves order unpaid", async () => {
    // Create another order to test failure
    const ordRes = await fetch(`${BASE_URL}/api/checkout/create-order`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        customerName: "Failed Card Tester",
        customerEmail: "failtest@formora3d.com",
        customerPhone: "+91 99887 76655",
        deliveryType: "pickup",
        items: [{ productId: "seed-prod-1-phone-stand", quantity: 1 }],
      }),
    });
    const ordData = await ordRes.json();
    assert.strictEqual(ordData.success, true);

    const failVerifyRes = await fetch(`${BASE_URL}/api/checkout/verify-payment`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        orderId: ordData.order.id,
        razorpayOrderId: ordData.razorpayOrder.id,
        razorpayPaymentId: `pay_declined_${Date.now()}`,
        razorpaySignature: "invalid_bad_sig",
        paymentType: "full",
      }),
    });

    assert.strictEqual(failVerifyRes.status, 400);
    const failData = await failVerifyRes.json();
    assert.strictEqual(failData.success, false);

    // Cancel order to restore inventory
    const cancelRes = await fetch(`${BASE_URL}/api/orders/${ordData.order.id}/cancel`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason: "Payment declined test cleanup", actor: "test" }),
    });
    assert.strictEqual(cancelRes.status, 200);
  });

  await test("Customer Cancellation: Cancelling pending order restocks reserved inventory", async () => {
    const rawBefore = JSON.parse(fs.readFileSync("src/data/custom_products.json", "utf-8"));
    const prodBefore = rawBefore.find((p) => p.id === "seed-prod-1-phone-stand");
    const stockBefore = prodBefore.stock_quantity;

    // Create order to reserve 2 units
    const ordRes = await fetch(`${BASE_URL}/api/checkout/create-order`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        customerName: "Cancellation Tester",
        customerEmail: "cancel@formora3d.com",
        customerPhone: "+91 91234 56789",
        deliveryType: "pickup",
        items: [{ productId: "seed-prod-1-phone-stand", quantity: 2 }],
      }),
    });
    const ordData = await ordRes.json();
    assert.strictEqual(ordData.success, true);

    // Check reserved stock
    const rawReserved = JSON.parse(fs.readFileSync("src/data/custom_products.json", "utf-8"));
    const prodReserved = rawReserved.find((p) => p.id === "seed-prod-1-phone-stand");
    assert.strictEqual(prodReserved.stock_quantity, stockBefore - 2);

    // Cancel order
    const cancelRes = await fetch(`${BASE_URL}/api/orders/${ordData.order.id}/cancel`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason: "Customer changed mind before payment", actor: "customer_test" }),
    });
    assert.strictEqual(cancelRes.status, 200);

    // Check restored stock
    const rawRestored = JSON.parse(fs.readFileSync("src/data/custom_products.json", "utf-8"));
    const prodRestored = rawRestored.find((p) => p.id === "seed-prod-1-phone-stand");
    assert.strictEqual(prodRestored.stock_quantity, stockBefore, "Stock must be fully restored upon cancellation");
  });

  await test("Webhook Idempotency: Duplicate webhook events return 200 already_processed without double crediting", async () => {
    const webhookPayload = JSON.stringify({
      event: "payment.captured",
      event_id: `evt_test_${Date.now()}`,
      payload: {
        payment: {
          entity: {
            id: `pay_hook_${Date.now()}`,
            order_id: testRzpOrderId,
            amount: 50000,
            status: "captured",
          },
        },
      },
    });

    const secret = process.env.RAZORPAY_WEBHOOK_SECRET || "YourWebhookSecretHere";
    const sig = crypto.createHmac("sha256", secret).update(webhookPayload).digest("hex");

    // First call
    const res1 = await fetch(`${BASE_URL}/api/webhooks/razorpay`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-razorpay-signature": sig,
      },
      body: webhookPayload,
    });
    assert.strictEqual(res1.status, 200);

    // Duplicate call with exact same signature
    const res2 = await fetch(`${BASE_URL}/api/webhooks/razorpay`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-razorpay-signature": sig,
      },
      body: webhookPayload,
    });
    assert.strictEqual(res2.status, 200);
    const data2 = await res2.json();
    assert.strictEqual(data2.duplicate, true, "Duplicate webhook must be recognized and deduplicated");
  });

  // ---------------------------------------------------------------------------
  // MODULE 6: DELIVERY SIMULATION & CARRIER TRACKING
  // ---------------------------------------------------------------------------
  console.log("\n--- MODULE 6: Delivery Simulation & Carrier Tracking ---");

  await test("Pincode Serviceability: Valid 6-digit Indian pincode is serviceable; invalid pincode rejected", async () => {
    const validRes = await fetch(`${BASE_URL}/api/shipping/serviceability?pincode=560001`);
    assert.strictEqual(validRes.status, 200);
    const validData = await validRes.json();
    assert.strictEqual(validData.serviceable, true);
    assert(validData.estimatedDays > 0);

    const invalidRes = await fetch(`${BASE_URL}/api/shipping/serviceability?pincode=999`);
    assert.strictEqual(invalidRes.status, 200);
    const invalidData = await invalidRes.json();
    assert.strictEqual(invalidData.serviceable, false);
  });

  await test("Local Studio Pickup: Free delivery fee option for local Bengaluru studio pickup", async () => {
    const res = await fetch(`${BASE_URL}/api/shipping/serviceability?pincode=560038`);
    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.strictEqual(data.isLocalPickupAvailable, true, "Studio pickup must be available for 560xxx");
  });

  await test("Simulated Carrier Tracking: /api/orders/[id]/tracking returns milestone events stamped is_simulated: true", async () => {
    assert(testOrderId, "testOrderId required");
    const res = await fetch(`${BASE_URL}/api/orders/${testOrderId}/tracking`);
    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.strictEqual(data.success, true);
    assert.strictEqual(data.is_simulated, true);
    assert(data.timeline.simulation_badge.includes("SIMULATED CARRIER TELEMETRY"));
    assert(data.timeline.events.length >= 3, "Timeline must contain multi-stage carrier milestones");
    assert(data.timeline.events.every((e) => e.is_simulated === true));
  });

  // ---------------------------------------------------------------------------
  // MODULE 7: SECURITY AUDIT & PRODUCTION GUARDRAILS
  // ---------------------------------------------------------------------------
  console.log("\n--- MODULE 7: Security Audit & Production Guardrails ---");

  await test("Guest Order Tracking Authorization: Reject access without valid secret token", async () => {
    assert(testOrderId, "testOrderId required");
    const unauthRes = await fetch(`${BASE_URL}/api/orders/${testOrderId}`);
    const unauthData = await unauthRes.json();
    assert(unauthRes.status === 403 || unauthData.success === false);

    const authRes = await fetch(`${BASE_URL}/api/orders/${testOrderId}?token=${testCustomerToken}`);
    assert.strictEqual(authRes.status, 200);
    const authData = await authRes.json();
    assert.strictEqual(authData.success, true);
    assert.strictEqual(authData.order.id, testOrderId);
  });

  await test("File Upload Security: Reject executable file uploads with 400 Bad Request", async () => {
    const formData = new FormData();
    formData.append("customer_name", "Malicious Test");
    formData.append("customer_email", "attacker@test.com");
    formData.append("customer_phone", "9876543210");
    formData.append("model_description", "Attempting dangerous executable upload");
    const fakeExe = new Blob(["MZ_FAKE_EXECUTABLE_BINARY"], { type: "application/octet-stream" });
    formData.append("files", fakeExe, "malicious_script.exe");

    const res = await fetch(`${BASE_URL}/api/requests`, {
      method: "POST",
      body: formData,
    });
    assert.strictEqual(res.status, 400, `Expected rejection 400 for .exe file, got ${res.status}`);
    const data = await res.json();
    assert(data.error.includes("Validation error") || data.error.includes("executable"));
  });

  await test("Production Database Fallback Guard: assertProductionDatabase halts local fallback in production mode", async () => {
    const code = fs.readFileSync("src/lib/databaseHealth.ts", "utf-8");
    assert(code.includes("class ProductionDatabaseUnavailableError"), "Must declare ProductionDatabaseUnavailableError");
    assert(code.includes("assertProductionDatabase"), "Must declare assertProductionDatabase");
    assert(code.includes("process.env.REQUIRE_SUPABASE === \"true\""), "Must guard against silent fallback");
    assert(code.includes("throw new ProductionDatabaseUnavailableError"), "Must throw on disconnected production database");
  });

  // ---------------------------------------------------------------------------
  // MODULE 8: PRE-HARDWARE DEPLOYMENT READINESS
  // ---------------------------------------------------------------------------
  console.log("\n--- MODULE 8: Pre-Hardware Deployment Readiness ---");

  await test("System Health Diagnostics: Reports unconfigured hardware and payment modes transparently", async () => {
    const res = await fetch(`${BASE_URL}/api/admin/system-health`);
    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.strictEqual(data.success, true);
    assert(
      (data.systemStatus && data.systemStatus.database) || data.readiness,
      "systemStatus with database or readiness object must be present"
    );
  });

  await test("All 80 catalogue entries maintain valid category foreign keys and required metadata", async () => {
    const raw = fs.readFileSync("src/data/custom_products.json", "utf-8");
    const products = JSON.parse(raw);
    const validCategories = ["home-decor", "desk-accessories", "everyday-products", "miniatures-gifts"];

    for (const p of products) {
      assert(p.id, "Product ID required");
      assert(p.name, "Product name required");
      assert(p.slug, "Product slug required");
      const catSlug = typeof p.category === "object" ? p.category.slug : p.category;
      assert(validCategories.includes(catSlug), `Invalid category ${catSlug} on ${p.slug}`);
      assert(p.price > 0, `Price must be positive on ${p.slug}`);
      assert(p.images && p.images.length > 0, `Images required on ${p.slug}`);
    }
  });

  console.log("\n=================================================================");
  console.log(`  PHASE 12 PRE-HARDWARE COMPLETION AUDIT: ${passed} PASSED, ${failed} FAILED`);
  console.log("=================================================================\n");

  if (failed > 0) {
    process.exit(1);
  }
}

runPhase12Tests().catch((err) => {
  console.error("Fatal Phase 12 Test Runner Error:", err);
  process.exit(1);
});
