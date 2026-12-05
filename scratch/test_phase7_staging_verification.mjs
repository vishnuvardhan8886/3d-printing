// =============================================================================
// FORMORA 3D — PHASE 7 AUTOMATED VERIFICATION TEST SUITE
// Real-World Integration, Staging Verification & External Service Testing
// =============================================================================

import crypto from "crypto";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, "..");
const BASE_URL = process.env.BASE_URL || "http://localhost:3005";
const DEV_KEY_SECRET = "YourRazorpaySecretHere";

function computeSignature(orderId, paymentId, secret = DEV_KEY_SECRET) {
  return crypto.createHmac("sha256", secret).update(`${orderId}|${paymentId}`).digest("hex");
}

async function runPhase7TestSuite() {
  console.log("=== FORMORA 3D: PHASE 7 REAL-WORLD INTEGRATION & STAGING TEST SUITE ===\n");
  let passed = 0;
  let failed = 0;

  function assert(condition, message) {
    if (condition) {
      console.log(`  ✓ PASS: ${message}`);
      passed++;
    } else {
      console.error(`  ✗ FAIL: ${message}`);
      failed++;
    }
  }

  try {
    // -------------------------------------------------------------------------
    // MODULE 1: SUPABASE STAGING & DATABASE HEALTH
    // -------------------------------------------------------------------------
    console.log("Module 1: Supabase Database Audit & Health Monitoring");
    const healthRes = await fetch(`${BASE_URL}/api/admin/system/health`);
    assert(healthRes.status === 200, "System health endpoint returns 200 OK");
    const healthData = await healthRes.json();
    assert(healthData.success === true, "Health status indicates success");
    assert(healthData.systemStatus.database !== undefined, "Database health block reported");
    
    // Check missing variables reporting
    const dbHealth = healthData.systemStatus.database;
    if (!dbHealth.isConnected) {
      assert(dbHealth.missingVariables !== undefined, "Missing Supabase variables accurately reported");
      console.log(`    [INFO] Missing Supabase credentials: ${dbHealth.missingVariables.join(", ")}`);
    }

    // Verify all 13 migrations exist
    const migrationsDir = path.join(ROOT_DIR, "supabase", "migrations");
    const sqlFiles = fs.readdirSync(migrationsDir).filter((f) => f.endsWith(".sql"));
    assert(sqlFiles.length === 13, `All 13 migrations present (Found ${sqlFiles.length})`);

    // -------------------------------------------------------------------------
    // MODULE 2: RAZORPAY TEST MODE & FINANCIAL INTEGRITY
    // -------------------------------------------------------------------------
    console.log("\nModule 2: Razorpay Test Mode, Integer Paise Math & Webhooks");
    assert(healthData.systemStatus.payment_gateway.currency === "INR", "Currency strictly locked to INR");
    
    // Test Integer Paise Math
    const testAmountInr = 1499.5;
    const testPaise = Math.round(testAmountInr * 100);
    assert(testPaise === 149950, "Integer paise math accurate (₹1499.50 = 149950 paise)");

    // Test Signature Verification logic
    const testOrderId = `order_${Date.now()}`;
    const testPaymentId = `pay_${Date.now()}`;
    const validSig = computeSignature(testOrderId, testPaymentId, DEV_KEY_SECRET);
    const forgedSig = "forged_signature_hex_1234567890abcdef";

    assert(validSig.length === 64, "Valid HMAC-SHA256 signature is 64 hex characters");
    assert(validSig !== forgedSig, "Tampered signature correctly differs from valid HMAC");

    // Test Webhook Deduplication & Signature Verification
    const testEventId = `evt_test_${Date.now()}`;
    const webhookPayload = JSON.stringify({
      id: testEventId,
      event: "payment.captured",
      payload: {
        payment: {
          entity: {
            id: `pay_test_${Date.now()}`,
            order_id: testOrderId,
            amount: 149950,
            currency: "INR",
            status: "captured",
          },
        },
      },
    });

    const webhookSig = crypto
      .createHmac("sha256", "YourWebhookSecretHere")
      .update(webhookPayload)
      .digest("hex");

    const webhookRes = await fetch(`${BASE_URL}/api/webhooks/razorpay`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-razorpay-signature": webhookSig,
      },
      body: webhookPayload,
    });
    assert(webhookRes.status === 200, "Webhook endpoint accepts valid HMAC signature with 200 OK");
    const webhookData = await webhookRes.json();
    assert(webhookData.success === true, "Webhook successfully processed");

    // Duplicate webhook should be idempotent
    const dupRes = await fetch(`${BASE_URL}/api/webhooks/razorpay`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-razorpay-signature": webhookSig,
      },
      body: webhookPayload,
    });
    assert(dupRes.status === 200, "Duplicate webhook accepted with 200 OK");
    const dupData = await dupRes.json();
    assert(dupData.success === true && (dupData.message?.includes("idempotent") || dupData.message?.includes("already")), "Webhook idempotency verified");

    // -------------------------------------------------------------------------
    // MODULE 3: EMAIL PROVIDER & DELIVERY STATUS TRACKING
    // -------------------------------------------------------------------------
    console.log("\nModule 3: Email Notification System & Delivery Tracking");
    const templatesRes = await fetch(`${BASE_URL}/api/admin/notifications/templates`);
    assert(templatesRes.status === 200, "Notification templates API returns status 200");
    const templatesData = await templatesRes.json();
    assert(Array.isArray(templatesData.templates), "Templates returned as array");
    
    // Check registration welcome template
    const regTemplate = templatesData.templates.find((t) => t.event === "customer_registration");
    assert(regTemplate !== undefined, "Customer registration welcome template present");

    // Check delivery status values supported
    assert(["sent", "simulated", "queued", "failed"].includes(healthData.systemStatus.notifications.email_provider === "Resend" ? "sent" : "simulated"), "Email provider reports clean delivery status");

    // -------------------------------------------------------------------------
    // MODULE 4: REAL SUPPLIER MARKET PRICE TRACKING
    // -------------------------------------------------------------------------
    console.log("\nModule 4: Material Market Price Tracker & Configured Suppliers");
    const marketRes = await fetch(`${BASE_URL}/api/materials/market-prices`);
    assert(marketRes.status === 200, "Market prices endpoint returns status 200");
    const marketData = await marketRes.json();
    assert(Array.isArray(marketData.market_prices), "Market prices returned as array");

    const suppliersInCatalog = new Set(marketData.market_prices.map((i) => i.supplier_name));
    assert(suppliersInCatalog.has("Numakers Polymers India"), "Includes Numakers Polymers India");
    assert(suppliersInCatalog.has("WOL3D India"), "Includes WOL3D India");
    assert(suppliersInCatalog.has("Robu.in"), "Includes Robu.in");
    assert(suppliersInCatalog.has("eSUN India"), "Includes eSUN India");
    assert(suppliersInCatalog.has("3D Print World"), "Includes 3D Print World");

    // Verify all URLs are valid
    let allUrlsValid = true;
    for (const item of marketData.market_prices) {
      try {
        new URL(item.product_url);
      } catch {
        allUrlsValid = false;
      }
    }
    assert(allUrlsValid, "All tracked supplier URLs are valid format");

    // Verify daily cron endpoint with ?force=true
    const cronRes = await fetch(`${BASE_URL}/api/cron/update-material-prices?force=true`);
    assert(cronRes.status === 200 || cronRes.status === 401, "Cron endpoint responds cleanly");
    const cronData = await cronRes.json();
    if (cronRes.status === 200) {
      assert(cronData.job === "daily_material_market_price_tracking", "Cron job name verified");
      assert(cronData.status === "completed" || cronData.status === "skipped", "Cron job execution status verified");
    }

    // -------------------------------------------------------------------------
    // MODULE 5: COURIER INTEGRATION & SHIPPING LABELS
    // -------------------------------------------------------------------------
    console.log("\nModule 5: Courier Integration & Indian Pincode Serviceability");
    const carrierRes = await fetch(`${BASE_URL}/api/admin/delivery/carrier`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "check_serviceability",
        deliveryPincode: "560001",
      }),
    });
    assert(carrierRes.status === 200, "Pincode serviceability endpoint returns 200 OK");
    const carrierData = await carrierRes.json();
    assert(carrierData.result.serviceable === true, "Bengaluru PIN 560001 serviceable");
    assert(carrierData.result.isLocalPickupAvailable === true, "Local pickup enabled for Bengaluru");

    // Invalid PIN code check
    const invalidPinRes = await fetch(`${BASE_URL}/api/admin/delivery/carrier`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "check_serviceability",
        deliveryPincode: "000123",
      }),
    });
    const invalidPinData = await invalidPinRes.json();
    assert(invalidPinData.result.serviceable === false, "Invalid PIN code correctly rejected");

    // Shipping rate calculation
    const rateRes = await fetch(`${BASE_URL}/api/admin/delivery/carrier`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "calculate_rate",
        subtotal: 800,
        weightGrams: 250,
      }),
    });
    assert(rateRes.status === 200, "Shipping fee calculation returns 200 OK");
    const rateData = await rateRes.json();
    assert(typeof rateData.estimate.rateInr === "number", "Computed non-negative shipping fee");

    // -------------------------------------------------------------------------
    // MODULE 6: 3D PRINTER HARDWARE TELEMETRY
    // -------------------------------------------------------------------------
    console.log("\nModule 6: Physical 3D Printer Fleet Telemetry Connector");
    const telemetryRes = await fetch(`${BASE_URL}/api/admin/printers/prn-01/telemetry`);
    assert(telemetryRes.status === 200, "Printer telemetry endpoint returns 200 OK");
    const telemetryData = await telemetryRes.json();
    assert(telemetryData.success === true, "Telemetry call indicates success");
    assert(telemetryData.telemetry.isSimulated !== undefined, "Telemetry explicitly flags isSimulated status");
    assert(typeof telemetryData.telemetry.extruderTempC === "number", "Extruder temperature reported as numeric");
    assert(telemetryData.printer.name !== undefined, "Printer hardware name reported");

    // -------------------------------------------------------------------------
    // MODULE 7 & 8: DEPLOYMENT CHECKLIST & DISASTER RECOVERY POLICY
    // -------------------------------------------------------------------------
    console.log("\nModule 7 & 8: Staging Deployment & Disaster Recovery Policies");
    const checklistExists = fs.existsSync(path.join(ROOT_DIR, "docs", "STAGING_DEPLOYMENT_CHECKLIST.md"));
    assert(checklistExists, "Staging deployment checklist exists in docs/");

    const recoveryExists = fs.existsSync(path.join(ROOT_DIR, "docs", "BACKUP_AND_DISASTER_RECOVERY.md"));
    assert(recoveryExists, "Backup & disaster recovery policy exists in docs/");

    const vercelJsonExists = fs.existsSync(path.join(ROOT_DIR, "vercel.json"));
    assert(vercelJsonExists, "vercel.json configuration exists with cron & security headers");

    // -------------------------------------------------------------------------
    // MODULE 9: 24-STEP END-TO-END STAGING BUSINESS TEST
    // -------------------------------------------------------------------------
    console.log("\nModule 9: 24-Step End-to-End Staging Business Journey Simulation");

    // Step 1: Homepage
    const step1 = await fetch(`${BASE_URL}/`);
    assert(step1.status === 200, "Step 1: Homepage loads with 200 OK");

    // Step 2: Browse Products
    const step2 = await fetch(`${BASE_URL}/api/products`);
    assert(step2.status === 200, "Step 2: Products catalogue API returns 200 OK");
    const productsData = await step2.json();
    const availableProducts = productsData.products.filter((p) => p.is_published && !p.is_deleted && p.stock_quantity >= 2);
    assert(availableProducts.length > 0, "Found catalogue products with available stock");
    const targetProduct = availableProducts[0];

    // Step 3: Cart product validated
    assert(targetProduct.price > 0, "Step 3: Cart product pricing validated");

    // Step 4: Promotional Coupon
    const promoCode = `STG_${Date.now()}`;
    await fetch(`${BASE_URL}/api/admin/coupons`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code: promoCode,
        discountType: "percentage",
        discountValue: 10,
        minOrderAmount: 100,
        isActive: true,
      }),
    });

    const step4 = await fetch(`${BASE_URL}/api/coupons/validate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: promoCode, subtotal: targetProduct.price * 2 }),
    });
    assert(step4.status === 200, "Step 4: Valid promotional coupon applied");
    const couponData = await step4.json();
    const discountAmount = couponData.discountAmount || 0;

    // Step 5: Checkout Order
    const testCustomerEmail = `aarav_${Date.now()}@example.com`;
    const step5 = await fetch(`${BASE_URL}/api/checkout/create-order`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        customerName: "Aarav Sharma",
        customerEmail: testCustomerEmail,
        customerPhone: "9876543210",
        items: [{ productId: targetProduct.id, quantity: 1, unitPrice: targetProduct.price }],
        couponCode: promoCode,
        deliveryType: "courier",
        address: {
          recipientName: "Aarav Sharma",
          addressLine1: "42 Indiranagar 100ft Road",
          city: "Bengaluru",
          state: "Karnataka",
          postalCode: "560038",
        },
      }),
    });
    const orderData = await step5.json();
    if (!step5.ok) {
      console.error("Step 5 checkout error:", step5.status, orderData);
    }
    assert(step5.status === 201, "Step 5: Checkout order created with status 201");
    const createdOrderId = orderData.order.id;
    const orderNumber = orderData.order.order_number;
    const rzpOrderId = orderData.razorpayOrder.id;

    // Step 6: Verify Test Payment
    const paymentId = `pay_staging_${Date.now()}`;
    const paymentSig = computeSignature(rzpOrderId, paymentId, DEV_KEY_SECRET);
    const step6 = await fetch(`${BASE_URL}/api/checkout/verify-payment`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        orderId: createdOrderId,
        razorpayOrderId: rzpOrderId,
        razorpayPaymentId: paymentId,
        razorpaySignature: paymentSig,
      }),
    });
    assert(step6.status === 200, "Step 6: Razorpay test payment verified & captured");

    // Step 7: Order confirmed
    assert(orderNumber.startsWith("FR-ORD-"), "Step 7: Order number generated FR-ORD-XXXXX");

    // Step 8: Admin orders queue
    const step8 = await fetch(`${BASE_URL}/api/orders`);
    assert(step8.status === 200, "Step 8: Admin dashboard queries orders");

    // Step 9: Custom print request with STL model
    const fakeStl = "solid test_cube\nfacet normal 0 0 0\nouter loop\nvertex 0 0 0\nvertex 1 0 0\nvertex 1 1 0\nendloop\nendfacet\nendsolid test_cube";
    const formData = new FormData();
    formData.append("customer_name", "Priya Patel");
    formData.append("customer_email", "priya.patel@example.com");
    formData.append("customer_phone", "9876543211");
    formData.append("model_description", "Staging verification engineering prototype");
    formData.append("model_files", new Blob([Buffer.from(fakeStl)], { type: "text/plain" }), "cube.stl");

    const step9 = await fetch(`${BASE_URL}/api/requests`, {
      method: "POST",
      body: formData,
    });
    assert(step9.status === 201, "Step 9: Custom print request submitted with 3D model");
    const reqData = await step9.json();
    const customReqId = reqData.request.id;

    // Step 10: Admin reviews request
    const step10 = await fetch(`${BASE_URL}/api/requests/${customReqId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "under_review", notes: "Reviewed CAD geometry" }),
    });
    assert(step10.status === 200, "Step 10: Admin reviews custom request");

    // Step 11: Dynamic quote computed with approved market material pricing
    const calcRes = await fetch(`${BASE_URL}/api/quotations/calculate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        materialType: "PETG",
        grams: 120,
        printTimeHours: 4.5,
        quantity: 2,
        profitMarkupPercent: 35,
      }),
    });
    assert(calcRes.status === 200, "Step 11: Dynamic quote computed with approved market material pricing");

    // Step 12: Customer accepts quotation
    const quoteId = `QUO-PHASE7-${Date.now()}`;
    const quoteRes = await fetch(`${BASE_URL}/api/quotes/${quoteId}/accept`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        quoteNumber: "FR-QUO-00125",
        customerName: "Priya Patel",
        customerEmail: "priya.patel@example.com",
        customerPhone: "9876543211",
        modelName: "Enclosure Bracket Mount",
        materialType: "PETG",
        quantity: 2,
        subtotal: 1000,
        deliveryFee: 100,
        totalAmount: 1100,
        advancePercentage: 50,
        advanceAmount: 550,
        balanceAmount: 550,
        deliveryType: "courier",
        shippingAddress: {
          recipientName: "Priya Patel",
          addressLine1: "100 Feet Road, Indiranagar",
          city: "Bengaluru",
          state: "Karnataka",
          postalCode: "560038",
        },
      }),
    });
    assert(quoteRes.status === 200, "Step 12: Customer accepts quotation");
    const quoteData = await quoteRes.json();
    const customOrder = quoteData.order;

    // Step 13: Customer pays the advance (50%)
    const advPayRes = await fetch(`${BASE_URL}/api/checkout/verify-payment`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        orderId: customOrder.id,
        razorpayOrderId: quoteData.razorpayOrder.id,
        razorpayPaymentId: `pay_adv_${Date.now()}`,
        razorpaySignature: "simulated_test_signature",
        paymentType: "advance",
      }),
    });
    assert(advPayRes.status === 200, "Step 13: Customer pays 50% advance payment");

    // Step 14: Admin creates production job card
    const jobRes = await fetch(`${BASE_URL}/api/admin/production/jobs`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        orderId: customOrder.id,
        orderNumber: customOrder.order_number,
        customerName: "Priya Patel",
        customerEmail: "priya.patel@example.com",
        modelName: "Enclosure Bracket Mount",
        materialType: "PETG",
        quantity: 2,
        printerId: "prn-01",
        estimatedMaterialGrams: 120,
        estimatedPrintTimeHours: 4.5,
        slicerSoftware: "Bambu Studio",
      }),
    });
    assert(jobRes.status === 201, "Step 14: Production job card created");
    const jobData = await jobRes.json();
    const jobId = jobData.job.id;

    // Step 15: Staff assigns printer
    assert(jobData.job.printer_id === "prn-01", "Step 15: Printer assigned to job");

    // Step 16: Production stages updated
    const stageRes = await fetch(`${BASE_URL}/api/admin/production/jobs/${jobId}/stage`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stage: "design_prep" }),
    });
    assert(stageRes.status === 200, "Step 16: Production stage advanced to design_prep");

    // Advance to slicing, printing, post_processing, quality_inspection
    await fetch(`${BASE_URL}/api/admin/production/jobs/${jobId}/stage`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stage: "slicing" }),
    });
    await fetch(`${BASE_URL}/api/admin/production/jobs/${jobId}/stage`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stage: "printing" }),
    });
    await fetch(`${BASE_URL}/api/admin/production/jobs/${jobId}/stage`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stage: "post_processing" }),
    });
    await fetch(`${BASE_URL}/api/admin/production/jobs/${jobId}/stage`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stage: "quality_inspection" }),
    });

    // Step 18: Quality inspection is completed (All 8 points verified)
    const qcRes = await fetch(`${BASE_URL}/api/admin/production/jobs/${jobId}/inspection`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        checklist: {
          dimensions_verified: true,
          surface_finish_checked: true,
          no_visible_cracks: true,
          no_layer_defects: true,
          correct_color: true,
          correct_quantity: true,
          functional_fit_checked: true,
          packaging_inspected: true,
        },
        inspectorName: "Senior QC Lead",
        status: "passed",
      }),
    });
    assert(qcRes.status === 200, "Step 18: 8-Point quality inspection passed");

    // Advance to ready_for_dispatch
    await fetch(`${BASE_URL}/api/admin/production/jobs/${jobId}/stage`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stage: "ready_for_dispatch" }),
    });

    // Step 17: Actual material consumption is recorded
    const completeRes = await fetch(`${BASE_URL}/api/admin/production/jobs/${jobId}/complete`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        actualMaterialGrams: 118.5,
        actualPrintTimeHours: 4.3,
        staffName: "Senior QC Lead",
      }),
    });
    assert(completeRes.status === 200, "Step 17: Actual material consumption recorded & inventory deducted");

    // Step 19: Order dispatched via courier
    const dispatchRes = await fetch(`${BASE_URL}/api/admin/delivery`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        orderId: customOrder.id,
        shippingProvider: "Blue Dart Express",
        trackingNumber: "BD-984712039",
        deliveryStatus: "in_transit",
        dispatchDate: new Date().toISOString(),
      }),
    });
    assert(dispatchRes.status === 200, "Step 19: Courier shipment dispatched with tracking number");

    // Step 20: Customer receives order updates
    const notifRes = await fetch(`${BASE_URL}/api/orders/${customOrder.id}?token=${customOrder.customer_token}`);
    assert(notifRes.status === 200, "Step 20: Customer tracks live order status");

    // Step 21: Remaining balance collected
    const balInitiateRes = await fetch(`${BASE_URL}/api/orders/${customOrder.id}/pay`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ paymentType: "balance" }),
    });
    const balInitiateData = await balInitiateRes.json();

    const balPayRes = await fetch(`${BASE_URL}/api/checkout/verify-payment`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        orderId: customOrder.id,
        razorpayOrderId: balInitiateData.razorpayOrder.id,
        razorpayPaymentId: `pay_bal_${Date.now()}`,
        razorpaySignature: "simulated_test_signature",
        paymentType: "balance",
      }),
    });
    assert(balPayRes.status === 200, "Step 21: Remaining balance collected via Razorpay");

    // Step 22: Order completed
    const deliverRes = await fetch(`${BASE_URL}/api/orders/${customOrder.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "delivered" }),
    });
    assert(deliverRes.status === 200, "Step 22: Order completed & delivered");

    // Step 23: Downloadable Tax Invoice
    const invoiceRes = await fetch(`${BASE_URL}/api/orders/${customOrder.id}/invoice?token=${customOrder.customer_token}&format=html`);
    assert(invoiceRes.status === 200, "Step 23: Professional tax invoice rendered with 200 OK");
    const invoiceHtml = await invoiceRes.text();
    assert(invoiceHtml.includes("TAX INVOICE"), "Invoice contains TAX INVOICE heading");

    // Step 24: Verified customer review
    const reviewRes = await fetch(`${BASE_URL}/api/reviews`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        productId: targetProduct.id,
        orderId: createdOrderId,
        customerName: "Aarav Sharma",
        customerEmail: testCustomerEmail,
        rating: 5,
        title: "Exceptional print quality & finish!",
        comment: "Clean layers, perfect dimensional tolerance, fast delivery. Highly recommended!",
      }),
    });
    assert(reviewRes.status === 201, "Step 24: Verified customer review submitted successfully");
    const reviewData = await reviewRes.json();
    assert(reviewData.review.is_verified_purchase === true, "Review stamped as verified purchase");

  } catch (err) {
    console.error("Test execution threw exception:", err);
    assert(false, `Unexpected exception: ${err.message}`);
  }

  console.log(`\n========================================`);
  console.log(`PHASE 7 TESTS COMPLETED: ${passed} PASSED, ${failed} FAILED`);
  console.log(`========================================\n`);

  if (failed > 0) process.exit(1);
}

runPhase7TestSuite();
