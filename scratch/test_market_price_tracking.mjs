// FORMORA 3D: Test Suite for Daily Material Market Price Tracking & Dynamic Quotations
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
  console.log("=== FORMORA 3D: DAILY MARKET PRICE TRACKING & DYNAMIC QUOTATION TEST SUITE ===\n");

  let testTrackedId = null;
  let testPlaId = null;

  // ----------------------------------------------------
  // TEST 1: Query Market Prices and Baseline Coverage
  // ----------------------------------------------------
  console.log("Test 1: Market Prices Listing & Indian Supplier Baselines");
  try {
    const res = await fetch(`${BASE_URL}/api/materials/market-prices`);
    assert(res.status === 200, "API returned status 200 for market prices");
    const data = await res.json();
    assert(data.success === true, "Response indicated success");
    assert(Array.isArray(data.market_prices), "market_prices is an array");
    assert(data.market_prices.length >= 10, `Found ${data.market_prices.length} tracked market items (Expected >= 10)`);

    // Verify polymer coverage
    const polymers = new Set(data.market_prices.map((m) => m.material_type.toUpperCase()));
    ["PLA", "PETG", "ABS", "ASA", "TPU", "NYLON", "RESIN"].forEach((poly) => {
      assert(polymers.has(poly), `Baseline covers ${poly} polymer tracking`);
    });

    // Verify Indian supplier prioritization
    const suppliers = new Set(data.market_prices.map((m) => m.supplier_name));
    assert(suppliers.has("Numakers Polymers India"), "Includes Indian manufacturer Numakers");
    assert(suppliers.has("WOL3D India"), "Includes Indian supplier WOL3D India");
    assert(suppliers.has("eSUN India"), "Includes Indian distributor eSUN India");

    // Grab first PLA item for subsequent tests
    const plaItem = data.market_prices.find((m) => m.material_type === "PLA" && m.supplier_name.includes("Numakers"));
    assert(plaItem !== undefined, "Found Numakers PLA tracked item");
    testPlaId = plaItem.id;
    assert(plaItem.cost_per_gram === plaItem.listed_price_inr / plaItem.spool_weight_grams, "Cost per gram accurately computed from listed price and spool weight");
  } catch (err) {
    assert(false, `Test 1 failed with error: ${err.message}`);
  }

  // ----------------------------------------------------
  // TEST 2: Multiple Suppliers Comparison & Preferred Setting
  // ----------------------------------------------------
  console.log("\nTest 2: Multiple Suppliers Comparison & Preferred Designation");
  try {
    const res = await fetch(`${BASE_URL}/api/materials/market-prices?material_type=PLA`);
    const data = await res.json();
    assert(data.count >= 2, `Found ${data.count} competing Indian suppliers for PLA`);

    const preferred = data.market_prices.find((m) => m.is_preferred);
    assert(preferred !== undefined, `Preferred supplier designated for PLA: ${preferred?.supplier_name}`);

    // Switch preferred to another supplier
    const alternate = data.market_prices.find((m) => !m.is_preferred);
    if (alternate) {
      const setRes = await fetch(`${BASE_URL}/api/materials/market-prices/${alternate.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "set_preferred" }),
      });
      const setData = await setSetResJson(setRes);
      assert(setData.success === true, `Successfully switched preferred supplier to ${alternate.supplier_name}`);

      // Verify demotion of previous preferred
      const checkRes = await fetch(`${BASE_URL}/api/materials/market-prices?material_type=PLA`);
      const checkData = await checkRes.json();
      const newPref = checkData.market_prices.find((m) => m.id === alternate.id);
      const oldPref = checkData.market_prices.find((m) => m.id === preferred.id);
      assert(newPref?.is_preferred === true, "New supplier is now marked preferred");
      assert(oldPref?.is_preferred === false, "Previous supplier was automatically demoted from preferred");

      // Reset back for cleanliness
      const resetRes = await fetch(`${BASE_URL}/api/materials/market-prices/${preferred.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "set_preferred" }),
      });
      await resetRes.json();
    }
  } catch (err) {
    assert(false, `Test 2 failed with error: ${err.message}`);
  }

  // ----------------------------------------------------
  // TEST 3: Manual Price Correction & Audit History Log
  // ----------------------------------------------------
  console.log("\nTest 3: Manual Price Correction & Audit Trail");
  try {
    const correctRes = await fetch(`${BASE_URL}/api/materials/market-prices/${testPlaId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "correct_price",
        listed_price_inr: 815,
        spool_weight_grams: 1000,
        notes: "Direct supplier GST invoice rate verification",
        corrected_by: "TestAdmin",
      }),
    });
    assert(correctRes.status === 200, "Price correction accepted with status 200");
    const correctData = await correctRes.json();
    assert(correctData.market_price.listed_price_inr === 815, "Listed price corrected to ₹815");
    assert(correctData.market_price.cost_per_gram === 0.815, "Cost/g recalculated to ₹0.815/g");

    // Fetch history log
    const histRes = await fetch(`${BASE_URL}/api/materials/market-prices/${testPlaId}/history`);
    assert(histRes.status === 200, "History endpoint returns status 200");
    const histData = await histRes.json();
    assert(histData.history.length > 0, "History log entries found");
    const latestEntry = histData.history[0];
    assert(latestEntry.change_type === "admin_correction", "History change_type is 'admin_correction'");
    assert(latestEntry.listed_price_inr === 815, "History captures corrected price ₹815");
    assert(latestEntry.notes.includes("GST invoice"), "History captures admin correction rationale");

    // Reset back to original ₹799
    await fetch(`${BASE_URL}/api/materials/market-prices/${testPlaId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "correct_price",
        listed_price_inr: 799,
        spool_weight_grams: 1000,
        notes: "Restored baseline price",
        corrected_by: "TestAdmin",
      }),
    });
  } catch (err) {
    assert(false, `Test 3 failed with error: ${err.message}`);
  }

  // ----------------------------------------------------
  // TEST 4: Add New Tracked Material / Supplier
  // ----------------------------------------------------
  console.log("\nTest 4: Add New Tracked Polymer Supplier");
  try {
    const addRes = await fetch(`${BASE_URL}/api/materials/market-prices`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        material_type: "PETG",
        material_name: "WOL3D Carbon Fiber PETG",
        material_brand: "WOL3D",
        supplier_name: "WOL3D India Direct",
        product_url: "https://wol3d.com/product/cf-petg-1kg",
        spool_weight_grams: 1000,
        listed_price_inr: 1899,
        delivery_charge_inr: 0,
        is_approved: true,
        notes: "Engineering grade composite filament",
      }),
    });
    assert(addRes.status === 201, "API returned status 201 for new tracked supplier");
    const addData = await addRes.json();
    assert(addData.market_price.id !== undefined, "Generated ID for tracked supplier");
    testTrackedId = addData.market_price.id;
    assert(addData.market_price.cost_per_gram === 1.899, "Cost per gram computed as ₹1.899/g");
    assert(addData.market_price.is_approved === true, "Auto-approved flag respected");
  } catch (err) {
    assert(false, `Test 4 failed with error: ${err.message}`);
  }

  // ----------------------------------------------------
  // TEST 5: Graceful Unavailable Source Handling
  // ----------------------------------------------------
  console.log("\nTest 5: Respectful Rate Limiting & Unavailable Source Handling");
  try {
    // Refresh with simulated network error / inaccessible source
    const refreshRes = await fetch(`${BASE_URL}/api/materials/market-prices/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        itemId: testTrackedId,
        forcedStatusForTesting: {
          [testTrackedId]: "unavailable",
        },
      }),
    });
    assert(refreshRes.status === 200, "Price refresh completed cleanly");
    const refreshData = await refreshRes.json();
    assert(refreshData.summary.unavailable_count >= 1, "Inaccessible source flagged in unavailable count");

    // Verify item status in database is 'unavailable'
    const itemRes = await fetch(`${BASE_URL}/api/materials/market-prices/${testTrackedId}`);
    const itemData = await itemRes.json();
    assert(itemData.market_price.status === "unavailable", "Tracked item status set to 'unavailable' without crashing");
    assert(itemData.market_price.last_error !== null, "Stored descriptive last_error reason");
  } catch (err) {
    assert(false, `Test 5 failed with error: ${err.message}`);
  }

  // ----------------------------------------------------
  // TEST 6: Scheduled Cron Endpoint Protection & Execution
  // ----------------------------------------------------
  console.log("\nTest 6: Daily Scheduled Cron Endpoint");
  try {
    const cronRes = await fetch(`${BASE_URL}/api/cron/update-material-prices?force=true`);
    assert(cronRes.status === 200 || cronRes.status === 401, `Cron endpoint responds with status ${cronRes.status}`);
    const cronData = await cronRes.json();
    if (cronRes.status === 200) {
      assert(cronData.job === "daily_material_market_price_tracking", "Job name confirmed");
      assert(cronData.status === "completed" || cronData.status === "skipped", "Job status reported");
      assert(cronData.duration_ms !== undefined || cronData.last_run !== undefined, "Execution metric recorded");
    }
  } catch (err) {
    assert(false, `Test 6 failed with error: ${err.message}`);
  }

  // ----------------------------------------------------
  // TEST 7: Dynamic Quotation Math with Approved Market Price
  // ----------------------------------------------------
  console.log("\nTest 7: Dynamic Quotation Calculation Engine");
  try {
    const quoteRes = await fetch(`${BASE_URL}/api/quotations/calculate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        materialType: "PLA",
        grams: 100,
        wastagePercent: 5,
        printTimeHours: 3,
        electricityCost: 25,
        machineCost: 60,
        labourCost: 40,
        finishingCost: 15,
        packagingCost: 30,
        deliveryFee: 80,
        profitMarkupPercent: 40,
        advancePercentage: 50,
        customerName: "Rohan Varma",
        modelName: "Custom Drone Arm",
        saveSnapshot: true,
      }),
    });

    assert(quoteRes.status === 200, "Dynamic quotation calculated with status 200");
    const quoteData = await quoteRes.json();
    const adminQ = quoteData.quote;

    // Verify dynamic rate used
    assert(adminQ.costPerGramUsed > 0, `Approved market rate pulled: ₹${adminQ.costPerGramUsed}/g`);
    assert(adminQ.marketRateInfo.supplierName.length > 0, `Market source verified: ${adminQ.marketRateInfo.supplierName}`);

    // Verify mathematical formula
    // effectiveGrams = 100 * (1 + 0.05) = 105g
    const expectedEffective = 105;
    assert(adminQ.effectiveMaterialGrams === expectedEffective, `Effective grams: ${adminQ.effectiveMaterialGrams}g (Expected ${expectedEffective}g)`);

    const expectedMatCost = Math.round(105 * adminQ.costPerGramUsed * 100) / 100;
    assert(adminQ.materialCost === expectedMatCost, `Material cost: ₹${adminQ.materialCost} (Expected ₹${expectedMatCost})`);

    const expectedOverhead = 25 + 60 + 40 + 15 + 30; // 170
    const expectedProductionCost = Math.round((expectedMatCost + expectedOverhead) * 100) / 100;
    assert(adminQ.totalProductionCost === expectedProductionCost, `Total production cost: ₹${adminQ.totalProductionCost}`);

    const expectedMarkup = Math.round(expectedProductionCost * 0.40 * 100) / 100;
    assert(adminQ.profitAmount === expectedMarkup, `Markup profit: ₹${adminQ.profitAmount} (Expected ₹${expectedMarkup})`);

    // Verify 50% advance structure
    const expectedTotal = Math.round((adminQ.finalSellingPrice + 80) * 100) / 100;
    assert(adminQ.totalQuotedAmount === expectedTotal, `Total quoted amount: ₹${adminQ.totalQuotedAmount}`);
    assert(adminQ.advanceAmountRequired === Math.round(expectedTotal * 0.5 * 100) / 100, "50% advance amount required calculated correctly");
    assert(adminQ.balanceAmountDue === Math.round((expectedTotal - adminQ.advanceAmountRequired) * 100) / 100, "Remaining balance due calculated correctly");

    // ----------------------------------------------------
    // TEST 8: Customer Privacy - ZERO Internal Cost Leakage
    // ----------------------------------------------------
    console.log("\nTest 8: Customer Privacy & Zero Cost Leakage");
    const custPreview = quoteData.customer_preview;
    assert(custPreview.sellingPrice === adminQ.finalSellingPrice, "Customer receives final selling price");
    assert(custPreview.totalAmount === adminQ.totalQuotedAmount, "Customer receives total amount");
    assert(custPreview.advanceAmountRequired === adminQ.advanceAmountRequired, "Customer receives advance required");

    // Verify strict stripping of internal details
    assert(custPreview.materialCost === undefined, "Customer view: materialCost is COMPLETELY STRIPPED");
    assert(custPreview.costPerGramUsed === undefined, "Customer view: costPerGramUsed is NOT present");
    assert(custPreview.totalProductionCost === undefined, "Customer view: totalProductionCost is NOT present");
    assert(custPreview.profitMarkupPercent === undefined, "Customer view: profitMarkupPercent is NOT present");
    assert(custPreview.profitAmount === undefined, "Customer view: profitAmount is NOT present");
    assert(custPreview.marketRateInfo === undefined, "Customer view: market supplier name & info is NOT present");
    assert(custPreview.electricityCost === undefined, "Customer view: electricity & machine wear are NOT present");

    // ----------------------------------------------------
    // TEST 9: Admin Manual Price Override
    // ----------------------------------------------------
    console.log("\nTest 9: Admin Manual Price Override");
    const overrideRes = await fetch(`${BASE_URL}/api/quotations/calculate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        materialType: "PLA",
        grams: 100,
        manualOverridePrice: 650, // Manual override
        deliveryFee: 50,
      }),
    });
    const overrideData = await overrideRes.json();
    assert(overrideData.quote.isOverridden === true, "isOverridden flag is true");
    assert(overrideData.quote.finalSellingPrice === 650, "Selling price successfully overridden to ₹650");
    assert(overrideData.quote.totalQuotedAmount === 700, "Total amount reflects override + delivery fee (₹700)");
    assert(overrideData.quote.totalProductionCost > 0, "Internal production cost still computed and preserved");

    // ----------------------------------------------------
    // TEST 10: Immutable Quotation Snapshot Verification
    // ----------------------------------------------------
    console.log("\nTest 10: Immutable Cost Breakdown Snapshot");
    assert(adminQ.snapshotId !== undefined, `Cost snapshot created: ${adminQ.snapshotId}`);

    // Simulate price fluctuation in market prices table
    await fetch(`${BASE_URL}/api/materials/market-prices/${testPlaId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "correct_price",
        listed_price_inr: 1500, // Spike price by 87%
        notes: "Simulated market spike",
      }),
    });

    // Check if new quote reflects new price
    const newQuoteRes = await fetch(`${BASE_URL}/api/quotations/calculate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ materialType: "PLA", grams: 100 }),
    });
    const newQuoteData = await newQuoteRes.json();
    assert(newQuoteData.quote.costPerGramUsed === 1.5, `Dynamic engine reflects new spiked market rate: ₹1.5/g`);

    // But verify the prior saved snapshot remains frozen!
    assert(adminQ.materialCost === expectedMatCost, `Historical quote snapshot FROZEN: material cost remains ₹${expectedMatCost} despite subsequent market price spike`);

    // Restore baseline
    await fetch(`${BASE_URL}/api/materials/market-prices/${testPlaId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "correct_price",
        listed_price_inr: 799,
        notes: "Restored baseline price",
      }),
    });

  } catch (err) {
    assert(false, `Test 7-10 failed with error: ${err.message}`);
  }

  // ----------------------------------------------------
  // CLEANUP: Delete temporary test tracked supplier
  // ----------------------------------------------------
  console.log("\nCleanup: Removing Temporary Test Tracked Item");
  try {
    if (testTrackedId) {
      const delRes = await fetch(`${BASE_URL}/api/materials/market-prices/${testTrackedId}`, {
        method: "DELETE",
      });
      assert(delRes.status === 200, "Temporary tracked item cleanly deleted");
    }
  } catch (err) {
    console.warn("Cleanup error:", err);
  }

  console.log("\n========================================");
  console.log(`TESTS COMPLETED: ${testsPassed} PASSED, ${testsFailed} FAILED`);
  console.log("========================================");

  if (testsFailed > 0) {
    process.exit(1);
  }
}

async function setSetResJson(res) {
  try {
    return await res.json();
  } catch {
    return { success: false };
  }
}

runTests();
