// ============================================================================
// FORMORA 3D — PHASE 10: PRODUCT APPROVAL, PRICING & LAUNCH QA TEST SUITE
// ============================================================================

import assert from "assert";
import fs from "fs";
import path from "path";

const BASE_URL = process.env.TEST_BASE_URL || "http://localhost:3005";

let passed = 0;
let failed = 0;

function it(desc, fn) {
  try {
    fn();
    console.log(`  ✓ ${desc}`);
    passed++;
  } catch (err) {
    console.error(`  ✗ ${desc}`);
    console.error(`    ${err.message}`);
    failed++;
  }
}

async function itAsync(desc, fn) {
  try {
    await fn();
    console.log(`  ✓ ${desc}`);
    passed++;
  } catch (err) {
    console.error(`  ✗ ${desc}`);
    console.error(`    ${err.message}`);
    failed++;
  }
}

console.log("\n=======================================================");
console.log("  FORMORA 3D: PHASE 10 PRODUCT APPROVAL & QA AUDIT");
console.log("=======================================================\n");

async function run() {
  // --------------------------------------------------------------------------
  // MODULE 1: PRODUCT APPROVAL WORKFLOW & 6-POINT CHECKLIST
  // --------------------------------------------------------------------------
  console.log("\n--- MODULE 1: Product Approval Workflow & 6-Point Checklist ---");

  let adminProducts = [];
  await itAsync("Admin API returns 80 products with approval status & checklists", async () => {
    const res = await fetch(`${BASE_URL}/api/products?admin=true`);
    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert(Array.isArray(data.products));
    adminProducts = data.products;
    assert.strictEqual(adminProducts.length, 80);

    for (const p of adminProducts) {
      assert(p.approval_status, `Missing approval_status on ${p.name}`);
      assert(p.approval_checklist, `Missing approval_checklist on ${p.name}`);
      assert.strictEqual(typeof p.approval_checklist.details_confirmed, "boolean");
      assert.strictEqual(typeof p.approval_checklist.real_photos_uploaded, "boolean");
      assert.strictEqual(typeof p.approval_checklist.material_available, "boolean");
      assert.strictEqual(typeof p.approval_checklist.cost_calculation_valid, "boolean");
      assert.strictEqual(typeof p.approval_checklist.selling_price_approved, "boolean");
      assert.strictEqual(typeof p.approval_checklist.delivery_production_correct, "boolean");
    }
  });

  await itAsync("Draft product publication is BLOCKED if 6-point checklist is incomplete", async () => {
    const draft = adminProducts.find((p) => !p.is_published);
    assert(draft, "No draft product found to test publication gate");

    // Attempt to publish without confirming checklist
    const res = await fetch(`${BASE_URL}/api/products/${draft.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_published: true }),
    });

    assert.strictEqual(res.status, 400, "Publication should be rejected with 400 Bad Request");
    const json = await res.json();
    assert(
      json.error && json.error.includes("Cannot publish product until all 6 approval checklist items are confirmed"),
      `Expected checklist validation error message, got: ${json.error}`
    );
  });

  await itAsync("Checklist update action saves progress cleanly", async () => {
    const draft = adminProducts.find((p) => !p.is_published);
    assert(draft);

    const updatedChecklist = {
      ...draft.approval_checklist,
      details_confirmed: true,
      cost_calculation_valid: true,
      material_available: true,
      approval_notes: "Phase 10 automated test audit check.",
    };

    const res = await fetch(`${BASE_URL}/api/products/${draft.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        approval_checklist: updatedChecklist,
      }),
    });

    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert(data.product);
    assert.strictEqual(data.product.approval_checklist.approval_notes, "Phase 10 automated test audit check.");
  });

  it("Draft products remain strictly private from public storefront API", async () => {
    const res = await fetch(`${BASE_URL}/api/products`);
    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert(Array.isArray(data.products));
    assert.strictEqual(data.products.length, 9, "Only 9 verified published products should be exposed to public");
    for (const p of data.products) {
      assert.strictEqual(p.is_published, true);
    }
  });

  // --------------------------------------------------------------------------
  // MODULE 2: PRODUCT PHOTOGRAPHY WORKFLOW & LABELLING
  // --------------------------------------------------------------------------
  console.log("\n--- MODULE 2: Photography Workflow & Illustration Labelling ---");

  it("All 80 products define image alt text and valid aspect ratios", () => {
    let imagesChecked = 0;
    for (const p of adminProducts) {
      assert(p.images && p.images.length > 0, `Product ${p.name} missing images`);
      for (const img of p.images) {
        imagesChecked++;
        assert(img.image_url, `Missing image_url on ${p.name}`);
        assert(img.alt_text && img.alt_text.trim().length > 0, `Missing alt_text on ${p.name}`);
        assert(img.image_type, `Missing image_type on ${p.name}`);
      }
    }
    assert(imagesChecked >= 80, `Expected at least 80 images, found ${imagesChecked}`);
  });

  it("Unmanufactured draft entries are explicitly labelled as concept illustrations", () => {
    const drafts = adminProducts.filter((p) => !p.is_published);
    for (const d of drafts) {
      assert(d.images && d.images.length > 0);
      for (const img of d.images) {
        assert.strictEqual(
          img.is_illustration,
          true,
          `Draft item ${d.name} image must be flagged is_illustration: true`
        );
        assert.strictEqual(
          img.image_type,
          "concept_illustration",
          `Draft item ${d.name} image must be categorized as concept_illustration`
        );
      }
    }
  });

  it("Published verified items are flagged as genuine studio photographs", () => {
    const published = adminProducts.filter((p) => p.is_published);
    for (const pub of published) {
      assert(pub.images && pub.images.length > 0);
      assert.strictEqual(
        pub.images[0].is_illustration,
        false,
        `Published item ${pub.name} must not be flagged is_illustration: true`
      );
      assert.strictEqual(
        pub.images[0].image_type,
        "studio_photo",
        `Published item ${pub.name} primary image must be studio_photo`
      );
    }
  });

  // --------------------------------------------------------------------------
  // MODULE 3: PRODUCT COST AND 13-POINT MODEL VALIDATION
  // --------------------------------------------------------------------------
  console.log("\n--- MODULE 3: 13-Component Cost Model & Confidentiality ---");

  it("All 80 products possess complete 13-component cost profiles", () => {
    for (const p of adminProducts) {
      const cp = p.cost_profile;
      assert(cp, `Product ${p.name} missing cost_profile`);
      assert(cp.material_type, `Missing material_type on ${p.name}`);
      assert(cp.material_grams > 0, `Missing material_grams on ${p.name}`);
      assert(cp.wastage_percent > 0, `Missing wastage_percent on ${p.name}`);
      assert(cp.effective_material_grams > 0, `Missing effective_material_grams on ${p.name}`);
      assert(cp.material_cost_snapshot > 0, `Missing material_cost_snapshot on ${p.name}`);
      assert(cp.print_time_hours > 0, `Missing print_time_hours on ${p.name}`);
      assert(cp.electricity_cost > 0, `Missing electricity_cost on ${p.name}`);
      assert(cp.machine_depreciation_cost > 0, `Missing machine_depreciation_cost on ${p.name}`);
      assert(cp.maintenance_cost > 0, `Missing maintenance_cost on ${p.name}`);
      assert(cp.labour_cost > 0, `Missing labour_cost on ${p.name}`);
      assert(cp.finishing_cost > 0, `Missing finishing_cost on ${p.name}`);
      assert(cp.packaging_cost > 0, `Missing packaging_cost on ${p.name}`);
      assert(cp.failed_print_allowance > 0, `Missing failed_print_allowance on ${p.name}`);
      assert(cp.design_setup_cost > 0, `Missing design_setup_cost on ${p.name}`);
      assert(cp.delivery_handling_cost > 0, `Missing delivery_handling_cost on ${p.name}`);
      assert(cp.total_production_cost > 0, `Missing total_production_cost on ${p.name}`);
      assert(cp.profit_markup_percent > 0, `Missing profit_markup_percent on ${p.name}`);
      assert(cp.suggested_price > 0, `Missing suggested_price on ${p.name}`);
      assert(p.suggested_price > 0, `Missing product.suggested_price on ${p.name}`);
    }
  });

  await itAsync("Public API strictly strips internal cost components and approval checklist", async () => {
    const res = await fetch(`${BASE_URL}/api/products`);
    assert.strictEqual(res.status, 200);
    const data = await res.json();
    for (const p of data.products) {
      assert.strictEqual(p.cost_profile, undefined);
      assert.strictEqual(p.production_cost, undefined);
      assert.strictEqual(p.profit_markup_percent, undefined);
      assert.strictEqual(p.suggested_price, undefined);
      assert.strictEqual(p.approval_checklist, undefined);
      assert.strictEqual(p.electricity_cost, undefined);
      assert.strictEqual(p.machine_cost, undefined);
      assert.strictEqual(p.labour_cost, undefined);
    }
  });

  // --------------------------------------------------------------------------
  // MODULE 4: INVENTORY VALIDATION & LOW-STOCK RULES
  // --------------------------------------------------------------------------
  console.log("\n--- MODULE 4: Inventory Validation & Low-Stock Rules ---");

  it("Zero invented stock across all 71 draft products", () => {
    const drafts = adminProducts.filter((p) => !p.is_published);
    for (const d of drafts) {
      assert.strictEqual(d.stock_quantity, 0, `Draft ${d.name} has fabricated stock ${d.stock_quantity}`);
      assert.strictEqual(d.is_made_to_order, true, `Draft ${d.name} must be made_to_order`);
    }
  });

  it("Published products have valid stock and production availability", () => {
    const published = adminProducts.filter((p) => p.is_published);
    for (const pub of published) {
      assert(typeof pub.stock_quantity === "number");
      assert(typeof pub.is_made_to_order === "boolean");
      assert(pub.material, `Published product ${pub.name} missing material specification`);
    }
  });

  // --------------------------------------------------------------------------
  // MODULE 5: CUSTOMER STOREFRONT END-TO-END TESTING
  // --------------------------------------------------------------------------
  console.log("\n--- MODULE 5: Customer Storefront End-to-End Testing ---");

  const storefrontEndpoints = [
    { url: "/", name: "Homepage" },
    { url: "/products", name: "Product Catalogue" },
    { url: "/category/home-decor", name: "Category: Home Decor" },
    { url: "/category/desk-accessories", name: "Category: Desk Accessories" },
    { url: "/category/everyday-products", name: "Category: Everyday Products" },
    { url: "/category/miniatures-gifts", name: "Category: Miniatures & Gifts" },
    { url: "/cart", name: "Shopping Bag" },
    { url: "/checkout", name: "Checkout Page" },
    { url: "/custom-print", name: "Custom 3D Printing" },
    { url: "/orders/track", name: "Public Order Lookup" },
    { url: "/account", name: "Customer Portal" },
    { url: "/wishlist", name: "Customer Wishlist" },
    { url: "/support", name: "Support Center" },
  ];

  for (const ep of storefrontEndpoints) {
    await itAsync(`Storefront page ${ep.url} (${ep.name}) loads with 200 OK`, async () => {
      const res = await fetch(`${BASE_URL}${ep.url}`);
      assert.strictEqual(res.status, 200);
      const text = await res.text();
      assert(text.length > 200);
    });
  }

  await itAsync("Product search and category filtering work correctly", async () => {
    // Search for phone
    const resSearch = await fetch(`${BASE_URL}/api/products?search=Phone`);
    assert.strictEqual(resSearch.status, 200);
    const searchJson = await resSearch.json();
    assert(searchJson.products.length > 0);
    assert(searchJson.products.some((p) => p.name.includes("Phone")));

    // Filter by desk-accessories
    const resCat = await fetch(`${BASE_URL}/api/products?category=desk-accessories`);
    assert.strictEqual(resCat.status, 200);
    const catJson = await resCat.json();
    assert(catJson.products.length > 0);
  });

  // --------------------------------------------------------------------------
  // MODULE 6: LEGAL AND BUSINESS INFORMATION REVIEW
  // --------------------------------------------------------------------------
  console.log("\n--- MODULE 6: Legal, Policy & Business Review ---");

  await itAsync("Admin settings API returns unapproved policies in draft status", async () => {
    const res = await fetch(`${BASE_URL}/api/admin/settings`);
    assert.strictEqual(res.status, 200);
    const json = await res.json();
    const settings = json.settings || json;

    assert(settings.business_name);
    assert(settings.studio_address);
    assert.strictEqual(settings.policies_status, "draft");
    assert(
      settings.legal_disclaimer &&
      settings.legal_disclaimer.includes("draft operational templates")
    );
  });

  // --------------------------------------------------------------------------
  // MODULE 7: AUDIT API VERIFICATION
  // --------------------------------------------------------------------------
  console.log("\n--- MODULE 7: Products Audit Dashboard API ---");

  await itAsync("GET /api/admin/products/audit returns verified launch QA metrics", async () => {
    const res = await fetch(`${BASE_URL}/api/admin/products/audit`);
    assert.strictEqual(res.status, 200);
    const audit = await res.json();
    assert(audit.success);
    assert.strictEqual(audit.summary.total_products, 80);
    assert.strictEqual(audit.summary.published_count, 9);
    assert.strictEqual(audit.summary.draft_count, 71);
    assert.strictEqual(audit.cost_and_pricing.products_with_cost_profiles, 80);
    assert.strictEqual(audit.cost_and_pricing.profiles_with_all_13_components, 80);
    assert.strictEqual(audit.inventory_validation.invented_stock_violations, 0);
    assert.strictEqual(audit.photography_workflow.images_with_alt_text, audit.photography_workflow.total_images);
  });

  // --------------------------------------------------------------------------
  // SUMMARY
  // --------------------------------------------------------------------------
  console.log("\n=======================================================");
  console.log(`  PHASE 10 QA AUDIT RESULTS: ${passed} PASSED, ${failed} FAILED`);
  console.log("=======================================================\n");

  if (failed > 0) {
    process.exit(1);
  }
}

run().catch((err) => {
  console.error("Test execution failed with fatal error:", err);
  process.exit(1);
});

