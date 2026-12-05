// Test 8 core product lifecycle features
const BASE_URL = process.env.BASE_URL || "http://localhost:3005";

async function runLifecycleTests() {
  console.log("=== VERIFYING 8 PRODUCT MANAGEMENT FEATURES (REGRESSION CHECK) ===\n");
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
    // 1. Product creation
    console.log("Feature 1: Product Creation");
    const testProd = {
      name: "Minimalist Dual Hex Pen Holder",
      slug: "minimalist-dual-hex-pen-holder",
      description: "Dual compartment desk organizer with hexagonal honey-comb pattern.",
      category_id: "desk-accessories",
      material: "FORMORA Tough PLA+",
      price: 349,
      discount_price: 399,
      colors: ["Slate Grey", "Alabaster White"],
      dimensions: "90 × 80 × 105 mm",
      weight_grams: 85,
      stock_quantity: 12,
      is_made_to_order: false,
      estimated_print_time_hours: 2.5,
      is_featured: true,
      is_published: true,
      image_urls: [
        "https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=800&q=80",
      ],
    };

    const createRes = await fetch(`${BASE_URL}/api/products`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(testProd),
    });
    const createData = await createRes.json();
    assert(createRes.status === 201, "Product created with status 201");
    const prodId = createData.product?.id;
    const prodSlug = createData.product?.slug;
    assert(Boolean(prodId), `Product ID generated: ${prodId}`);

    // 2. Dynamic slug lookup
    console.log("\nFeature 2: Dynamic Slug Lookup");
    const slugLookupRes = await fetch(`${BASE_URL}/api/products/${prodSlug}?admin=true`);
    const slugLookupData = await slugLookupRes.json();
    assert(slugLookupRes.status === 200, "Look up product by unique URL slug succeeds");
    assert(slugLookupData.product?.id === prodId, "Returned product ID matches");

    // 3. Category filtering
    console.log("\nFeature 3: Category Filtering");
    const catRes = await fetch(`${BASE_URL}/api/products?category=desk-accessories&admin=true`);
    const catData = await catRes.json();
    assert(catRes.status === 200, "Filter by category returns status 200");
    const foundInCat = catData.products.some((p) => p.id === prodId);
    assert(foundInCat, "Newly created product found within filtered category results");

    // 4. Product editing
    console.log("\nFeature 4: Product Editing");
    const editRes = await fetch(`${BASE_URL}/api/products/${prodId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        price: 379,
        description: "Updated description: Reinforced base and weighted bottom.",
      }),
    });
    const editData = await editRes.json();
    assert(editRes.status === 200, "Product update returns status 200");
    assert(editData.product?.price === 379, "Updated price persisted");
    assert(
      editData.product?.description.includes("Reinforced base"),
      "Updated description persisted"
    );

    // 5. Publish / Unpublish toggle
    console.log("\nFeature 5: Publish / Unpublish Toggle");
    // Unpublish
    await fetch(`${BASE_URL}/api/products/${prodId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_published: false }),
    });
    // Public fetch should not find unpublished product
    const publicUnpublished = await fetch(`${BASE_URL}/api/products/${prodId}`);
    assert(
      publicUnpublished.status === 404,
      "Unpublished product is hidden from public storefront lookups (404)"
    );
    // Re-publish
    await fetch(`${BASE_URL}/api/products/${prodId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_published: true }),
    });
    const publicPublished = await fetch(`${BASE_URL}/api/products/${prodId}`);
    assert(
      publicPublished.status === 200,
      "Re-published product is instantly visible on public storefront"
    );

    // 6. Product duplication
    console.log("\nFeature 6: Product Duplication");
    const dupRes = await fetch(`${BASE_URL}/api/products/${prodId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "duplicate" }),
    });
    const dupData = await dupRes.json();
    assert(dupRes.status === 201, "Duplicate action returns status 201");
    const dupProduct = dupData.product;
    assert(dupProduct?.id !== prodId, "Duplicated product gets new unique ID");
    assert(
      dupProduct?.slug !== prodSlug,
      `Duplicated product gets unique slug: ${dupProduct?.slug}`
    );
    assert(
      dupProduct?.name.includes("(Copy)"),
      "Duplicated product name includes (Copy) identifier"
    );
    assert(
      dupProduct?.is_published === false,
      "Duplicated product defaults safely to Draft status"
    );

    // 7. Safe deletion (soft delete)
    console.log("\nFeature 7: Safe Deletion");
    const delRes = await fetch(`${BASE_URL}/api/products/${dupProduct.id}`, {
      method: "DELETE",
    });
    assert(delRes.status === 200, "DELETE API returns status 200");
    const checkDeleted = await fetch(`${BASE_URL}/api/products/${dupProduct.id}?admin=true`);
    assert(
      checkDeleted.status === 404,
      "Deleted product excluded from active lookups (soft delete preserved)"
    );

    // Clean up primary test product
    await fetch(`${BASE_URL}/api/products/${prodId}`, { method: "DELETE" });

    // 8. Image upload validation
    console.log("\nFeature 8: Image Upload Validation");
    // Invalid mime type test
    const fakeTextFile = new Blob(["not an image"], { type: "text/plain" });
    const formData = new FormData();
    formData.append("file", fakeTextFile, "malicious.txt");
    const uploadRes = await fetch(`${BASE_URL}/api/admin/upload`, {
      method: "POST",
      body: formData,
    });
    assert(
      uploadRes.status === 400,
      "Upload rejects non-image mime types with 400 Bad Request"
    );

    console.log(`\n========================================`);
    console.log(`8 LIFECYCLE FEATURES VERIFIED: ${passed} PASSED, ${failed} FAILED`);
    console.log(`========================================\n`);

    if (failed > 0) process.exit(1);
  } catch (err) {
    console.error("Lifecycle test exception:", err);
    process.exit(1);
  }
}

runLifecycleTests();

