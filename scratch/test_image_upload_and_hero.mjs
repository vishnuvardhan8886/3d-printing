import assert from "assert";
import fs from "fs";
import path from "path";

const BASE_URL = "http://localhost:3005";

async function runTests() {
  console.log("=== VIFORGE 3D IMAGE INTEGRITY & GALLERY UPLOAD TEST ===");

  // Test 1: Verify /images/hero-showcase.svg is served cleanly
  console.log("\n[Test 1] Fetching /images/hero-showcase.svg...");
  const heroRes = await fetch(`${BASE_URL}/images/hero-showcase.svg`);
  assert.strictEqual(heroRes.status, 200, "Hero SVG should return 200 OK");
  const heroText = await heroRes.text();
  assert(heroText.includes("<svg"), "Hero SVG must contain <svg tag");
  assert(heroText.includes("VIFORGE 3D"), "Hero SVG must contain VIFORGE 3D branding");
  console.log("✓ Test 1 Passed: Local hero SVG is 100% accessible.");

  // Test 2: Verify /images/product-placeholder.svg is served cleanly
  console.log("\n[Test 2] Fetching /images/product-placeholder.svg...");
  const placeholderRes = await fetch(`${BASE_URL}/images/product-placeholder.svg`);
  assert.strictEqual(placeholderRes.status, 200, "Product placeholder SVG should return 200 OK");
  const placeholderText = await placeholderRes.text();
  assert(placeholderText.includes("<svg"), "Placeholder must contain <svg tag");
  assert(placeholderText.includes("VIFORGE 3D"), "Placeholder must contain VIFORGE 3D text");
  console.log("✓ Test 2 Passed: Product placeholder SVG is 100% accessible.");

  // Test 3: Verify Homepage hero section renders local SVG and no broken Unsplash link
  console.log("\n[Test 3] Verifying Homepage hero image reference...");
  const homeRes = await fetch(`${BASE_URL}/`);
  assert.strictEqual(homeRes.status, 200, "Homepage must return 200 OK");
  const homeHtml = await homeRes.text();
  assert(homeHtml.includes('src="/images/hero-showcase.svg"'), "Homepage hero must link to /images/hero-showcase.svg");
  const heroIndex = homeHtml.indexOf('id="home"');
  assert(heroIndex !== -1, "Homepage must contain hero section with id='home'");
  const heroSection = homeHtml.substring(heroIndex, heroIndex + 6000);
  assert(heroSection.includes("/images/hero-showcase.svg"), "Hero section must contain /images/hero-showcase.svg");
  assert(!heroSection.includes("photo-1579783902614-a3fb3927b675"), "Hero section must not use broken Unsplash hero URL");
  console.log("✓ Test 3 Passed: Homepage hero section uses guaranteed local image asset.");

  // Test 4: Test Upload API (/api/admin/upload) with a sample image file from gallery
  console.log("\n[Test 4] Testing Admin Gallery Image Upload API...");
  const samplePngBuffer = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
    "base64"
  );
  const formData = new FormData();
  const blob = new Blob([samplePngBuffer], { type: "image/png" });
  formData.append("file", blob, "gallery-printed-vase.png");

  const uploadRes = await fetch(`${BASE_URL}/api/admin/upload`, {
    method: "POST",
    body: formData,
  });
  assert.strictEqual(uploadRes.status, 200, "Upload endpoint should return 200 OK");
  const uploadJson = await uploadRes.json();
  console.log("Upload response:", uploadJson);
  assert(uploadJson.url, "Upload response must include image url");
  assert(uploadJson.url.startsWith("/uploads/"), "Uploaded image URL must start with /uploads/");

  // Verify the uploaded file is accessible over HTTP
  const uploadedImageRes = await fetch(`${BASE_URL}${uploadJson.url}`);
  assert.strictEqual(uploadedImageRes.status, 200, "Uploaded file must be accessible via HTTP GET");
  console.log("✓ Test 4 Passed: Admin gallery image upload successfully writes to /public/uploads/ and serves over HTTP.");

  // Test 5: Verify creating a product with the uploaded gallery image persists in database
  console.log("\n[Test 5] Creating product with uploaded gallery image...");
  const newProductPayload = {
    name: "Automated Test Vase with Gallery Photo",
    slug: `test-gallery-vase-${Date.now()}`,
    description: "A precision printed test vase featuring an image uploaded directly from admin gallery.",
    category_id: "home-decor",
    price: 499,
    discount_price: 399,
    material: "Eco PLA",
    colors: ["Alabaster White"],
    dimensions: "80 × 80 × 120 mm",
    weight_grams: 85,
    stock_quantity: 10,
    is_made_to_order: false,
    estimated_print_time_hours: 2.5,
    is_featured: false,
    is_published: false,
    image_urls: [uploadJson.url],
  };

  const createProdRes = await fetch(`${BASE_URL}/api/products`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(newProductPayload),
  });
  assert.strictEqual(createProdRes.status, 201, "Product creation must return 201 Created");
  const createdProdJson = await createProdRes.json();
  const createdProduct = createdProdJson.product;
  assert.strictEqual(createdProduct.images[0].image_url, uploadJson.url, "Product primary image must match uploaded gallery URL");

  // Read local custom_products.json directly from disk to confirm database persistence
  const dbProducts = JSON.parse(fs.readFileSync(path.join(process.cwd(), "src", "data", "custom_products.json"), "utf-8"));
  const foundInDb = dbProducts.find((p) => p.id === createdProduct.id);
  assert(foundInDb, "Product must be found in custom_products.json database");
  assert.strictEqual(foundInDb.images[0].image_url, uploadJson.url, "Database record must store the uploaded gallery image URL");
  console.log("✓ Test 5 Passed: Product successfully saved in database with gallery image URL.");

  // Clean up test product from custom_products.json
  const cleanedProducts = dbProducts.filter((p) => p.id !== createdProduct.id);
  fs.writeFileSync(path.join(process.cwd(), "src", "data", "custom_products.json"), JSON.stringify(cleanedProducts, null, 2), "utf-8");
  console.log("✓ Cleaned up test product from database.");

  // Clean up uploaded test file
  const uploadedFilename = uploadJson.url.replace("/uploads/", "");
  const uploadedDiskPath = path.join(process.cwd(), "public", "uploads", uploadedFilename);
  if (fs.existsSync(uploadedDiskPath)) {
    fs.unlinkSync(uploadedDiskPath);
  }
  console.log("✓ Cleaned up test uploaded file from public/uploads.");

  console.log("\n=======================================================");
  console.log("ALL 5/5 IMAGE & GALLERY UPLOAD ASSERTIONS PASSED (100%)");
  console.log("=======================================================");
}

runTests().catch((err) => {
  console.error("Test failed:", err);
  process.exit(1);
});
