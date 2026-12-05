/**
 * scratch/test_razorpay_test_mode.mjs
 * Comprehensive automated QA suite for FORMORA 3D Razorpay Test Mode & Simulation Mode.
 */

import crypto from "crypto";

const BASE_URL = process.env.BASE_URL || "http://localhost:3005";
let totalAssertions = 0;
let passedAssertions = 0;

function assert(condition, message) {
  totalAssertions++;
  if (!condition) {
    console.error(`❌ FAIL: ${message}`);
    throw new Error(`Assertion failed: ${message}`);
  }
  passedAssertions++;
  console.log(`  ✓ ${message}`);
}

async function runTests() {
  console.log("=====================================================================");
  console.log("FORMORA 3D — RAZORPAY TEST MODE & SAFETY SUITE");
  console.log(`Target: ${BASE_URL}`);
  console.log("=====================================================================\n");

  // ---------------------------------------------------------------------------
  // TEST 1: Gateway Status API (Unconfigured state)
  // ---------------------------------------------------------------------------
  console.log("Test 1: Query Gateway Status API");
  const statusRes = await fetch(`${BASE_URL}/api/checkout/gateway-status`);
  assert(statusRes.ok, "GET /api/checkout/gateway-status returned HTTP 200");
  const statusData = await statusRes.json();
  assert(statusData.success === true, "Gateway status response has success: true");
  assert(typeof statusData.mode === "string", "Gateway mode is reported");
  assert(statusData.isLiveBlocked === false, "Live payments are not active");
  assert(statusData.instructions && statusData.instructions.step1, "Instructions provided for owner setup");
  assert(statusData.testInstruments && statusData.testInstruments.cards.length > 0, "Test cards provided for sandbox QA");

  // ---------------------------------------------------------------------------
  // TEST 2: Fetch Products to get a valid approved product for checkout
  // ---------------------------------------------------------------------------
  console.log("\nTest 2: Fetch Approved Products for Checkout");
  const prodRes = await fetch(`${BASE_URL}/api/products`);
  assert(prodRes.ok, "GET /api/products returned HTTP 200");
  const prodData = await prodRes.json();
  const products = prodData.products || prodData;
  const availableProduct = products.find((p) => p.is_published && p.stock_quantity > 0);
  assert(Boolean(availableProduct), `Found published product with stock: ${availableProduct?.name} (Stock: ${availableProduct?.stock_quantity})`);

  // ---------------------------------------------------------------------------
  // TEST 3: Create Order in Razorpay Test Mode when Keys are Unconfigured
  // Should fail cleanly with setupRequired: true rather than silently faking gateway
  // ---------------------------------------------------------------------------
  console.log("\nTest 3: Reject Unconfigured Razorpay Test Mode");
  const unconfiguredTestRes = await fetch(`${BASE_URL}/api/checkout/create-order`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      customerName: "Rohan Verma",
      customerEmail: "rohan@example.com",
      customerPhone: "9876543210",
      items: [{ productId: availableProduct.id, quantity: 1, color: "Matte Black" }],
      deliveryType: "pickup",
      paymentMode: "razorpay_test",
    }),
  });
  // Since keys are not configured in this test run, it should return 400 with setupRequired: true
  const unconfiguredTestData = await unconfiguredTestRes.json();
  if (!statusData.isTestConfigured) {
    assert(unconfiguredTestRes.status === 400, "Server returned 400 when test keys are missing");
    assert(unconfiguredTestData.setupRequired === true, "Response indicated setupRequired: true");
    assert(unconfiguredTestData.error.includes("Razorpay Test Mode is not configured"), "Error explains how to configure test keys");
  } else {
    assert(unconfiguredTestRes.status === 201, "Server created test order when keys are configured");
    if (unconfiguredTestData.order?.id) {
      await fetch(`${BASE_URL}/api/orders/${unconfiguredTestData.order.id}/cancel`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: "Clean up test order", actor: "test_suite" }),
      });
    }
  }

  // ---------------------------------------------------------------------------
  // TEST 4: Create Order in Simulation Mode
  // ---------------------------------------------------------------------------
  console.log("\nTest 4: Create Order in Offline Simulation Mode");
  const initialStock = availableProduct.stock_quantity;
  const simOrderRes = await fetch(`${BASE_URL}/api/checkout/create-order`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      customerName: "Ananya Iyer",
      customerEmail: "ananya@example.com",
      customerPhone: "9123456780",
      items: [{ productId: availableProduct.id, quantity: 1, color: "Matte Black" }],
      deliveryType: "courier",
      address: {
        addressLine1: "42 Indiranagar 100ft Road",
        city: "Bengaluru",
        postalCode: "560038",
      },
      paymentMode: "simulation",
    }),
  });
  assert(simOrderRes.status === 201, "POST /api/checkout/create-order returned HTTP 201");
  const simOrderData = await simOrderRes.json();
  assert(simOrderData.success === true, "Order created successfully in simulation mode");
  const order1 = simOrderData.order;
  const rzpOrder1 = simOrderData.razorpayOrder;
  assert(order1.status === "payment_pending", "Order status is initially payment_pending");
  assert(order1.payment_status === "unpaid", "Payment status is initially unpaid");
  assert(Boolean(rzpOrder1.id), `Generated Order ID: ${rzpOrder1.id}`);
  assert(rzpOrder1.amount > 0, `Amount in paise is positive: ${rzpOrder1.amount}`);

  // ---------------------------------------------------------------------------
  // TEST 5: Verify Payment Failure Recording & Stock Preservation
  // ---------------------------------------------------------------------------
  console.log("\nTest 5: Record Payment Failure via Gateway Callback");
  const failRes = await fetch(`${BASE_URL}/api/checkout/record-failure`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      orderId: order1.id,
      razorpayOrderId: rzpOrder1.id,
      razorpayPaymentId: "pay_test_declined_123",
      errorCode: "BAD_REQUEST_ERROR",
      errorDescription: "Test card declined by sandbox bank",
    }),
  });
  assert(failRes.ok, "POST /api/checkout/record-failure returned HTTP 200");
  const failData = await failRes.json();
  assert(failData.success === true, "Failure recorded successfully");
  assert(failData.order.payment_status === "unpaid", "Order remains unpaid after card decline");
  assert(failData.payment.status === "failed", "Payment record has status: failed");
  assert(failData.payment.error_code === "BAD_REQUEST_ERROR", "Payment record contains error code");

  // Verify order status history logged the failed payment
  const historyHasFailure = failData.order.status_history?.some((h) =>
    h.notes.includes("Payment attempt failed")
  );
  assert(Boolean(historyHasFailure), "Order status history contains failed payment audit note");

  // ---------------------------------------------------------------------------
  // TEST 6: Customer Cancellation Releases Reserved Stock
  // ---------------------------------------------------------------------------
  console.log("\nTest 6: Cancel Order & Verify Stock Restoration");
  const cancelRes = await fetch(`${BASE_URL}/api/orders/${order1.id}/cancel`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      reason: "Customer cancelled payment checkout",
      actor: "customer_checkout",
    }),
  });
  assert(cancelRes.ok, "POST /api/orders/[id]/cancel returned HTTP 200");
  const cancelData = await cancelRes.json();
  assert(cancelData.order.status === "cancelled", "Order marked cancelled");

  // Verify product stock is restored
  const prodCheckRes = await fetch(`${BASE_URL}/api/products`);
  const prodCheckData = await prodCheckRes.json();
  const checkedProducts = prodCheckData.products || prodCheckData;
  const recheckedProduct = checkedProducts.find((p) => p.id === availableProduct.id);
  assert(
    recheckedProduct.stock_quantity === initialStock,
    `Stock restored to initial level: ${recheckedProduct.stock_quantity} === ${initialStock}`
  );

  // ---------------------------------------------------------------------------
  // TEST 7: Full Successful Payment Verification Cycle
  // ---------------------------------------------------------------------------
  console.log("\nTest 7: Full Successful Payment Verification Cycle");
  const order2Res = await fetch(`${BASE_URL}/api/checkout/create-order`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      customerName: "Vikram Singhania",
      customerEmail: "vikram@example.com",
      customerPhone: "9988776655",
      items: [{ productId: availableProduct.id, quantity: 1, color: "Matte Black" }],
      deliveryType: "courier",
      address: {
        addressLine1: "15 Residency Road",
        city: "Bengaluru",
        postalCode: "560025",
      },
      paymentMode: "simulation",
    }),
  });
  assert(order2Res.status === 201, "Second order created successfully");
  const order2Data = await order2Res.json();
  const order2 = order2Data.order;
  const rzpOrder2 = order2Data.razorpayOrder;

  // Verify successful payment with simulated signature
  const verifyRes = await fetch(`${BASE_URL}/api/checkout/verify-payment`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      orderId: order2.id,
      razorpayOrderId: rzpOrder2.id,
      razorpayPaymentId: `pay_test_success_${Date.now()}`,
      razorpaySignature: "simulated_test_signature",
      paymentType: "full",
    }),
  });
  assert(verifyRes.ok, "POST /api/checkout/verify-payment returned HTTP 200");
  const verifyData = await verifyRes.json();
  assert(verifyData.success === true, "Payment verification succeeded");
  assert(verifyData.order.payment_status === "fully_paid", "Order payment_status is fully_paid");
  assert(verifyData.order.status === "queued_for_production", "Order progressed to queued_for_production");
  assert(verifyData.order.amount_paid === order2.total_amount, "Amount paid matches order total");
  assert(verifyData.order.balance_due === 0, "Balance due is 0");

  // ---------------------------------------------------------------------------
  // TEST 8: Tampered Signature Rejection & Security Audit
  // ---------------------------------------------------------------------------
  console.log("\nTest 8: Tampered Signature Rejection (Security Defense)");
  const order3Res = await fetch(`${BASE_URL}/api/checkout/create-order`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      customerName: "Malicious Actor",
      customerEmail: "attacker@example.com",
      customerPhone: "9000000000",
      items: [{ productId: availableProduct.id, quantity: 1 }],
      deliveryType: "pickup",
      paymentMode: "simulation",
    }),
  });
  const order3Data = await order3Res.json();
  const order3 = order3Data.order;
  const rzpOrder3 = order3Data.razorpayOrder;

  const tamperedRes = await fetch(`${BASE_URL}/api/checkout/verify-payment`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      orderId: order3.id,
      razorpayOrderId: rzpOrder3.id,
      razorpayPaymentId: "pay_fake_9999",
      razorpaySignature: "tampered_forged_signature_1234567890abcdef",
      paymentType: "full",
    }),
  });
  assert(tamperedRes.status === 400, "Tampered signature rejected with HTTP 400");
  const tamperedData = await tamperedRes.json();
  assert(tamperedData.success === false, "tamperedData.success is false");
  assert(tamperedData.error.includes("Invalid Razorpay payment signature"), "Appropriate signature error returned");

  // Clean up order3
  await fetch(`${BASE_URL}/api/orders/${order3.id}/cancel`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ reason: "Clean up test", actor: "test_runner" }),
  });

  // ---------------------------------------------------------------------------
  // TEST 9: Webhook HMAC-SHA256 Signature Verification & Idempotency
  // ---------------------------------------------------------------------------
  console.log("\nTest 9: Webhook Signature Verification & Idempotency");
  const webhookSecret = "simulated_razorpay_webhook_secret_formora3d";
  const webhookEventId = `evt_test_${Date.now()}`;
  const webhookPayload = JSON.stringify({
    entity: "event",
    account_id: "acc_formora_test",
    event: "payment.captured",
    contains: ["payment"],
    id: webhookEventId,
    created_at: Math.floor(Date.now() / 1000),
    payload: {
      payment: {
        entity: {
          id: `pay_hook_${Date.now()}`,
          entity: "payment",
          amount: 50000,
          currency: "INR",
          status: "captured",
          order_id: "order_sim_hook_123",
          description: order2.order_number,
          notes: {
            order_number: order2.order_number,
          },
        },
      },
    },
  });

  const validHmac = crypto.createHmac("sha256", webhookSecret).update(webhookPayload).digest("hex");

  // 9a. Send webhook with valid signature
  const hookRes1 = await fetch(`${BASE_URL}/api/webhooks/razorpay`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-razorpay-signature": validHmac,
      "x-razorpay-event-id": webhookEventId,
    },
    body: webhookPayload,
  });
  assert(hookRes1.ok, "Valid webhook HMAC accepted with HTTP 200");
  const hookData1 = await hookRes1.json();
  assert(hookData1.success === true, "Webhook event processed successfully");

  // 9b. Send duplicate webhook to test idempotency
  const hookRes2 = await fetch(`${BASE_URL}/api/webhooks/razorpay`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-razorpay-signature": validHmac,
      "x-razorpay-event-id": webhookEventId,
    },
    body: webhookPayload,
  });
  assert(hookRes2.ok, "Duplicate webhook accepted with HTTP 200");
  const hookData2 = await hookRes2.json();
  assert(hookData2.duplicate === true, "Duplicate webhook flagged as duplicate (idempotent deduplication)");

  // 9c. Send tampered webhook signature
  const hookRes3 = await fetch(`${BASE_URL}/api/webhooks/razorpay`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-razorpay-signature": "forged_hmac_signature",
      "x-razorpay-event-id": `evt_forged_${Date.now()}`,
    },
    body: webhookPayload,
  });
  assert(hookRes3.status === 400, "Forged webhook signature rejected with HTTP 400");

  // ---------------------------------------------------------------------------
  // TEST 10: Server-side Pricing Enforcement (Price Tampering Defense)
  // ---------------------------------------------------------------------------
  console.log("\nTest 10: Server-side Pricing Enforcement");
  const clientHackedPriceRes = await fetch(`${BASE_URL}/api/checkout/create-order`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      customerName: "Sneaky User",
      customerEmail: "sneaky@example.com",
      customerPhone: "9111111111",
      items: [{ productId: availableProduct.id, quantity: 1, price: 1 }], // Attempt to buy for ₹1
      deliveryType: "pickup",
      paymentMode: "simulation",
    }),
  });
  assert(clientHackedPriceRes.status === 201, "Order created");
  const hackedData = await clientHackedPriceRes.json();
  const legitimatePrice = availableProduct.discount_price || availableProduct.price;
  assert(
    hackedData.order.total_amount === legitimatePrice,
    `Client hacked price was ignored. Server price enforced: ₹${hackedData.order.total_amount} === ₹${legitimatePrice}`
  );

  // Clean up hacked order
  await fetch(`${BASE_URL}/api/orders/${hackedData.order.id}/cancel`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ reason: "Clean up test", actor: "test_runner" }),
  });

  console.log("\n=====================================================================");
  console.log(`ALL ASSERTIONS PASSED: ${passedAssertions}/${totalAssertions}`);
  console.log("=====================================================================\n");
}

runTests().catch((err) => {
  console.error("Test execution failed:", err);
  process.exit(1);
});
