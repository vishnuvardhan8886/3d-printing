// FORMORA 3D: Test Suite for Phase 3 Checkout, Razorpay Payments & Order Management
import crypto from "crypto";

const BASE_URL = process.env.BASE_URL || "http://localhost:3005";
const DEV_KEY_SECRET = "YourRazorpaySecretHere";
const DEV_WEBHOOK_SECRET = "YourWebhookSecretHere";

let testsPassed = 0;
let testsFailed = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`  ✓ PASS: ${message}`);
    testsPassed++;
  } else {
    console.error(`  ✗ FAIL: ${message}`);
    testsFailed++;
  }
}

function computeSignature(orderId, paymentId, secret = DEV_KEY_SECRET) {
  return crypto.createHmac("sha256", secret).update(`${orderId}|${paymentId}`).digest("hex");
}

function computeWebhookSignature(bodyText, secret = DEV_WEBHOOK_SECRET) {
  return crypto.createHmac("sha256", secret).update(bodyText).digest("hex");
}

async function runTests() {
  console.log("=== FORMORA 3D: PHASE 3 CHECKOUT, RAZORPAY & ORDER MANAGEMENT TEST SUITE ===\n");

  let customerToken = null;
  let testUserId = null;
  let testProductId = null;
  let catalogOrderId = null;
  let catalogOrderNumber = null;
  let catalogRzpOrderId = null;
  let catalogCustomerToken = null;
  let customOrderId = null;
  let customCustomerToken = null;

  // ----------------------------------------------------
  // TEST 1: Customer Registration & Login Authentication
  // ----------------------------------------------------
  console.log("Test 1: Customer Registration, Authentication & Profile Access");
  try {
    const testEmail = `test_customer_${Date.now()}@formora3d.com`;
    const regRes = await fetch(`${BASE_URL}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: testEmail,
        password: "secure_customer_pass_123",
        full_name: "Karan Johar",
        phone: "+91 9876543210",
      }),
    });

    assert(regRes.status === 200, "Registration API returned status 200");
    const regData = await regRes.json();
    assert(regData.success === true, "Customer registered successfully");
    assert(regData.token !== undefined, "Session token issued");
    assert(regData.user.email === testEmail, "Profile email preserved");
    customerToken = regData.token;
    testUserId = regData.user.id;

    // Test Login with valid password
    const loginRes = await fetch(`${BASE_URL}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: testEmail,
        password: "secure_customer_pass_123",
      }),
    });
    assert(loginRes.status === 200, "Login successful with valid password");

    // Test Login with invalid password
    const badLoginRes = await fetch(`${BASE_URL}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: testEmail,
        password: "wrong_password_999",
      }),
    });
    assert(badLoginRes.status === 401, "Rejected invalid password with 401 Unauthorized");

    // Test Authenticated Profile check
    const meRes = await fetch(`${BASE_URL}/api/auth/me`, {
      headers: { Authorization: `Bearer ${customerToken}` },
    });
    const meData = await meRes.json();
    assert(meData.user?.full_name === "Karan Johar", "Profile verification succeeded");
  } catch (err) {
    assert(false, `Test 1 failed: ${err.message}`);
  }

  // ----------------------------------------------------
  // TEST 2: Product Checkout, Stock Validation & Server-side Calculation
  // ----------------------------------------------------
  console.log("\nTest 2: Product Checkout, Stock Reservation & Overselling Prevention");
  try {
    // 1. Get an active catalog product
    const prodRes = await fetch(`${BASE_URL}/api/products`);
    const prodData = await prodRes.json();
    assert(prodData.products && prodData.products.length > 0, "Found active catalog products");
    const targetProduct = prodData.products.find((p) => (p.stock_quantity || 0) >= 5) || prodData.products[0];
    testProductId = targetProduct.id;
    const initialStock = targetProduct.stock_quantity || 20;

    // 2. Test Attempting to order MORE than stock (Overselling prevention)
    const overRes = await fetch(`${BASE_URL}/api/checkout/create-order`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        customerName: "Karan Johar",
        customerEmail: "karan@formora3d.com",
        customerPhone: "9876543210",
        items: [{ productId: testProductId, quantity: initialStock + 100 }],
        deliveryType: "courier",
      }),
    });
    assert(overRes.status === 400, "Overselling attempt rejected with 400 Bad Request");
    const overData = await overRes.json();
    assert(overData.error.includes("Insufficient inventory"), "Clear stock depletion error returned");

    // 3. Valid order creation
    const orderRes = await fetch(`${BASE_URL}/api/checkout/create-order`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${customerToken}`,
      },
      body: JSON.stringify({
        customerName: "Karan Johar",
        customerEmail: "karan@formora3d.com",
        customerPhone: "9876543210",
        items: [{ productId: testProductId, quantity: 2, color: "Polar White" }],
        deliveryType: "courier",
        address: {
          recipientName: "Karan Johar",
          addressLine1: "124 Residency Road",
          city: "Bengaluru",
          state: "Karnataka",
          postalCode: "560025",
        },
      }),
    });

    assert(orderRes.status === 201, "Order created with status 201");
    const orderData = await orderRes.json();
    assert(orderData.success === true, "Checkout response indicates success");
    assert(orderData.order.order_number.startsWith("FR-ORD-"), "Generated order number FR-ORD-XXXXX");
    assert(orderData.order.status === "payment_pending", "Initial order status is 'payment_pending'");
    assert(orderData.order.payment_status === "unpaid", "Initial payment status is 'unpaid'");
    assert(orderData.order.customer_token !== undefined, "Secure customer access token generated");

    catalogOrderId = orderData.order.id;
    catalogOrderNumber = orderData.order.order_number;
    catalogRzpOrderId = orderData.razorpayOrder.id;
    catalogCustomerToken = orderData.order.customer_token;

    // Verify Server-Side Price math
    const expectedUnitPrice = targetProduct.discount_price && targetProduct.discount_price > 0 ? targetProduct.discount_price : targetProduct.price;
    const expectedSubtotal = expectedUnitPrice * 2;
    assert(orderData.order.subtotal === expectedSubtotal, `Subtotal accurately calculated on server: ₹${expectedSubtotal}`);

    // Verify stock was decremented
    const checkProdRes = await fetch(`${BASE_URL}/api/products/${testProductId}`);
    const checkProdData = await checkProdRes.json();
    assert(checkProdData.product.stock_quantity === initialStock - 2, `Product stock safely reserved from ${initialStock} to ${initialStock - 2}`);

    // Verify Razorpay Order params
    assert(orderData.razorpayOrder.id !== undefined, "Razorpay Order ID generated");
    assert(orderData.razorpayOrder.amount === Math.round(orderData.order.total_amount * 100), "Razorpay amount formatted in integer paise");
    assert(orderData.razorpayOrder.currency === "INR", "Currency is INR");
  } catch (err) {
    assert(false, `Test 2 failed: ${err.message}`);
  }

  // ----------------------------------------------------
  // TEST 3: Cryptographic Signature Verification & Tampering Rejection
  // ----------------------------------------------------
  console.log("\nTest 3: Cryptographic Payment Signature Verification & Security");
  try {
    const fakePaymentId = `pay_rzp_${Date.now()}`;

    // 1. Submit Tampered / Invalid Signature
    const badVerifyRes = await fetch(`${BASE_URL}/api/checkout/verify-payment`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        orderId: catalogOrderId,
        razorpayOrderId: catalogRzpOrderId,
        razorpayPaymentId: fakePaymentId,
        razorpaySignature: "forged_tampered_signature_99999",
      }),
    });
    assert(badVerifyRes.status === 400, "Tampered signature rejected with 400 Bad Request");

    // Verify order was NOT marked as paid!
    const checkUnpaid = await fetch(`${BASE_URL}/api/orders/${catalogOrderId}?token=${catalogCustomerToken}`);
    const checkUnpaidData = await checkUnpaid.json();
    assert(checkUnpaidData.order.payment_status === "unpaid", "Order remained 'unpaid' after signature failure");

    // 2. Submit Valid Cryptographic HMAC-SHA256 Signature
    const validPaymentId = `pay_rzp_valid_${Date.now()}`;
    const validSignature = computeSignature(catalogRzpOrderId, validPaymentId);
    const goodVerifyRes = await fetch(`${BASE_URL}/api/checkout/verify-payment`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        orderId: catalogOrderId,
        razorpayOrderId: catalogRzpOrderId,
        razorpayPaymentId: validPaymentId,
        razorpaySignature: validSignature,
        paymentType: "full",
      }),
    });

    assert(goodVerifyRes.status === 200, "Valid cryptographic signature accepted with 200 OK");
    const goodVerifyData = await goodVerifyRes.json();
    assert(goodVerifyData.order.payment_status === "fully_paid", "Order payment_status transitioned to 'fully_paid'");
    assert(goodVerifyData.order.balance_due === 0, "Balance due cleared to ₹0");
    assert(goodVerifyData.order.status === "queued_for_production", "Order status auto-advanced to 'queued_for_production'");
  } catch (err) {
    assert(false, `Test 3 failed: ${err.message}`);
  }

  // ----------------------------------------------------
  // TEST 4: Razorpay Webhook Processing & Idempotency
  // ----------------------------------------------------
  console.log("\nTest 4: Razorpay Webhook Verification & Idempotency");
  try {
    const webhookEventId = `evt_${Date.now()}_test`;
    const webhookPayload = {
      event_id: webhookEventId,
      event: "payment.captured",
      payload: {
        payment: {
          entity: {
            id: `pay_hook_${Date.now()}`,
            order_id: catalogRzpOrderId,
            amount: 50000,
            status: "captured",
            notes: {
              order_number: catalogOrderNumber,
              payment_type: "full",
            },
          },
        },
      },
    };

    const rawBody = JSON.stringify(webhookPayload);
    const validHookSig = computeWebhookSignature(rawBody);

    // 1. Valid webhook call
    const hookRes = await fetch(`${BASE_URL}/api/webhooks/razorpay`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-razorpay-signature": validHookSig,
      },
      body: rawBody,
    });
    assert(hookRes.status === 200, "Webhook endpoint accepts valid HMAC signature");
    const hookData = await hookRes.json();
    assert(hookData.success === true, "Webhook event successfully processed");

    // 2. Duplicate webhook call (Idempotency check)
    const duplicateRes = await fetch(`${BASE_URL}/api/webhooks/razorpay`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-razorpay-signature": validHookSig,
      },
      body: rawBody,
    });
    assert(duplicateRes.status === 200, "Duplicate webhook accepted cleanly");
    const duplicateData = await duplicateRes.json();
    assert(duplicateData.message.includes("idempotent"), "Idempotency prevents duplicate financial processing");

    // 3. Webhook with invalid signature
    const badHookRes = await fetch(`${BASE_URL}/api/webhooks/razorpay`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-razorpay-signature": "invalid_hook_signature_xyz",
      },
      body: rawBody,
    });
    assert(badHookRes.status === 400, "Webhook with forged signature rejected with 400 Bad Request");
  } catch (err) {
    assert(false, `Test 4 failed: ${err.message}`);
  }

  // ----------------------------------------------------
  // TEST 5: Custom 3D Print Quotation Acceptance & 50% Advance Payment
  // ----------------------------------------------------
  console.log("\nTest 5: Custom Quotation Acceptance & 50% Advance Payment");
  try {
    const testQuoteId = `QUO-CUSTOM-${Date.now()}`;
    const acceptRes = await fetch(`${BASE_URL}/api/quotes/${testQuoteId}/accept`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        quoteNumber: "FR-QUO-00120",
        customerName: "Dr. Ananya Roy",
        customerEmail: "ananya.roy@biotech.in",
        customerPhone: "9123456789",
        modelName: "Microfluidic Lab Chip Housing",
        materialType: "PETG",
        quantity: 5,
        subtotal: 3000,
        deliveryFee: 150,
        totalAmount: 3150,
        advancePercentage: 50,
        advanceAmount: 1575,
        balanceAmount: 1575,
      }),
    });

    assert(acceptRes.status === 200, "Quotation accepted with status 200");
    const acceptData = await acceptRes.json();
    assert(acceptData.order.order_type === "custom", "Created custom order type");
    assert(acceptData.order.status === "awaiting_advance", "Status is 'awaiting_advance'");
    assert(acceptData.order.advance_amount_required === 1575, "Advance required is ₹1,575 (50%)");
    assert(acceptData.order.balance_due === 3150, "Full balance due before payment is ₹3,150");

    customOrderId = acceptData.order.id;
    customCustomerToken = acceptData.customerToken;

    // Simulate Advance payment
    const advPayId = `pay_adv_${Date.now()}`;
    const advSig = computeSignature(acceptData.razorpayOrder.id, advPayId);
    const advVerifyRes = await fetch(`${BASE_URL}/api/checkout/verify-payment`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        orderId: customOrderId,
        razorpayOrderId: acceptData.razorpayOrder.id,
        razorpayPaymentId: advPayId,
        razorpaySignature: advSig,
        paymentType: "advance",
      }),
    });

    assert(advVerifyRes.status === 200, "Advance payment verified");
    const advVerifyData = await advVerifyRes.json();
    assert(advVerifyData.order.payment_status === "partially_paid", "Payment status updated to 'partially_paid'");
    assert(advVerifyData.order.amount_paid === 1575, "Amount paid updated to ₹1,575");
    assert(advVerifyData.order.balance_due === 1575, "Remaining balance due is ₹1,575");
    assert(advVerifyData.order.status === "queued_for_production", "Custom order unlocked and moved to 'queued_for_production'");

    // ----------------------------------------------------
    // TEST 6: Remaining Balance Payment Before Dispatch
    // ----------------------------------------------------
    console.log("\nTest 6: Remaining Balance Collection");
    const balInitiateRes = await fetch(`${BASE_URL}/api/orders/${customOrderId}/pay`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ paymentType: "balance" }),
    });
    assert(balInitiateRes.status === 200, "Balance payment initiated");
    const balInitiateData = await balInitiateRes.json();
    assert(balInitiateData.payableAmount === 1575, "Payable balance matches exactly ₹1,575");

    const balPayId = `pay_bal_${Date.now()}`;
    const balSig = computeSignature(balInitiateData.razorpayOrder.id, balPayId);
    const balVerifyRes = await fetch(`${BASE_URL}/api/checkout/verify-payment`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        orderId: customOrderId,
        razorpayOrderId: balInitiateData.razorpayOrder.id,
        razorpayPaymentId: balPayId,
        razorpaySignature: balSig,
        paymentType: "balance",
      }),
    });

    assert(balVerifyRes.status === 200, "Balance payment verified");
    const balVerifyData = await balVerifyRes.json();
    assert(balVerifyData.order.payment_status === "fully_paid", "Order payment_status transitioned to 'fully_paid'");
    assert(balVerifyData.order.balance_due === 0, "Balance due cleared to ₹0");
  } catch (err) {
    assert(false, `Test 5-6 failed: ${err.message}`);
  }

  // ----------------------------------------------------
  // TEST 7: Order Status Lifecycle & Transition Enforcement
  // ----------------------------------------------------
  console.log("\nTest 7: Order Status Lifecycle & Transition Enforcement");
  try {
    // Current status is 'queued_for_production'
    // Valid transition: queued_for_production -> printing
    const printRes = await fetch(`${BASE_URL}/api/orders/${customOrderId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        status: "printing",
        notes: "Dual-head extrusion started on Printer-04",
      }),
    });
    assert(printRes.status === 200, "Valid transition to 'printing' accepted");

    // Valid transition: printing -> post_processing
    const postRes = await fetch(`${BASE_URL}/api/orders/${customOrderId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "post_processing" }),
    });
    assert(postRes.status === 200, "Valid transition to 'post_processing' accepted");

    // Invalid transition: post_processing -> delivered (Must be rejected)
    const invalidRes = await fetch(`${BASE_URL}/api/orders/${customOrderId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "delivered" }),
    });
    assert(invalidRes.status === 400, "Illegal lifecycle skip rejected with 400 Bad Request");
  } catch (err) {
    assert(false, `Test 7 failed: ${err.message}`);
  }

  // ----------------------------------------------------
  // TEST 8: Customer Access Isolation & Privacy
  // ----------------------------------------------------
  console.log("\nTest 8: Customer Access Isolation & Zero Cost Leakage");
  try {
    // 1. Unauthorized access without valid token or credentials
    const unauthRes = await fetch(`${BASE_URL}/api/orders/${customOrderId}`);
    assert(unauthRes.status === 403, "Unauthorized access to order rejected with 403 Forbidden");

    // 2. Access via customer token
    if (customCustomerToken) {
      const guestRes = await fetch(`${BASE_URL}/api/orders/${customOrderId}?token=${customCustomerToken}`);
      assert(guestRes.status === 200, "Customer accesses own order with secure customer token");
      const guestData = await guestRes.json();
      assert(guestData.order.customer_name === "Dr. Ananya Roy", "Verified customer details");
      assert(guestData.order.internal_notes === undefined, "Customer view: internal_notes is STRIPPED");
    }
  } catch (err) {
    assert(false, `Test 8 failed: ${err.message}`);
  }

  // ----------------------------------------------------
  // TEST 9: Professional Tax Invoice Generation
  // ----------------------------------------------------
  console.log("\nTest 9: Professional Downloadable Tax Invoice Generation");
  try {
    const invRes = await fetch(`${BASE_URL}/api/orders/${catalogOrderId}/invoice`);
    assert(invRes.status === 200, "Invoice endpoint returned status 200");
    const invData = await invRes.json();
    assert(invData.invoice.business.brand === "FORMORA 3D", "Invoice brand verified");
    assert(invData.invoice.invoiceNumber.startsWith("FR-INV-"), "Generated invoice number FR-INV-XXXXX");
    assert(invData.invoice.items.length > 0, "Invoice includes line items");
    assert(invData.invoice.totalAmount > 0, "Invoice includes total amount");

    // Test HTML printable view
    const htmlRes = await fetch(`${BASE_URL}/api/orders/${catalogOrderId}/invoice?format=html`);
    assert(htmlRes.status === 200, "Printable HTML invoice generated");
    const htmlText = await htmlRes.text();
    assert(htmlText.includes("TAX INVOICE"), "HTML contains TAX INVOICE heading");
    assert(htmlText.includes("FORMORA 3D"), "HTML contains FORMORA 3D branding");
  } catch (err) {
    assert(false, `Test 9 failed: ${err.message}`);
  }

  // ----------------------------------------------------
  // TEST 10: Refund Workflow & Order Cancellation
  // ----------------------------------------------------
  console.log("\nTest 10: Refund Workflow & Order Cancellation");
  try {
    const refundRes = await fetch(`${BASE_URL}/api/orders/${catalogOrderId}/refund`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        reason: "Mutually agreed cancellation prior to extrusion",
        actor: "Admin",
      }),
    });

    assert(refundRes.status === 200, "Refund API returned status 200");
    const refundData = await refundRes.json();
    assert(refundData.order.status === "refunded", "Order status transitioned to 'refunded'");
    assert(refundData.order.payment_status === "refunded", "Payment status transitioned to 'refunded'");
    assert(refundData.refund.status === "processed", "Razorpay refund status marked 'processed'");
  } catch (err) {
    assert(false, `Test 10 failed: ${err.message}`);
  }

  console.log("\n========================================");
  console.log(`PHASE 3 TESTS COMPLETED: ${testsPassed} PASSED, ${testsFailed} FAILED`);
  console.log("========================================");

  if (testsFailed > 0) {
    process.exit(1);
  }
}

runTests();
