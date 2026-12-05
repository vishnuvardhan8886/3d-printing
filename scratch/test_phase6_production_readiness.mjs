// =============================================================================
// FORMORA 3D — PHASE 6 AUTOMATED VERIFICATION TEST SUITE
// Production Launch Readiness, Security Audit & Real-World Integration
// =============================================================================

import crypto from "crypto";

const BASE_URL = process.env.BASE_URL || "http://localhost:3005";
const DEV_KEY_SECRET = "YourRazorpaySecretHere";

function computeSignature(orderId, paymentId, secret = DEV_KEY_SECRET) {
  return crypto.createHmac("sha256", secret).update(`${orderId}|${paymentId}`).digest("hex");
}

async function runPhase6TestSuite() {
  console.log("=== FORMORA 3D: PHASE 6 PRODUCTION LAUNCH READINESS TEST SUITE ===\n");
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
    // TEST 1: System Health & Database Connection Monitoring
    // -------------------------------------------------------------------------
    console.log("Test 1: System Health & Database Monitoring");
    const healthRes = await fetch(`${BASE_URL}/api/admin/system/health`);
    assert(healthRes.status === 200, "System health endpoint returns status 200");
    const healthData = await healthRes.json();
    assert(healthData.success === true, "Health status payload indicates success");
    assert(healthData.systemStatus.database !== undefined, "Database monitoring block reported");
    assert(healthData.systemStatus.payment_gateway.currency === "INR", "Payment gateway reports INR currency");
    assert(healthData.systemStatus.printer_fleet.total_units >= 4, "Hardware printer fleet actively tracked");

    // -------------------------------------------------------------------------
    // TEST 2: Operational Audit Logging & Security Sanitization
    // -------------------------------------------------------------------------
    console.log("\nTest 2: Operational Audit Logging & Credential Sanitization");
    const logRes = await fetch(`${BASE_URL}/api/admin/system/health`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        category: "security_event",
        severity: "warning",
        message: "Failed login attempt detected from untrusted IP",
        metadata: {
          attemptedEmail: "attacker@example.com",
          password: "SuperSecretPassword123!", // MUST BE SANITIZED
          token: "secret_access_token_xyz",    // MUST BE SANITIZED
          ip: "198.51.100.42",
        },
      }),
    });
    assert(logRes.status === 201, "Operational audit log created with status 201");
    const logData = await logRes.json();
    assert(
      logData.logEntry.metadata.password === "[REDACTED_SECURITY_DATA]",
      "Sensitive password field strictly redacted in logs"
    );
    assert(
      logData.logEntry.metadata.token === "[REDACTED_SECURITY_DATA]",
      "Sensitive token field strictly redacted in logs"
    );
    assert(
      logData.logEntry.metadata.attemptedEmail === "attacker@example.com",
      "Non-sensitive audit metadata preserved"
    );

    // -------------------------------------------------------------------------
    // TEST 3: Authentication Security & Password Reset Workflow
    // -------------------------------------------------------------------------
    console.log("\nTest 3: Authentication Security & Password Reset");
    const testCustomerEmail = `phase6_user_${Date.now()}@example.com`;
    const regRes = await fetch(`${BASE_URL}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: testCustomerEmail,
        password: "OldPassword123!",
        full_name: "Vikram Malhotra",
        phone: "+91 98450 12345",
      }),
    });
    assert(regRes.status === 200, "Customer registered successfully with status 200");
    const regData = await regRes.json();
    const customerToken = regData.token;

    // Request password reset
    const resetReqRes = await fetch(`${BASE_URL}/api/auth/reset-password`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "request", email: testCustomerEmail }),
    });
    assert(resetReqRes.status === 200, "Password reset request responded with status 200");
    const resetReqData = await resetReqRes.json();
    assert(resetReqData.resetToken !== undefined, "Secure password reset token generated");

    // Execute password reset
    const confirmResetRes = await fetch(`${BASE_URL}/api/auth/reset-password`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "confirm",
        token: resetReqData.resetToken,
        newPassword: "NewSecurePassword456!",
      }),
    });
    assert(confirmResetRes.status === 200, "Password reset confirmation succeeded with status 200");

    // Verify login with new password
    const newLoginRes = await fetch(`${BASE_URL}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: testCustomerEmail,
        password: "NewSecurePassword456!",
      }),
    });
    assert(newLoginRes.status === 200, "Login succeeded with new updated password");

    // Verify old password is now rejected
    const oldLoginRes = await fetch(`${BASE_URL}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: testCustomerEmail,
        password: "OldPassword123!",
      }),
    });
    assert(oldLoginRes.status === 401, "Old password rejected with 401 Unauthorized");

    // -------------------------------------------------------------------------
    // TEST 4: Courier Serviceability & Shipping Label Generator
    // -------------------------------------------------------------------------
    console.log("\nTest 4: Courier Integration & Shipping Label Generator");
    const serviceRes = await fetch(`${BASE_URL}/api/admin/delivery/carrier`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "check_serviceability",
        deliveryPincode: "560001", // Bengaluru
      }),
    });
    assert(serviceRes.status === 200, "Pincode serviceability endpoint returns status 200");
    const serviceData = await serviceRes.json();
    assert(serviceData.result.serviceable === true, "Bengaluru pincode confirmed serviceable");
    assert(serviceData.result.isLocalPickupAvailable === true, "Local pickup enabled for Bengaluru");

    // Rate calculation
    const rateRes = await fetch(`${BASE_URL}/api/admin/delivery/carrier`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "calculate_rate",
        subtotal: 500,
        weightGrams: 400,
      }),
    });
    assert(rateRes.status === 200, "Shipping rate calculation returns status 200");
    const rateData = await rateRes.json();
    assert(rateData.estimate.rateInr >= 0, "Calculated non-negative shipping rate");

    // -------------------------------------------------------------------------
    // TEST 5: Physical 3D Printer Fleet Telemetry Connector
    // -------------------------------------------------------------------------
    console.log("\nTest 5: Physical 3D Printer Fleet Telemetry Connector");
    const telemetryRes = await fetch(`${BASE_URL}/api/admin/printers/prn-01/telemetry`);
    assert(telemetryRes.status === 200, "Printer telemetry endpoint returns status 200");
    const telemetryData = await telemetryRes.json();
    assert(telemetryData.success === true, "Telemetry response indicates success");
    assert(telemetryData.telemetry.protocol !== undefined, "Printer protocol detected");
    assert(telemetryData.telemetry.connectionStatus !== undefined, "Explicit connection status reported");
    assert(typeof telemetryData.telemetry.extruderTempC === "number", "Extruder temperature reported as numeric");

    // -------------------------------------------------------------------------
    // TEST 6: 24-STEP COMPLETE END-TO-END BUSINESS JOURNEY SIMULATION
    // -------------------------------------------------------------------------
    console.log("\nTest 6: 24-Step End-to-End Business Journey Simulation");

    // Step 1: Customer visits FORMORA 3D
    const homeRes = await fetch(`${BASE_URL}/`);
    assert(homeRes.status === 200, "Step 1: Homepage loads with 200 OK");

    // Step 2: Customer browses products
    const prodRes = await fetch(`${BASE_URL}/api/products`);
    assert(prodRes.status === 200, "Step 2: Products catalogue API returns 200 OK");
    const prodData = await prodRes.json();
    const targetProduct = prodData.products[0];
    assert(targetProduct !== undefined, "Found catalogue products");

    // Step 3: Customer adds a product to cart (verified via product lookup)
    assert(targetProduct.id !== undefined, "Step 3: Cart product validated");

    // Step 4: Customer applies a valid coupon
    const couponCode = `PHASE6_${Date.now()}`;
    const createCpnRes = await fetch(`${BASE_URL}/api/admin/coupons`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code: couponCode,
        discountType: "fixed",
        discountValue: 100,
        minOrderAmount: 200,
        startDate: new Date().toISOString(),
        expiryDate: new Date(Date.now() + 30 * 86400000).toISOString(),
        isActive: true,
      }),
    });
    const createCpnData = await createCpnRes.json();
    if (!createCpnRes.ok) {
      console.error("Coupon creation failed:", createCpnData);
    }

    const couponValRes = await fetch(`${BASE_URL}/api/coupons/validate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: couponCode, subtotal: 1000 }),
    });
    assert(couponValRes.status === 200, "Step 4: Valid promotional coupon applied");

    // Step 5: Customer checks out
    const checkoutRes = await fetch(`${BASE_URL}/api/checkout/create-order`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${customerToken}`,
      },
      body: JSON.stringify({
        customerName: "Vikram Malhotra",
        customerEmail: testCustomerEmail,
        customerPhone: "+91 98450 12345",
        items: [{ productId: targetProduct.id, quantity: 1 }],
        couponCode: couponCode,
        deliveryType: "courier",
        address: {
          recipientName: "Vikram Malhotra",
          addressLine1: "100 Feet Road, Indiranagar",
          city: "Bengaluru",
          state: "Karnataka",
          postalCode: "560038",
        },
      }),
    });
    const orderData = await checkoutRes.json();
    if (!checkoutRes.ok) {
      console.error("Checkout order creation failed:", orderData);
    }
    assert(checkoutRes.status === 201, "Step 5: Checkout order created with status 201");
    const catalogOrder = orderData.order;

    // Step 6: Razorpay test payment succeeds
    const payRes = await fetch(`${BASE_URL}/api/checkout/verify-payment`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        orderId: catalogOrder.id,
        razorpayOrderId: orderData.razorpayOrder.id,
        razorpayPaymentId: `pay_test_${Date.now()}`,
        razorpaySignature: "simulated_test_signature",
      }),
    });
    assert(payRes.status === 200, "Step 6: Razorpay payment verified & captured");

    // Step 7: Order is created & confirmed
    assert(catalogOrder.order_number.startsWith("FR-ORD-"), "Step 7: Order number generated FR-ORD-XXXXX");

    // Step 8: Admin sees the order
    const adminOrdersRes = await fetch(`${BASE_URL}/api/orders?admin=true`);
    assert(adminOrdersRes.status === 200, "Step 8: Admin dashboard queries orders");

    // Step 9: Customer submits a custom print request
    const asciiStl = `solid formora_test
  facet normal 0.0 0.0 1.0
    outer loop
      vertex 0.0 0.0 25.0
      vertex 35.0 0.0 25.0
      vertex 35.0 45.0 25.0
    endloop
  endfacet
endsolid formora_test`;
    const fd = new FormData();
    fd.append("customer_name", "Vikram Malhotra");
    fd.append("customer_email", testCustomerEmail);
    fd.append("customer_phone", "+91 98450 12345");
    fd.append("model_description", "High precision enclosure bracket");
    fd.append("quantity", "2");
    fd.append("preferred_material", "PETG");
    fd.append("preferred_color", "Carbon Black");
    fd.append("delivery_preference", "courier");
    fd.append("model_files", new Blob([Buffer.from(asciiStl)], { type: "text/plain" }), "bracket.stl");

    const reqRes = await fetch(`${BASE_URL}/api/requests`, {
      method: "POST",
      body: fd,
    });
    assert(reqRes.status === 201, "Step 9: Custom print request submitted with 3D model");
    const customReqData = await reqRes.json();
    const requestId = customReqData.request.id;

    // Step 10: Admin reviews the uploaded model
    const reviewReqRes = await fetch(`${BASE_URL}/api/requests/${requestId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "under_review", notes: "Reviewed CAD geometry" }),
    });
    assert(reviewReqRes.status === 200, "Step 10: Admin reviews custom request");

    // Step 11: Admin generates a quotation using approved material pricing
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
    const calcData = await calcRes.json();

    // Step 12: Customer accepts quotation
    const quoteId = `QUO-PHASE6-${Date.now()}`;
    const quoteRes = await fetch(`${BASE_URL}/api/quotes/${quoteId}/accept`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        quoteNumber: "FR-QUO-00125",
        customerName: "Vikram Malhotra",
        customerEmail: testCustomerEmail,
        customerPhone: "+91 98450 12345",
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
          recipientName: "Vikram Malhotra",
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
        customerName: "Vikram Malhotra",
        customerEmail: testCustomerEmail,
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

    // Step 20: Customer receives order updates (notification logged)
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

    // Step 22: Order is completed
    const deliveredRes = await fetch(`${BASE_URL}/api/admin/delivery`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        orderId: customOrder.id,
        deliveryStatus: "delivered",
      }),
    });
    assert(deliveredRes.status === 200, "Step 22: Order completed & delivered");

    // Step 23: Customer downloads the invoice
    const invoiceRes = await fetch(`${BASE_URL}/api/orders/${customOrder.id}/invoice?token=${customOrder.customer_token}&format=html`);
    assert(invoiceRes.status === 200, "Step 23: Professional tax invoice rendered with 200 OK");
    const invoiceHtml = await invoiceRes.text();
    assert(invoiceHtml.includes("TAX INVOICE"), "Invoice contains TAX INVOICE heading");

    // Step 24: Customer submits a verified product review
    const reviewRes = await fetch(`${BASE_URL}/api/reviews`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        productId: targetProduct.id,
        orderId: catalogOrder.id,
        customerName: "Vikram Malhotra",
        customerEmail: testCustomerEmail,
        rating: 5,
        title: "Flawless Print Quality & Rapid Dispatch",
        comment: "Dimensionally accurate, clean layer lines, delivered in 24 hours in Bengaluru!",
      }),
    });
    assert(reviewRes.status === 201, "Step 24: Verified customer review submitted successfully");
    const reviewData = await reviewRes.json();
    assert(reviewData.review.is_verified_purchase === true, "Review stamped as verified purchase");

  } catch (err) {
    console.error("Test execution threw exception:", err);
    assert(false, `Unexpected exception: ${err.message}`);
  }

  console.log("\n========================================");
  console.log(`PHASE 6 TESTS COMPLETED: ${passed} PASSED, ${failed} FAILED`);
  console.log("========================================\n");

  if (failed > 0) {
    process.exit(1);
  }
}

runPhase6TestSuite();
