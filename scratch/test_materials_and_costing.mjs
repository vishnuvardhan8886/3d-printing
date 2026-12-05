// Comprehensive Integration Test Suite: Material Management and Automatic Costing System
const BASE_URL = process.env.BASE_URL || "http://localhost:3005";

async function runTests() {
  console.log("=== FORMORA 3D: MATERIAL MANAGEMENT & PRICING TEST SUITE ===\n");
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
    // ----------------------------------------------------
    // TEST 1: Material Creation & Auto Cost-Per-Gram
    // ----------------------------------------------------
    console.log("Test 1: Create New Material & Verify Auto Cost-Per-Gram Calculation");
    const matPayload = {
      name: "Prusa Galaxy Black PLA",
      type: "PLA",
      brand: "Prusament",
      color: "Galaxy Black",
      purchase_price: 1200,
      spool_weight_grams: 1000,
      min_stock_threshold_grams: 400,
      supplier_name: "Prusa Research Direct",
      notes: "Glittering metallic additive for signature desktop products.",
    };

    const createMatRes = await fetch(`${BASE_URL}/api/materials`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(matPayload),
    });
    const createMatData = await createMatRes.json();
    assert(createMatRes.status === 201, "API returned status 201 for material creation");
    assert(createMatData.material?.name === matPayload.name, "Material name saved properly");
    assert(createMatData.material?.brand === "Prusament", "Material brand saved properly");
    assert(
      Math.abs(createMatData.material?.cost_per_gram - 1.2) < 0.001,
      `Cost per gram auto-calculated: ₹${createMatData.material?.cost_per_gram}/g (Expected ₹1.2/g)`
    );
    const createdMatId = createMatData.material?.id;

    // ----------------------------------------------------
    // TEST 2: Material Purchase Recording & Stock Increment
    // ----------------------------------------------------
    console.log("\nTest 2: Record Spool Purchase & Verify Inventory Increment");
    const initialStock = createMatData.material?.current_stock_grams || 1000;
    const purchasePayload = {
      material_id: createdMatId,
      purchase_date: new Date().toISOString().split("T")[0],
      supplier_name: "Prusa Research Direct",
      brand: "Prusament",
      purchase_price: 2200, // Discounted bulk order of 2kg
      weight_grams: 2000,
      invoice_number: "INV-PRUSA-8812",
      notes: "Batch restock of 2x 1kg spools",
    };

    const purchaseRes = await fetch(`${BASE_URL}/api/materials/purchases`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(purchasePayload),
    });
    const purchaseData = await purchaseRes.json();
    assert(purchaseRes.status === 201, "Purchase recorded with status 201");
    assert(
      Math.abs(purchaseData.purchase?.cost_per_gram - 1.1) < 0.001,
      `Purchase batch cost/g: ₹${purchaseData.purchase?.cost_per_gram}/g (Expected ₹1.1/g)`
    );

    // Verify material stock incremented
    const getMatRes = await fetch(`${BASE_URL}/api/materials/${createdMatId}`);
    const getMatData = await getMatRes.json();
    const expectedStock = initialStock + 2000;
    assert(
      getMatData.material?.current_stock_grams === expectedStock,
      `Stock updated correctly: ${getMatData.material?.current_stock_grams}g (Expected ${expectedStock}g)`
    );

    // ----------------------------------------------------
    // TEST 3: Product Cost Calculation & Multi-Material Support
    // ----------------------------------------------------
    console.log("\nTest 3: Production Cost Calculation with Multi-Material Support");
    // Product with 2 materials:
    // Material 1: 150g Prusament PLA @ ₹1.10/g with 5% waste -> 157.5g eff -> ₹173.25
    // Material 2: 40g PVA Soluble Support @ ₹2.50/g with 10% waste -> 44g eff -> ₹110.00
    // Total Material Cost: ₹283.25
    // Overheads: Electricity ₹20, Machine ₹30, Labour ₹50, Finishing ₹25, Packaging ₹30, Other ₹10 = ₹165.00
    // Total Production Cost: ₹283.25 + ₹165.00 = ₹448.25
    // Profit Markup: 50% -> Profit = ₹224.13
    // Suggested Selling Price: ₹448.25 * 1.50 = ₹672.38 -> Round to ₹672
    // Profit Margin: (224.13 / 672.38) * 100 = 33.33%

    const multiMatProductPayload = {
      name: "Architectural Spiral Pavilion",
      slug: `spiral-pavilion-${Date.now()}`,
      description: "Complex overhang geometry printed with soluble PVA support structures.",
      category_id: "home-decor",
      material: "Prusament PLA & PVA Support",
      price: 699, // Admin override (₹699 vs suggested ₹672)
      discount_price: 799,
      colors: ["Galaxy Black", "Natural Translucent"],
      dimensions: "120 × 120 × 160 mm",
      weight_grams: 190,
      stock_quantity: 5,
      is_made_to_order: false,
      estimated_print_time_hours: 6.5,
      is_featured: true,
      is_published: true,
      image_urls: [
        "https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=800&q=80",
      ],
      cost_profile: {
        material_id: createdMatId,
        material_grams: 190,
        wastage_percent: 5,
        effective_material_grams: 201.5,
        material_cost_snapshot: 283.25,
        print_time_hours: 6.5,
        electricity_cost: 20,
        machine_cost: 30,
        labour_cost: 50,
        finishing_cost: 25,
        packaging_cost: 30,
        other_expenses: 10,
        total_production_cost: 448.25,
        profit_markup_percent: 50,
        suggested_price: 672,
        manual_override_price: 699,
        multi_materials: [
          {
            material_id: createdMatId,
            name: "Prusa Galaxy Black PLA",
            brand: "Prusament",
            grams: 150,
            wastagePercent: 5,
            effectiveGrams: 157.5,
            costPerGram: 1.1,
            cost: 173.25,
            role: "Primary Build Structure",
          },
          {
            material_id: "m-pva-soluble",
            name: "PVA Soluble Support",
            brand: "eSUN",
            grams: 40,
            wastagePercent: 10,
            effectiveGrams: 44.0,
            costPerGram: 2.5,
            cost: 110.0,
            role: "Soluble Support Lattice",
          },
        ],
      },
    };

    const createProdRes = await fetch(`${BASE_URL}/api/products`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(multiMatProductPayload),
    });
    const createProdData = await createProdRes.json();
    assert(createProdRes.status === 201, "Multi-material product created successfully");
    const createdProdId = createProdData.product?.id;
    assert(Boolean(createdProdId), `Product ID assigned: ${createdProdId}`);

    // Verify admin can view cost_profile
    const adminGetProdRes = await fetch(`${BASE_URL}/api/products/${createdProdId}?admin=true`);
    const adminGetProdData = await adminGetProdRes.json();
    const adminProd = adminGetProdData.product;
    assert(Boolean(adminProd?.cost_profile), "Admin can access full internal cost_profile");
    assert(
      adminProd?.cost_profile?.multi_materials?.length === 2,
      "Multi-material breakdown array persisted with 2 materials"
    );
    assert(
      adminProd?.cost_profile?.total_production_cost === 448.25,
      `Internal production cost preserved: ₹${adminProd?.cost_profile?.total_production_cost}`
    );
    assert(
      adminProd?.cost_profile?.manual_override_price === 699,
      `Manual override price preserved: ₹${adminProd?.cost_profile?.manual_override_price}`
    );

    // ----------------------------------------------------
    // TEST 4: Customer Protection - Internal Costs NEVER Leaked
    // ----------------------------------------------------
    console.log("\nTest 4: Customer Data Privacy & Security (Zero Cost/Profit Leakage)");
    const publicGetProdRes = await fetch(`${BASE_URL}/api/products/${createdProdId}`);
    const publicGetProdData = await publicGetProdRes.json();
    const publicProd = publicGetProdData.product;

    assert(publicProd.price === 699, "Customer sees storefront selling price (₹699)");
    assert(publicProd.cost_profile === undefined, "Customer response: cost_profile is COMPLETELY STRIPPED");
    assert(publicProd.production_cost === undefined, "Customer response: production_cost is NOT present");
    assert(publicProd.profit_markup_percent === undefined, "Customer response: profit_markup is NOT present");
    assert(publicProd.profit_amount === undefined, "Customer response: profit_amount is NOT present");

    const publicListRes = await fetch(`${BASE_URL}/api/products`);
    const publicListData = await publicListRes.json();
    const anyLeaked = publicListData.products.some(
      (p) => p.cost_profile !== undefined || p.production_cost !== undefined
    );
    assert(!anyLeaked, "Catalog listing: 100% of products sanitized with zero internal cost exposure");

    // ----------------------------------------------------
    // TEST 5: Cost Breakdown Snapshots & Freeze Immutability
    // ----------------------------------------------------
    console.log("\nTest 5: Order Cost Breakdown Snapshot Immutability");
    const snapshotInput = {
      entityType: "order",
      entityId: `ord-test-${Date.now()}`,
      itemId: `item-${Date.now()}`,
      productId: createdProdId,
      productName: adminProd.name,
      sellingPrice: 699,
      costCalculation: {
        materialCost: 283.25,
        totalMaterialGrams: 190,
        effectiveMaterialGrams: 201.5,
        materialsBreakdown: adminProd.cost_profile.multi_materials,
        electricityCost: 20,
        machineCost: 30,
        labourCost: 50,
        finishingCost: 25,
        packagingCost: 30,
        otherExpenses: 10,
        totalProductionCost: 448.25,
        profitMarkupPercent: 50,
        profitAmount: 224.13,
        suggestedSellingPrice: 672,
        profitMarginPercent: 33.33,
        unitPrice: 672,
        totalBatchPrice: 672,
      },
    };

    const snapRes = await fetch(`${BASE_URL}/api/admin/snapshots`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(snapshotInput),
    });
    const snapData = await snapRes.json();
    assert(snapRes.status === 201, "Cost snapshot created for order");
    assert(
      snapData.snapshot?.totalProductionCost === 448.25,
      `Snapshot recorded production cost: ₹${snapData.snapshot?.totalProductionCost}`
    );

    // Now simulate Material Price Surge in the database:
    // Prusament PLA price doubles from ₹1.1/g to ₹3.0/g
    console.log("  Simulating 200% material price surge in catalog...");
    await fetch(`${BASE_URL}/api/materials/${createdMatId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        purchase_price: 3000,
        spool_weight_grams: 1000,
      }),
    });

    // Verify catalog material price updated
    const updatedMatRes = await fetch(`${BASE_URL}/api/materials/${createdMatId}`);
    const updatedMatData = await updatedMatRes.json();
    assert(
      Math.abs(updatedMatData.material?.cost_per_gram - 3.0) < 0.001,
      `Catalog material price surged to: ₹${updatedMatData.material?.cost_per_gram}/g`
    );

    // Retrieve order cost snapshot and verify it was NOT affected by the material price change
    const checkSnapRes = await fetch(
      `${BASE_URL}/api/admin/snapshots?type=order&id=${snapshotInput.entityId}`
    );
    const checkSnapData = await checkSnapRes.json();
    assert(
      checkSnapData.snapshot?.totalProductionCost === 448.25,
      `Snapshot IMMUTABLE: production cost remains exactly ₹${checkSnapData.snapshot?.totalProductionCost} despite material price surge`
    );
    assert(
      checkSnapData.snapshot?.totalMaterialCost === 283.25,
      `Snapshot material cost remains frozen at ₹${checkSnapData.snapshot?.totalMaterialCost}`
    );

    // ----------------------------------------------------
    // CLEANUP
    // ----------------------------------------------------
    console.log("\nCleanup: Soft deleting test product...");
    const delRes = await fetch(`${BASE_URL}/api/products/${createdProdId}`, { method: "DELETE" });
    assert(delRes.status === 200, "DELETE API returned 200 success");
    const verifyDel = await fetch(`${BASE_URL}/api/products/${createdProdId}?admin=true`);
    assert(verifyDel.status === 404, "Test product safely removed from catalog (returns 404)");

    console.log(`\n========================================`);
    console.log(`MATERIAL & PRICING TESTS COMPLETED: ${passed} PASSED, ${failed} FAILED`);
    console.log(`========================================\n`);

    if (failed > 0) process.exit(1);
  } catch (err) {
    console.error("Test execution exception:", err);
    process.exit(1);
  }
}

runTests();
