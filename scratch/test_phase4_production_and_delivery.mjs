// FORMORA 3D: Test Suite for Phase 4 Production Management, Inventory & Delivery
const BASE_URL = process.env.BASE_URL || "http://localhost:3005";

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

async function runTests() {
  console.log("=== FORMORA 3D: PHASE 4 PRODUCTION, INVENTORY & DELIVERY TEST SUITE ===\n");

  let testPrinterId = null;
  let testJobId = null;
  let testOrderNumber = `FR-ORD-P4-${Date.now().toString().slice(-5)}`;
  let testMaterialId = null;
  let initialMaterialStock = 0;

  // ----------------------------------------------------
  // TEST 1: Printer Fleet Management
  // ----------------------------------------------------
  console.log("Test 1: Printer Fleet Management & Maintenance Logging");
  try {
    // 1. Fetch initial printers
    const getPrintersRes = await fetch(`${BASE_URL}/api/admin/printers`);
    assert(getPrintersRes.status === 200, "Printers API returned status 200");
    const printersData = await getPrintersRes.json();
    assert(printersData.success === true, "Printers list retrieved successfully");
    assert(printersData.printers.length >= 4, "Baseline fleet contains at least 4 units");

    // 2. Add new 3D Printer
    const addPrinterRes = await fetch(`${BASE_URL}/api/admin/printers`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Bambu Lab P1S #4",
        model: "Bambu Lab P1S",
        serial_number: "BL-P1S-0912",
        status: "available",
        build_volume_x: 256,
        build_volume_y: 256,
        build_volume_z: 256,
        nozzle_diameter_mm: 0.4,
        nozzle_type: "Hardened Steel",
      }),
    });
    assert(addPrinterRes.status === 201, "New printer added with status 201");
    const addPrinterData = await addPrinterRes.json();
    testPrinterId = addPrinterData.printer.id;
    assert(addPrinterData.printer.name === "Bambu Lab P1S #4", "Printer name persisted correctly");

    // 3. Log Printer Maintenance
    const maintRes = await fetch(`${BASE_URL}/api/admin/printers/${testPrinterId}/maintenance`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "routine",
        notes: "Carbon rods wiped with isopropyl alcohol; X/Y belt tension verified at 55Hz.",
        technician_name: "Rahul Varma",
      }),
    });
    assert(maintRes.status === 201, "Maintenance entry recorded with status 201");

    // 4. Verify Maintenance History
    const getMaintRes = await fetch(`${BASE_URL}/api/admin/printers/${testPrinterId}/maintenance`);
    const maintHistory = await getMaintRes.json();
    assert(maintHistory.history.length > 0, "Maintenance history retrieved");
    assert(maintHistory.history[0].technician_name === "Rahul Varma", "Technician name logged properly");
  } catch (err) {
    assert(false, `Test 1 failed: ${err.message}`);
  }

  // ----------------------------------------------------
  // TEST 2: 3D Printing Job Cards with Slicer Estimates
  // ----------------------------------------------------
  console.log("\nTest 2: Job Card Creation with Confirmed Slicer Parameters");
  try {
    const jobRes = await fetch(`${BASE_URL}/api/admin/production/jobs`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        orderId: `ord-${Date.now()}`,
        orderNumber: testOrderNumber,
        customerName: "Dr. Siddharth Rao",
        customerEmail: "siddharth@biotech.in",
        modelName: "Custom Peristaltic Pump Housing",
        materialType: "PETG",
        color: "Translucent Natural",
        quantity: 2,
        printerId: testPrinterId,
        nozzleSizeMm: 0.4,
        layerHeightMm: 0.2,
        infillPercentage: 30,
        printTempC: 240,
        bedTempC: 75,
        slicerSoftware: "OrcaSlicer 2.1",
        estimatedMaterialGrams: 85,
        estimatedPrintTimeHours: 4.2,
        assignedStaff: "Sunil Kumar",
        estimatedCompletionAt: new Date(Date.now() + 24 * 3600000).toISOString(),
      }),
    });

    assert(jobRes.status === 201, "Job card created with status 201");
    const jobData = await jobRes.json();
    assert(jobData.job.job_number.startsWith("FR-JOB-"), "Generated friendly job number (FR-JOB-XXXXX)");
    assert(jobData.job.stage === "production_queue", "Initial stage is 'production_queue'");
    assert(jobData.job.estimated_material_grams === 85, "Confirmed slicer filament estimate: 85g");
    assert(jobData.job.estimated_print_time_hours === 4.2, "Confirmed slicer time estimate: 4.2h");
    testJobId = jobData.job.id;

    // Update slicer parameters
    const updateSlicerRes = await fetch(`${BASE_URL}/api/admin/production/jobs/${testJobId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        infillPercentage: 35,
        estimatedMaterialGrams: 90,
        productionNotes: "Added 4 perimeters for pressure resistance.",
      }),
    });
    assert(updateSlicerRes.status === 200, "Slicer parameters updated with status 200");
    const updatedSlicerData = await updateSlicerRes.json();
    assert(updatedSlicerData.job.infill_percentage === 35, "Updated infill percentage preserved");
    assert(updatedSlicerData.job.estimated_material_grams === 90, "Adjusted confirmed filament weight to 90g");
  } catch (err) {
    assert(false, `Test 2 failed: ${err.message}`);
  }

  // ----------------------------------------------------
  // TEST 3: 10-Stage Production Workflow Transitions
  // ----------------------------------------------------
  console.log("\nTest 3: 10-Stage Production Lifecycle & Transition Enforcement");
  try {
    // Stage: production_queue -> design_prep
    const prepRes = await fetch(`${BASE_URL}/api/admin/production/jobs/${testJobId}/stage`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stage: "design_prep", staffName: "Designer Anita" }),
    });
    assert(prepRes.status === 200, "Transition to 'design_prep' accepted");

    // Stage: design_prep -> slicing
    const sliceRes = await fetch(`${BASE_URL}/api/admin/production/jobs/${testJobId}/stage`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stage: "slicing", staffName: "Sunil Kumar" }),
    });
    assert(sliceRes.status === 200, "Transition to 'slicing' accepted");

    // Stage: slicing -> printing
    const printRes = await fetch(`${BASE_URL}/api/admin/production/jobs/${testJobId}/stage`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        stage: "printing",
        staffName: "Operator Ramesh",
        printerId: testPrinterId,
      }),
    });
    assert(printRes.status === 200, "Transition to 'printing' accepted");

    // Verify assigned printer status is now 'printing'
    const printerCheckRes = await fetch(`${BASE_URL}/api/admin/printers/${testPrinterId}`);
    const printerCheck = await printerCheckRes.json();
    assert(printerCheck.printer.status === "printing", "Assigned printer automatically marked 'printing'");

    // Test ILLEGAL stage transition: printing -> ready_for_dispatch (Skipping QC & post-processing must be rejected)
    const badSkipRes = await fetch(`${BASE_URL}/api/admin/production/jobs/${testJobId}/stage`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stage: "ready_for_dispatch" }),
    });
    assert(badSkipRes.status === 400, "Illegal stage skip rejected with 400 Bad Request");

    // Valid stage: printing -> post_processing
    const postRes = await fetch(`${BASE_URL}/api/admin/production/jobs/${testJobId}/stage`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stage: "post_processing", staffName: "Finishing Team" }),
    });
    assert(postRes.status === 200, "Transition to 'post_processing' accepted");

    // Verify printer status automatically freed to 'available'
    const printerFreeRes = await fetch(`${BASE_URL}/api/admin/printers/${testPrinterId}`);
    const printerFree = await printerFreeRes.json();
    assert(printerFree.printer.status === "available", "Assigned printer automatically freed to 'available'");

    // Stage: post_processing -> quality_inspection
    const qcStageRes = await fetch(`${BASE_URL}/api/admin/production/jobs/${testJobId}/stage`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stage: "quality_inspection", staffName: "Senior QC Lead" }),
    });
    assert(qcStageRes.status === 200, "Transition to 'quality_inspection' accepted");
  } catch (err) {
    assert(false, `Test 3 failed: ${err.message}`);
  }

  // ----------------------------------------------------
  // TEST 4: 8-Point Quality Inspection Checklist & Rework
  // ----------------------------------------------------
  console.log("\nTest 4: 8-Point Quality Inspection Checklist & Rework Workflow");
  try {
    // 1. First Inspection: Request Rework
    const reworkRes = await fetch(`${BASE_URL}/api/admin/production/jobs/${testJobId}/inspection`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        status: "rework_required",
        inspectorName: "Rohan QC",
        reworkInstructions: "Minor stringing in bore holes; reprint with 0.8mm retraction.",
        checklist: {
          dimensions_verified: true,
          surface_finish_checked: false,
          no_visible_cracks: true,
          no_layer_defects: true,
          correct_color: true,
          correct_quantity: true,
          functional_fit_checked: false,
          packaging_inspected: false,
        },
      }),
    });
    assert(reworkRes.status === 200, "Rework inspection logged with 200 OK");
    const reworkData = await reworkRes.json();
    assert(reworkData.inspection.status === "rework_required", "Inspection recorded status 'rework_required'");

    // Verify job transitioned back to printing for reprint
    const checkJobRes = await fetch(`${BASE_URL}/api/admin/production/jobs/${testJobId}`);
    const checkJobData = await checkJobRes.json();
    assert(checkJobData.job.stage === "printing", "Job card automatically routed to 'printing' for rework");

    // Advance back to quality_inspection
    await fetch(`${BASE_URL}/api/admin/production/jobs/${testJobId}/stage`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stage: "post_processing" }),
    });
    await fetch(`${BASE_URL}/api/admin/production/jobs/${testJobId}/stage`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stage: "quality_inspection" }),
    });

    // 2. Second Inspection: All 8 Points PASS
    const passRes = await fetch(`${BASE_URL}/api/admin/production/jobs/${testJobId}/inspection`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        status: "passed",
        inspectorName: "Rohan QC",
        inspectionNotes: "All 8 inspection criteria verified. Bore diameter exact 12.02mm.",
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
      }),
    });
    assert(passRes.status === 200, "Passed inspection logged successfully");

    // Verify job automatically advanced to 'packaging'
    const passedJobRes = await fetch(`${BASE_URL}/api/admin/production/jobs/${testJobId}`);
    const passedJobData = await passedJobRes.json();
    assert(passedJobData.job.stage === "packaging", "Passed QC automatically advanced job to 'packaging'");
  } catch (err) {
    assert(false, `Test 4 failed: ${err.message}`);
  }

  // ----------------------------------------------------
  // TEST 5: Job Completion & Confirmed Material Deduction
  // ----------------------------------------------------
  console.log("\nTest 5: Confirmed Material Inventory Deduction on Completion");
  try {
    // 1. Get initial inventory
    const invRes = await fetch(`${BASE_URL}/api/admin/inventory`);
    const invData = await invRes.json();
    const petgMat = invData.inventory.find((m) => m.type === "PETG") || invData.inventory[0];
    testMaterialId = petgMat.id;
    initialMaterialStock = petgMat.current_stock_grams;

    // Advance to ready_for_dispatch
    await fetch(`${BASE_URL}/api/admin/production/jobs/${testJobId}/stage`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stage: "ready_for_dispatch" }),
    });

    // 2. Complete job with confirmed actual scale measurements
    const completeRes = await fetch(`${BASE_URL}/api/admin/production/jobs/${testJobId}/complete`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        actualMaterialGrams: 92.5,
        actualPrintTimeHours: 4.1,
        staffName: "Lead Operator",
        notes: "Weighed on digital precision scale upon support removal.",
      }),
    });
    assert(completeRes.status === 200, "Job completion accepted with status 200");
    const completeData = await completeRes.json();
    assert(completeData.jobCard.stage === "completed", "Job card stage updated to 'completed'");
    assert(completeData.materialDeductedGrams === 92.5, "Recorded actual consumption: 92.5g");

    // 3. Verify stock was decremented in inventory
    const checkInvRes = await fetch(`${BASE_URL}/api/admin/inventory`);
    const checkInvData = await checkInvRes.json();
    const updatedPetg = checkInvData.inventory.find((m) => m.id === testMaterialId);
    assert(
      updatedPetg.current_stock_grams === Math.round((initialMaterialStock - 92.5) * 10) / 10,
      `Physical inventory deducted from ${initialMaterialStock}g to ${updatedPetg.current_stock_grams}g`
    );
  } catch (err) {
    assert(false, `Test 5 failed: ${err.message}`);
  }

  // ----------------------------------------------------
  // TEST 6: Failed Print & Scrap Tracking (No Customer Leakage)
  // ----------------------------------------------------
  console.log("\nTest 6: Scrap & Failed Print Auditing (Internal Only)");
  try {
    const scrapRes = await fetch(`${BASE_URL}/api/admin/production/failures`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        orderNumber: testOrderNumber,
        printerId: testPrinterId,
        materialType: "PETG",
        wastedGrams: 28.0,
        failureReason: "bed_adhesion",
        staffNotes: "Draft in workshop caused edge detachment at layer 82.",
        reprintRequired: true,
        createdBy: "Operator Ramesh",
      }),
    });

    assert(scrapRes.status === 201, "Failed print logged with status 201");
    const scrapData = await scrapRes.json();
    assert(scrapData.failure.wasted_grams === 28.0, "Wasted grams recorded: 28g");
    assert(scrapData.failure.failure_reason === "bed_adhesion", "Failure reason recorded");

    // Verify scrap list
    const getScrapRes = await fetch(
      `${BASE_URL}/api/admin/production/failures?orderNumber=${testOrderNumber}`
    );
    const getScrapData = await getScrapRes.json();
    assert(getScrapData.failures.length > 0, "Scrap audit logs accessible by admin");
  } catch (err) {
    assert(false, `Test 6 failed: ${err.message}`);
  }

  // ----------------------------------------------------
  // TEST 7: Delivery Management & Courier AWB Tracking
  // ----------------------------------------------------
  console.log("\nTest 7: Delivery Management & Courier Dispatch Hub");
  try {
    // 1. First get active catalog product
    const prodRes = await fetch(`${BASE_URL}/api/products`);
    const prodData = await prodRes.json();
    const activeProductId = prodData.products[0].id;

    // Create an order to link shipment
    const createOrdRes = await fetch(`${BASE_URL}/api/checkout/create-order`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        customerName: "Dr. Siddharth Rao",
        customerEmail: "siddharth@biotech.in",
        customerPhone: "9876543210",
        items: [{ productId: activeProductId, quantity: 1 }],
        deliveryType: "courier",
        address: {
          recipientName: "Dr. Siddharth Rao",
          addressLine1: "42 Indiranagar 100ft Road",
          city: "Bengaluru",
          state: "Karnataka",
          postalCode: "560038",
        },
      }),
    });
    const orderData = await createOrdRes.json();
    const targetOrderId = orderData.order.id;
    const targetOrderNumber = orderData.order.order_number;

    // 2. Update Delivery Details (Assign Courier & AWB)
    const updateShipRes = await fetch(`${BASE_URL}/api/admin/delivery`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        orderId: targetOrderId,
        shippingProvider: "Blue Dart Express",
        trackingNumber: "BLUEDART889900",
        dispatchDate: new Date().toISOString().slice(0, 10),
        expectedDeliveryDate: new Date(Date.now() + 48 * 3600000).toISOString().slice(0, 10),
        deliveryStatus: "in_transit",
        deliveryNotes: "Fragile bio-compatible housing enclosed in bubble pouch.",
      }),
    });

    assert(updateShipRes.status === 200, "Shipment details updated with status 200");
    const shipData = await updateShipRes.json();
    assert(shipData.shipment.shipping_provider === "Blue Dart Express", "Shipping provider assigned");
    assert(shipData.shipment.tracking_number === "BLUEDART889900", "Courier AWB tracking number recorded");
    assert(shipData.shipment.delivery_status === "in_transit", "Delivery status marked 'in_transit'");

    // 3. Customer tracking lookup
    const trackRes = await fetch(
      `${BASE_URL}/api/orders/${targetOrderId}?token=${orderData.order.customer_token}`
    );
    assert(trackRes.status === 200, "Customer retrieves own tracking data with secure token");
    const trackData = await trackRes.json();
    assert(trackData.order.status === "shipped", "Order status auto-advanced to 'shipped'");
    assert(trackData.order.shipment.tracking_number === "BLUEDART889900", "Customer sees valid AWB tracking number");
    assert(trackData.order.internal_notes === undefined, "Customer view: internal_notes is STRIPPED");
  } catch (err) {
    assert(false, `Test 7 failed: ${err.message}`);
  }

  // ----------------------------------------------------
  // TEST 8: Studio Local Pickup Workflow & Verification Code
  // ----------------------------------------------------
  console.log("\nTest 8: Studio Local Pickup Workflow & Verification Code");
  try {
    const prodRes = await fetch(`${BASE_URL}/api/products`);
    const prodData = await prodRes.json();
    const activeProductId = prodData.products[0].id;

    const createPickupRes = await fetch(`${BASE_URL}/api/checkout/create-order`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        customerName: "Vikram Malhotra",
        customerEmail: "vikram@malhotra.in",
        customerPhone: "9812345678",
        items: [{ productId: activeProductId, quantity: 1 }],
        deliveryType: "pickup",
      }),
    });
    const pickupOrderData = await createPickupRes.json();
    const pickupOrderId = pickupOrderData.order.id;

    // Update to ready_for_pickup with verification PIN
    const updatePickupRes = await fetch(`${BASE_URL}/api/admin/delivery`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        orderId: pickupOrderId,
        deliveryStatus: "ready_for_pickup",
        pickupConfirmationCode: "PKP-7744",
        deliveryNotes: "Held at Bengaluru Front Desk.",
      }),
    });
    assert(updatePickupRes.status === 200, "Pickup status updated to 'ready_for_pickup'");

    // Customer lookup
    const trackPickupRes = await fetch(
      `${BASE_URL}/api/orders/${pickupOrderId}?token=${pickupOrderData.order.customer_token}`
    );
    const trackPickupData = await trackPickupRes.json();
    assert(trackPickupData.order.status === "ready_for_pickup", "Order status is 'ready_for_pickup'");
    assert(
      trackPickupData.order.shipment.pickup_confirmation_code === "PKP-7744",
      "Customer receives secret pickup PIN for identity verification"
    );
  } catch (err) {
    assert(false, `Test 8 failed: ${err.message}`);
  }

  // ----------------------------------------------------
  // TEST 9: Production Analytics
  // ----------------------------------------------------
  console.log("\nTest 9: Production Analytics Engine");
  try {
    const analyticsRes = await fetch(`${BASE_URL}/api/admin/production/analytics`);
    assert(analyticsRes.status === 200, "Analytics API returned status 200");
    const analyticsData = await analyticsRes.json();
    assert(analyticsData.success === true, "Analytics data returned successfully");
    assert(typeof analyticsData.analytics.average_print_time_hours === "number", "Computed average print time");
    assert(typeof analyticsData.analytics.printer_utilization_percent === "number", "Computed printer utilization %");
    assert(analyticsData.analytics.total_material_consumption_grams > 0, "Accumulated actual material consumption");
    assert(analyticsData.analytics.total_wasted_grams >= 28.0, "Audited scrap & failed print wastage");
    assert(typeof analyticsData.analytics.failed_print_rate_percent === "number", "Computed failure rate %");
  } catch (err) {
    assert(false, `Test 9 failed: ${err.message}`);
  }

  // ----------------------------------------------------
  // TEST 10: Input Validation & Error Handling
  // ----------------------------------------------------
  console.log("\nTest 10: Input Validation & Boundary Checks");
  try {
    // 1. Complete job with invalid negative material grams
    const badCompleteRes = await fetch(
      `${BASE_URL}/api/admin/production/jobs/${testJobId}/complete`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ actualMaterialGrams: -10 }),
      }
    );
    assert(badCompleteRes.status === 400, "Negative material deduction rejected with 400 Bad Request");

    // 2. Log failure with missing required fields
    const badFailureRes = await fetch(`${BASE_URL}/api/admin/production/failures`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ wastedGrams: 0 }),
    });
    assert(badFailureRes.status === 400, "Invalid failure log rejected with 400 Bad Request");
  } catch (err) {
    assert(false, `Test 10 failed: ${err.message}`);
  }

  console.log("\n========================================");
  console.log(`PHASE 4 TESTS COMPLETED: ${testsPassed} PASSED, ${testsFailed} FAILED`);
  console.log("========================================");

  if (testsFailed > 0) {
    process.exit(1);
  }
}

runTests();
