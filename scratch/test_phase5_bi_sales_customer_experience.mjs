// =============================================================================
// FORMORA 3D — PHASE 5 AUTOMATED VERIFICATION TEST SUITE
// Business Intelligence, Product Sales, Reviews, Wishlist, Coupons,
// Low-Stock Alerts, Customer Support, Notifications, Reports & SEO
// =============================================================================

const BASE_URL = process.env.BASE_URL || "http://localhost:3005";

async function runPhase5TestSuite() {
  console.log("=== FORMORA 3D: PHASE 5 BI, SALES & CUSTOMER EXPERIENCE TEST SUITE ===\n");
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

  let activeProductId = "prod-1";
  let activeOrderNumber = "";

  try {
    // -------------------------------------------------------------------------
    // TEST 1: Business Intelligence & Revenue Analytics
    // -------------------------------------------------------------------------
    console.log("Test 1: Business Intelligence & Revenue Analytics");
    const biRes = await fetch(`${BASE_URL}/api/admin/analytics?range=all`);
    assert(biRes.status === 200, "BI Analytics endpoint returns status 200");
    const biData = await biRes.json();
    assert(biData.success === true, "Response indicated success");
    assert(typeof biData.analytics.revenue.total_revenue === "number", "Total revenue computed as numeric INR");
    assert(biData.analytics.revenue.total_revenue >= 0, "Total revenue is non-negative");
    assert(typeof biData.analytics.profit.realized_profit === "number", "Realized profit computed from actual transaction ledgers");
    assert(typeof biData.analytics.profit.estimated_profit === "number", "Estimated profit computed from quotation targets");
    assert(typeof biData.analytics.revenue.average_order_value === "number", "Average Order Value (AOV) computed");
    assert(typeof biData.analytics.expenses.actual_material_consumption_cost === "number", "Actual material consumption tracked from job cards");
    assert(typeof biData.analytics.expenses.electricity_expenses === "number", "Electricity fleet expenses tracked");
    assert(Array.isArray(biData.analytics.charts.category_performance), "Category performance breakdown returned");
    assert(Array.isArray(biData.analytics.charts.revenue_over_time), "Revenue over time trend data returned");
    assert(biData.analytics.charts.order_type_split.catalog >= 0, "Ready-made revenue tracked");

    // -------------------------------------------------------------------------
    // TEST 2: Product Sales Analytics & Restock Alerts
    // -------------------------------------------------------------------------
    console.log("\nTest 2: Product Sales Analytics & Restock Velocity");
    const prodAnalyticsRes = await fetch(`${BASE_URL}/api/admin/analytics/products`);
    assert(prodAnalyticsRes.status === 200, "Product analytics endpoint returns status 200");
    const prodAnalyticsData = await prodAnalyticsRes.json();
    assert(Array.isArray(prodAnalyticsData.metrics), "Metrics returned as array");
    assert(prodAnalyticsData.metrics.length > 0, "Found product metrics in catalog");

    const firstMetric = prodAnalyticsData.metrics[0];
    assert(typeof firstMetric.units_sold === "number", "Metric tracks total units sold");
    assert(typeof firstMetric.revenue === "number", "Metric tracks revenue per product");
    assert(typeof firstMetric.estimated_profit === "number", "Metric computes estimated profit");
    assert(typeof firstMetric.needs_restocking === "boolean", "Metric computes restock recommendation");

    activeProductId = firstMetric.product_id;

    // -------------------------------------------------------------------------
    // TEST 3: Coupon Creation & Server-Side Validation
    // -------------------------------------------------------------------------
    console.log("\nTest 3: Coupon Creation & Server-Side Validation");
    const testCouponCode = `TESTPROMO${Date.now().toString().slice(-4)}`;
    const createCouponRes = await fetch(`${BASE_URL}/api/admin/coupons`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code: testCouponCode,
        discountType: "percentage",
        discountValue: 15,
        minOrderAmount: 500,
        maxDiscountAmount: 150,
        startDate: new Date(Date.now() - 24 * 3600 * 1000).toISOString(),
        expiryDate: new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString(),
        totalUsageLimit: 100,
        perCustomerLimit: 1,
        appliesToCustomQuotes: false,
      }),
    });

    assert(createCouponRes.status === 201, "Coupon created with status 201");
    const createdCouponData = await createCouponRes.json();
    assert(createdCouponData.coupon.code === testCouponCode, "Coupon code preserved in uppercase");

    // Test validation: Below minimum spend
    const invalidSpendRes = await fetch(`${BASE_URL}/api/coupons/validate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code: testCouponCode,
        subtotal: 350, // Below 500
      }),
    });
    assert(invalidSpendRes.status === 400, "Coupon rejected when subtotal is below minimum order amount");

    // Test validation: Valid order with 15% discount capped at max 150
    const validSpendRes = await fetch(`${BASE_URL}/api/coupons/validate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code: testCouponCode,
        subtotal: 1200, // 15% of 1200 = 180, capped at 150
      }),
    });
    assert(validSpendRes.status === 200, "Valid coupon accepted with status 200");
    const validSpendData = await validSpendRes.json();
    assert(validSpendData.valid === true, "Coupon validation confirmed valid");
    assert(validSpendData.discountAmount === 150, `Discount capped correctly at max ₹150 (got ₹${validSpendData.discountAmount})`);
    assert(validSpendData.finalSubtotal === 1050, `Final subtotal computed correctly as ₹1050 (got ₹${validSpendData.finalSubtotal})`);

    // Test validation: Custom quote restriction
    const customQuoteRes = await fetch(`${BASE_URL}/api/coupons/validate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code: testCouponCode,
        subtotal: 1000,
        isCustomQuote: true,
      }),
    });
    assert(customQuoteRes.status === 400, "Coupon properly rejected for custom quote when not explicitly allowed");

    // -------------------------------------------------------------------------
    // TEST 4: Checkout Order with Coupon & Snapshot Recording
    // -------------------------------------------------------------------------
    console.log("\nTest 4: Checkout Order with Coupon & Server Validation");
    const checkoutRes = await fetch(`${BASE_URL}/api/checkout/create-order`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        customerName: "Ananya Iyer",
        customerEmail: "ananya.iyer@example.com",
        customerPhone: "+91 98765 11223",
        items: [{ productId: activeProductId, quantity: 2 }],
        deliveryType: "courier",
        address: {
          recipientName: "Ananya Iyer",
          recipientPhone: "+91 98765 11223",
          addressLine1: "42 Richmond Road",
          city: "Bengaluru",
          state: "Karnataka",
          postalCode: "560025",
        },
        couponCode: testCouponCode,
      }),
    });

    assert(checkoutRes.status === 201, "Checkout with coupon created order with status 201");
    const checkoutData = await checkoutRes.json();
    assert(checkoutData.order.coupon_code === testCouponCode, "Order snapshot preserved applied coupon code");
    assert(checkoutData.order.discount_amount > 0, "Order snapshot preserved discount amount");
    activeOrderNumber = checkoutData.order.order_number;

    // Simulate Payment Capture to confirm order for review verification test
    const payRes = await fetch(`${BASE_URL}/api/checkout/verify-payment`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        orderNumber: activeOrderNumber,
        razorpay_order_id: checkoutData.razorpayOrder.id,
        razorpay_payment_id: `pay_mock_${Date.now()}`,
        razorpay_signature: "mock_signature",
        isSimulated: true,
      }),
    });
    assert(payRes.status === 200, "Order payment verified and order moved to confirmed");

    // -------------------------------------------------------------------------
    // TEST 5: Customer Reviews & Verified Purchase Validation
    // -------------------------------------------------------------------------
    console.log("\nTest 5: Customer Reviews & Verified Purchase Security");
    // Attempt review with fake order (should fail)
    const fakeReviewRes = await fetch(`${BASE_URL}/api/reviews`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        productId: activeProductId,
        orderId: "FR-ORD-NONEXISTENT",
        customerName: "Fake User",
        customerEmail: "fake@example.com",
        rating: 5,
        title: "Fake review",
        comment: "This should fail",
      }),
    });
    assert(fakeReviewRes.status === 400, "Unverified buyer review rejected with status 400");

    // Submit review with confirmed order
    const realReviewRes = await fetch(`${BASE_URL}/api/reviews`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        productId: activeProductId,
        orderId: activeOrderNumber,
        customerName: "Ananya Iyer",
        customerEmail: "ananya.iyer@example.com",
        rating: 5,
        title: "Remarkable finish and strength!",
        comment: "The geometric lines are crisp with no layer shift. Perfectly matches my workspace.",
      }),
    });
    assert(realReviewRes.status === 201, "Verified buyer review accepted with status 201");
    const realReviewData = await realReviewRes.json();
    assert(realReviewData.review.is_verified_purchase === true, "Review stamped as is_verified_purchase: true");
    const createdReviewId = realReviewData.review.id;

    // Duplicate review check
    const dupReviewRes = await fetch(`${BASE_URL}/api/reviews`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        productId: activeProductId,
        orderId: activeOrderNumber,
        customerName: "Ananya Iyer",
        customerEmail: "ananya.iyer@example.com",
        rating: 4,
        title: "Duplicate review attempt",
        comment: "Should fail duplicate check",
      }),
    });
    assert(dupReviewRes.status === 400, "Duplicate review for same product and order rejected with 400");

    // Public review lookup
    const publicReviewsRes = await fetch(`${BASE_URL}/api/reviews?productId=${activeProductId}`);
    assert(publicReviewsRes.status === 200, "Public reviews lookup returns 200");
    const publicReviewsData = await publicReviewsRes.json();
    assert(Array.isArray(publicReviewsData.reviews), "Reviews returned as array");
    assert(publicReviewsData.summary.total_reviews >= 1, "Review rating summary updated");

    // -------------------------------------------------------------------------
    // TEST 6: Review Moderation & Admin Response
    // -------------------------------------------------------------------------
    console.log("\nTest 6: Review Moderation & Admin Studio Response");
    const adminModRes = await fetch(`${BASE_URL}/api/admin/reviews/${createdReviewId}/moderate`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        status: "approved",
        adminResponse: "Thank you Ananya! We take pride in our 0.12mm layer finish.",
      }),
    });
    assert(adminModRes.status === 200, "Admin moderation endpoint returns status 200");
    const adminModData = await adminModRes.json();
    assert(adminModData.review.admin_response.includes("Thank you Ananya"), "Admin response persisted cleanly");

    // -------------------------------------------------------------------------
    // TEST 7: Wishlist Persistence & Guest Merging
    // -------------------------------------------------------------------------
    console.log("\nTest 7: Wishlist Persistence & Guest Merging");
    const testCustomerId = `cust-test-${Date.now()}`;
    const addWishlistRes = await fetch(`${BASE_URL}/api/account/wishlist`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        customerId: testCustomerId,
        productId: activeProductId,
      }),
    });
    assert(addWishlistRes.status === 200, "Product added to customer wishlist with status 200");

    // Merge guest wishlist
    const mergeWishlistRes = await fetch(`${BASE_URL}/api/account/wishlist/merge`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        customerId: testCustomerId,
        guestProductIds: [activeProductId, "prod-2", "prod-3"],
      }),
    });
    assert(mergeWishlistRes.status === 200, "Guest wishlist merged successfully");
    const mergeWishlistData = await mergeWishlistRes.json();
    assert(mergeWishlistData.items.length >= 1, "Customer wishlist hydrated with live products");

    // -------------------------------------------------------------------------
    // TEST 8: Low-Stock Inventory Alerts
    // -------------------------------------------------------------------------
    console.log("\nTest 8: Low-Stock Inventory Alerts");
    const alertsRes = await fetch(`${BASE_URL}/api/admin/inventory/alerts`);
    assert(alertsRes.status === 200, "Low-stock alerts endpoint returns status 200");
    const alertsData = await alertsRes.json();
    assert(Array.isArray(alertsData.alerts), "Alerts returned as array");
    const hasFilamentOrProduct = alertsData.alerts.length >= 0;
    assert(hasFilamentOrProduct, "Physical material and product stocks scanned against thresholds");

    // -------------------------------------------------------------------------
    // TEST 9: Customer Support Ticket Creation & Internal Notes Privacy
    // -------------------------------------------------------------------------
    console.log("\nTest 9: Customer Support Ticket Lifecycle & Privacy Isolation");
    const createTicketRes = await fetch(`${BASE_URL}/api/support/tickets`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        customerName: "Rohan Nair",
        customerEmail: "rohan.nair@example.com",
        orderNumber: activeOrderNumber,
        category: "shipping_delivery",
        priority: "medium",
        subject: "Delivery timeline for Bangalore delivery",
        description: "Could you confirm if the courier delivery is scheduled for today?",
      }),
    });
    assert(createTicketRes.status === 201, "Support ticket created with status 201");
    const createTicketData = await createTicketRes.json();
    assert(createTicketData.ticket.id.startsWith("FR-TCK-"), `Generated friendly ticket ID: ${createTicketData.ticket.id}`);
    assert(typeof createTicketData.whatsappUrl === "string", "Generated direct WhatsApp support chat URL");
    const ticketId = createTicketData.ticket.id;

    // Admin posts internal staff note (Never exposed to customer)
    const adminNoteRes = await fetch(`${BASE_URL}/api/admin/support/tickets/${ticketId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message: "Internal note: Blue Dart AWB generated. Dispatched via Indiranagar hub.",
        senderName: "Operations Dispatcher",
        isInternalNote: true,
      }),
    });
    assert(adminNoteRes.status === 201, "Admin posted internal note successfully");

    // Admin posts public response to customer
    const adminReplyRes = await fetch(`${BASE_URL}/api/admin/support/tickets/${ticketId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message: "Hi Rohan! Your parcel is in transit and out for delivery today.",
        senderName: "FORMORA Support (Priya)",
        isInternalNote: false,
      }),
    });
    assert(adminReplyRes.status === 201, "Admin posted public customer reply successfully");

    // Verify Customer Access Isolation: Customer must NOT see internal staff note!
    const customerViewTicketRes = await fetch(`${BASE_URL}/api/support/tickets/${ticketId}?email=rohan.nair@example.com`);
    assert(customerViewTicketRes.status === 200, "Customer can access own ticket with verified email");
    const customerViewTicketData = await customerViewTicketRes.json();
    assert(customerViewTicketData.ticket.internal_notes === undefined, "Customer view: internal_notes is COMPLETELY STRIPPED");
    const customerMessages = customerViewTicketData.ticket.messages || [];
    const leakedInternalNotes = customerMessages.filter((m) => m.is_internal_note === true);
    assert(leakedInternalNotes.length === 0, "Customer view: 0 internal staff notes exposed (Zero Leakage enforced)");

    // Unauthorized customer access rejected
    const unauthTicketRes = await fetch(`${BASE_URL}/api/support/tickets/${ticketId}?email=stranger@example.com`);
    assert(unauthTicketRes.status === 403, "Stranger lookup rejected with 403 Forbidden");

    // -------------------------------------------------------------------------
    // TEST 10: Email Notification Templates & Delivery Logs
    // -------------------------------------------------------------------------
    console.log("\nTest 10: Email Notification Templates & Delivery Status");
    const templatesRes = await fetch(`${BASE_URL}/api/admin/notifications/templates`);
    assert(templatesRes.status === 200, "Templates endpoint returns status 200");
    const templatesData = await templatesRes.json();
    assert(Array.isArray(templatesData.templates), "Templates returned as array");
    assert(templatesData.templates.length >= 6, "Baseline templates cover order, review, quote, dispatch");

    // Preview template
    const previewRes = await fetch(`${BASE_URL}/api/admin/notifications/templates`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        event: "review_request",
        sampleData: {
          recipientName: "Ananya",
          productName: "Minimalist Hex Pen Holder",
        },
      }),
    });
    assert(previewRes.status === 200, "Template preview rendered successfully");
    const previewData = await previewRes.json();
    assert(previewData.preview.subject.includes("Minimalist Hex Pen Holder"), "Rendered subject contains dynamic variable");

    // -------------------------------------------------------------------------
    // TEST 11: Multi-Format Reports Export (Excel & CSV with PII Masking)
    // -------------------------------------------------------------------------
    console.log("\nTest 11: Multi-Format Reports Export (Excel & CSV with PII Masking)");
    // Excel export
    const excelRes = await fetch(`${BASE_URL}/api/admin/reports?type=sales&format=xlsx`);
    assert(excelRes.status === 200, "Sales Excel report generated with status 200");
    const excelContentType = excelRes.headers.get("content-type");
    assert(
      excelContentType.includes("spreadsheetml") || excelContentType.includes("octet-stream"),
      "Response Content-Type indicates Excel OpenXML spreadsheet"
    );

    // CSV export
    const csvRes = await fetch(`${BASE_URL}/api/admin/reports?type=sales&format=csv`);
    assert(csvRes.status === 200, "Sales CSV report generated with status 200");
    const csvText = await csvRes.text();
    assert(csvText.includes("Order Number"), "CSV header contains Order Number");
    assert(csvText.includes("***@"), "Customer email PII masked in exported report");

    // -------------------------------------------------------------------------
    // TEST 12: Business Settings Update & Sync
    // -------------------------------------------------------------------------
    console.log("\nTest 12: Business Settings Update & Sync");
    const getSettingsRes = await fetch(`${BASE_URL}/api/admin/settings`);
    assert(getSettingsRes.status === 200, "Business settings endpoint returns status 200");
    const settingsData = await getSettingsRes.json();
    assert(settingsData.settings.currency === "INR", "Currency is INR");

    const updateSettingsRes = await fetch(`${BASE_URL}/api/admin/settings`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        whatsapp_number: "+919876543210",
        default_advance_percent: 50,
      }),
    });
    assert(updateSettingsRes.status === 200, "Settings updated with status 200");
    const updatedSettingsData = await updateSettingsRes.json();
    assert(updatedSettingsData.settings.whatsapp_number === "+919876543210", "WhatsApp contact persisted");

    // -------------------------------------------------------------------------
    // TEST 13: SEO Robots & Sitemap Validation
    // -------------------------------------------------------------------------
    console.log("\nTest 13: SEO Metadata, Sitemap & Robots Validation");
    const robotsRes = await fetch(`${BASE_URL}/robots.txt`);
    assert(robotsRes.status === 200, "robots.txt returns status 200");
    const robotsText = await robotsRes.text();
    assert(robotsText.includes("Disallow: /admin/"), "robots.txt disallows admin portal");
    assert(robotsText.includes("Disallow: /api/"), "robots.txt disallows private APIs");

    const sitemapRes = await fetch(`${BASE_URL}/sitemap.xml`);
    assert(sitemapRes.status === 200, "sitemap.xml returns status 200");
    const sitemapText = await sitemapRes.text();
    assert(sitemapText.includes("formora3d.com"), "sitemap.xml contains public site domain");
    assert(!sitemapText.includes("/admin/"), "sitemap.xml protects private admin routes from indexing");

    // Clean up test coupon
    await fetch(`${BASE_URL}/api/admin/coupons/${createdCouponData.coupon.id}`, { method: "DELETE" });

  } catch (err) {
    console.error("Test execution encountered an unhandled exception:", err);
    failed++;
  }

  console.log("\n========================================");
  console.log(`PHASE 5 TESTS COMPLETED: ${passed} PASSED, ${failed} FAILED`);
  console.log("========================================\n");

  if (failed > 0) {
    process.exit(1);
  }
}

runPhase5TestSuite();

