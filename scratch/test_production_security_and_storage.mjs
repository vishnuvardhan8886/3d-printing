import assert from "assert";
import fs from "fs";
import path from "path";

const BASE_URL = "http://localhost:3005";

async function runSecurityAuditTests() {
  console.log("===============================================================");
  console.log("  VIFORGE 3D / FORMORA 3D PRODUCTION SECURITY & STORAGE AUDIT");
  console.log("===============================================================\n");

  let passed = 0;
  let failed = 0;

  async function test(name, fn) {
    try {
      await fn();
      console.log(`  ✓ [PASS] ${name}`);
      passed++;
    } catch (err) {
      console.error(`  ✗ [FAIL] ${name}`);
      console.error(`    Error: ${err.message}`);
      failed++;
    }
  }

  // ---------------------------------------------------------------------------
  // MODULE 1: UPLOAD API SECURITY & BINARY VALIDATION
  // ---------------------------------------------------------------------------
  console.log("--- MODULE 1: UPLOAD API SECURITY & MAGIC NUMBER VALIDATION ---");

  const ADMIN_HEADERS = { "x-admin-portal": "true" };

  await test("Strictly rejects unauthenticated upload requests with 403 Forbidden", async () => {
    const sampleBuffer = Buffer.from("some-payload");
    const formData = new FormData();
    const blob = new Blob([sampleBuffer], { type: "image/png" });
    formData.append("file", blob, "test.png");

    // Unauthenticated request without admin header or cookie
    const res = await fetch(`${BASE_URL}/api/admin/upload`, {
      method: "POST",
      body: formData,
    });

    assert.strictEqual(res.status, 403, "Unauthenticated upload must be rejected with 403 Forbidden");
    const json = await res.json();
    assert(json.error.includes("Administrator privileges are required"), "Error must cite admin requirement");
  });

  await test("Rejects upload with fake image (executable/text disguised as PNG)", async () => {
    const fakeExeBuffer = Buffer.from("MZThisIsAWindowsExecutablePayloadNotAnImage");
    const formData = new FormData();
    const blob = new Blob([fakeExeBuffer], { type: "image/png" });
    formData.append("file", blob, "malicious.png");

    const res = await fetch(`${BASE_URL}/api/admin/upload`, {
      method: "POST",
      headers: ADMIN_HEADERS,
      body: formData,
    });

    assert.strictEqual(res.status, 400, "Disguised executable must be rejected with 400 Bad Request");
    const json = await res.json();
    assert(json.error.includes("permitted image signature"), `Error message should explain signature failure: ${json.error}`);
  });

  await test("Rejects SVG containing malicious script payload (Anti-XSS)", async () => {
    const maliciousSvg = `<svg xmlns="http://www.w3.org/2000/svg"><script>alert('XSS')</script><circle cx="50" cy="50" r="40"/></svg>`;
    const formData = new FormData();
    const blob = new Blob([Buffer.from(maliciousSvg)], { type: "image/svg+xml" });
    formData.append("file", blob, "xss.svg");

    const res = await fetch(`${BASE_URL}/api/admin/upload`, {
      method: "POST",
      headers: ADMIN_HEADERS,
      body: formData,
    });

    assert.strictEqual(res.status, 400, "Malicious SVG must be rejected with 400 Bad Request");
    const json = await res.json();
    assert(json.error.includes("Malicious or unsafe active content"), `Error should flag malicious content: ${json.error}`);
  });

  await test("Rejects SVG containing dangerous event handler (onload)", async () => {
    const maliciousSvg = `<svg xmlns="http://www.w3.org/2000/svg" onload="fetch('https://evil.com')"><rect width="100" height="100"/></svg>`;
    const formData = new FormData();
    const blob = new Blob([Buffer.from(maliciousSvg)], { type: "image/svg+xml" });
    formData.append("file", blob, "event.svg");

    const res = await fetch(`${BASE_URL}/api/admin/upload`, {
      method: "POST",
      headers: ADMIN_HEADERS,
      body: formData,
    });

    assert.strictEqual(res.status, 400, "SVG with event handlers must be rejected with 400 Bad Request");
  });

  await test("Rejects SVG containing XML Entity (XXE) attack payload", async () => {
    const xxeSvg = `<?xml version="1.0"?><!DOCTYPE test [<!ENTITY xxe SYSTEM "file:///etc/passwd">]><svg xmlns="http://www.w3.org/2000/svg"><text>&xxe;</text></svg>`;
    const formData = new FormData();
    const blob = new Blob([Buffer.from(xxeSvg)], { type: "image/svg+xml" });
    formData.append("file", blob, "xxe.svg");

    const res = await fetch(`${BASE_URL}/api/admin/upload`, {
      method: "POST",
      headers: ADMIN_HEADERS,
      body: formData,
    });

    assert.strictEqual(res.status, 400, "SVG with XXE entity must be rejected with 400 Bad Request");
  });

  await test("Accepts authentic clean SVG without active script content", async () => {
    const cleanSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="40" fill="#0284C7"/></svg>`;
    const formData = new FormData();
    const blob = new Blob([Buffer.from(cleanSvg)], { type: "image/svg+xml" });
    formData.append("file", blob, "clean-badge.svg");

    const res = await fetch(`${BASE_URL}/api/admin/upload`, {
      method: "POST",
      headers: ADMIN_HEADERS,
      body: formData,
    });

    assert.strictEqual(res.status, 200, "Clean SVG must be accepted with 200 OK");
    const json = await res.json();
    assert(json.url, "Must return image URL");
    assert(json.url.endsWith(".svg"), "Generated URL must end with .svg");

    // Clean up uploaded test file
    const diskPath = path.join(process.cwd(), "public", json.url);
    if (fs.existsSync(diskPath)) fs.unlinkSync(diskPath);
  });

  await test("Accepts authentic JPEG binary magic bytes (FF D8 FF)", async () => {
    // 1x1 minimal valid JPEG binary
    const jpegBuffer = Buffer.from([
      0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0x01, 0x01, 0x00, 0x48,
      0x00, 0x48, 0x00, 0x00, 0xff, 0xdb, 0x00, 0x43, 0x00, 0x03, 0x02, 0x02, 0x03, 0x02, 0x02, 0x03,
      0xff, 0xc0, 0x00, 0x0b, 0x08, 0x00, 0x01, 0x00, 0x01, 0x01, 0x01, 0x11, 0x00, 0xff, 0xc4, 0x00,
      0x14, 0x00, 0x01, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
      0x00, 0x00, 0x09, 0xff, 0xda, 0x00, 0x08, 0x01, 0x01, 0x00, 0x00, 0x3f, 0x00, 0x7f, 0x00, 0xff, 0xd9
    ]);
    const formData = new FormData();
    const blob = new Blob([jpegBuffer], { type: "image/jpeg" });
    formData.append("file", blob, "photo.jpg");

    const res = await fetch(`${BASE_URL}/api/admin/upload`, {
      method: "POST",
      headers: ADMIN_HEADERS,
      body: formData,
    });

    assert.strictEqual(res.status, 200, "Valid JPEG must return 200 OK");
    const json = await res.json();
    assert(json.url.endsWith(".jpg"), "URL must have .jpg extension");

    // Clean up
    const diskPath = path.join(process.cwd(), "public", json.url);
    if (fs.existsSync(diskPath)) fs.unlinkSync(diskPath);
  });

  await test("Prevents path traversal attacks in filenames (../../evil.png)", async () => {
    const pngBuffer = Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
      "base64"
    );
    const formData = new FormData();
    const blob = new Blob([pngBuffer], { type: "image/png" });
    // Malicious path traversal attempt
    formData.append("file", blob, "../../../../etc/cron.d/hack.png");

    const res = await fetch(`${BASE_URL}/api/admin/upload`, {
      method: "POST",
      headers: ADMIN_HEADERS,
      body: formData,
    });

    assert.strictEqual(res.status, 200);
    const json = await res.json();
    // The filename must be completely sanitized and randomized
    assert(!json.url.includes(".."), "Filename must not contain path traversal '..'");
    assert(!json.url.includes("etc"), "Filename must not retain directory structure");
    assert(json.url.startsWith("/uploads/prod_"), "Filename must follow safe prod_<timestamp>_<hex> format");

    // Clean up
    const diskPath = path.join(process.cwd(), "public", json.url);
    if (fs.existsSync(diskPath)) fs.unlinkSync(diskPath);
  });

  await test("Rejects upload exceeding 10MB file size limit", async () => {
    // Construct fake 10.5MB buffer
    const largeBuffer = Buffer.alloc(10.5 * 1024 * 1024);
    largeBuffer[0] = 0xff;
    largeBuffer[1] = 0xd8;
    largeBuffer[2] = 0xff; // JPEG magic header

    const formData = new FormData();
    const blob = new Blob([largeBuffer], { type: "image/jpeg" });
    formData.append("file", blob, "oversized.jpg");

    const res = await fetch(`${BASE_URL}/api/admin/upload`, {
      method: "POST",
      headers: ADMIN_HEADERS,
      body: formData,
    });

    assert.strictEqual(res.status, 400, "Oversized upload must be rejected with 400");
    const json = await res.json();
    assert(json.error.includes("exceeds 10MB limit"), "Error should clearly cite 10MB limit");
  });

  // ---------------------------------------------------------------------------
  // MODULE 2: PUBLIC API DATA EXPOSURE & INTERNAL COST PROTECTION
  // ---------------------------------------------------------------------------
  console.log("\n--- MODULE 2: PUBLIC API DATA EXPOSURE & COST PROTECTION ---");

  await test("GET /api/products returns only published products to public visitors", async () => {
    const res = await fetch(`${BASE_URL}/api/products`);
    assert.strictEqual(res.status, 200);
    const json = await res.json();
    assert(Array.isArray(json.products), "Must return products array");
    assert.strictEqual(json.products.length, 9, "Public catalogue must contain exactly 9 published products");
    for (const p of json.products) {
      assert.strictEqual(p.is_published, true, "Every public product must have is_published=true");
    }
  });

  await test("Passing ?admin=true without admin credentials is ignored and does NOT leak draft products", async () => {
    // Unauthenticated public request with ?admin=true
    const res = await fetch(`${BASE_URL}/api/products?admin=true`, {
      headers: {
        // Explicitly unauthenticated
        "Authorization": "",
        "Cookie": "",
      },
    });
    assert.strictEqual(res.status, 200);
    const json = await res.json();
    assert.strictEqual(
      json.products.length,
      9,
      "Unauthorized caller must NOT receive draft products via ?admin=true query parameter"
    );
  });

  await test("Public product records NEVER expose internal cost profile or profit margins", async () => {
    const res = await fetch(`${BASE_URL}/api/products`);
    const json = await res.json();
    for (const p of json.products) {
      assert.strictEqual(p.cost_profile, undefined, "cost_profile must be stripped from public products");
      assert.strictEqual(p.production_cost, undefined, "production_cost must be stripped");
      assert.strictEqual(p.profit_markup_percent, undefined, "profit_markup_percent must be stripped");
      assert.strictEqual(p.electricity_cost, undefined, "electricity_cost must be stripped");
      assert.strictEqual(p.machine_cost, undefined, "machine_cost must be stripped");
      assert.strictEqual(p.labour_cost, undefined, "labour_cost must be stripped");
      assert.strictEqual(p.actual_cost, undefined, "actual_cost must be stripped");
    }
  });

  await test("GET /api/products/[id] for unpublished draft returns 404 to public visitors", async () => {
    // Fetch a draft product slug
    const allDb = JSON.parse(fs.readFileSync(path.join(process.cwd(), "src", "data", "custom_products.json"), "utf-8"));
    const draftProduct = allDb.find((p) => !p.is_published);
    assert(draftProduct, "Must have at least one draft product in database");

    const res = await fetch(`${BASE_URL}/api/products/${draftProduct.slug}`);
    assert.strictEqual(res.status, 404, "Draft product detail must return 404 to public visitors");
  });

  await test("GET /api/products/[id] with ?admin=true does NOT leak draft product to public callers", async () => {
    const allDb = JSON.parse(fs.readFileSync(path.join(process.cwd(), "src", "data", "custom_products.json"), "utf-8"));
    const draftProduct = allDb.find((p) => !p.is_published);

    const res = await fetch(`${BASE_URL}/api/products/${draftProduct.slug}?admin=true`);
    assert.strictEqual(res.status, 404, "Passing ?admin=true without authorization must still return 404 for draft product");
  });

  // ---------------------------------------------------------------------------
  // MODULE 3: DRAFT PRODUCT ORDERING & APPROVAL RULES
  // ---------------------------------------------------------------------------
  console.log("\n--- MODULE 3: DRAFT PRODUCT ORDERING & APPROVAL ENFORCEMENT ---");

  await test("Draft / unapproved products CANNOT be ordered via checkout API", async () => {
    const allDb = JSON.parse(fs.readFileSync(path.join(process.cwd(), "src", "data", "custom_products.json"), "utf-8"));
    const draftProduct = allDb.find((p) => !p.is_published);

    const orderPayload = {
      customerName: "Attacker Test",
      customerEmail: "attacker@test.com",
      customerPhone: "9876543210",
      items: [
        {
          productId: draftProduct.id,
          quantity: 1,
        },
      ],
      deliveryType: "pickup",
    };

    const res = await fetch(`${BASE_URL}/api/checkout/create-order`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(orderPayload),
    });

    assert.notStrictEqual(res.status, 200, "Draft product order must NOT succeed");
    const json = await res.json();
    assert(
      json.error?.includes("draft/review status") || json.error?.includes("cannot be ordered"),
      `Error must cite draft/unapproved status: ${json.error}`
    );
  });

  await test("Unauthenticated visitor CANNOT create products (403 Forbidden)", async () => {
    const res = await fetch(`${BASE_URL}/api/products`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Hacker Item", price: 100 }),
    });
    assert.strictEqual(res.status, 403, "Unauthenticated product creation must be rejected with 403");
  });

  await test("Direct API creation cannot bypass approval checklist to publish products", async () => {
    const unapprovedPayload = {
      name: `Direct Exploit Attempt ${Date.now()}`,
      slug: `exploit-bypass-${Date.now()}`,
      description: "Attempting to create and publish a product without statutory checklist approval.",
      price: 500,
      material: "Eco PLA",
      is_published: true, // Attempt to directly force published
      approval_checklist: null, // No checklist provided
    };

    const res = await fetch(`${BASE_URL}/api/products`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...ADMIN_HEADERS },
      body: JSON.stringify(unapprovedPayload),
    });

    assert.strictEqual(res.status, 201);
    const json = await res.json();
    // The server MUST force is_published to false because checklist is unverified
    assert.strictEqual(json.product.is_published, false, "Product is_published must be forced to false without checklist");
    assert.strictEqual(json.product.approval_status, "draft_pending_review", "Approval status must be draft_pending_review");

    // Clean up created test product
    const dbPath = path.join(process.cwd(), "src", "data", "custom_products.json");
    const currentDb = JSON.parse(fs.readFileSync(dbPath, "utf-8"));
    const cleaned = currentDb.filter((p) => p.id !== json.product.id);
    fs.writeFileSync(dbPath, JSON.stringify(cleaned, null, 2), "utf-8");
  });

  // ---------------------------------------------------------------------------
  // MODULE 4: CUSTOMER DATA ISOLATION (ANTI-IDOR)
  // ---------------------------------------------------------------------------
  console.log("\n--- MODULE 4: CUSTOMER PRIVACY & IDOR PREVENTION ---");

  await test("Unauthenticated visitor cannot harvest other users' orders via ?user_id=", async () => {
    const res = await fetch(`${BASE_URL}/api/orders?user_id=usr-1794360558374-1eh2`);
    assert.strictEqual(res.status, 200);
    const json = await res.json();
    assert.strictEqual(json.count, 0, "Unauthenticated caller must receive 0 orders");
    assert.strictEqual(json.orders.length, 0, "Orders array must be empty for unauthenticated user query");
  });

  // ---------------------------------------------------------------------------
  // MODULE 5: IMAGE STORAGE PERSISTENCE & INTEGRITY
  // ---------------------------------------------------------------------------
  console.log("\n--- MODULE 5: IMAGE STORAGE PERSISTENCE & INTEGRITY ---");

  await test("All 80 catalogue products have valid image URLs and 0 broken links", async () => {
    const dbProducts = JSON.parse(fs.readFileSync(path.join(process.cwd(), "src", "data", "custom_products.json"), "utf-8"));
    assert.strictEqual(dbProducts.length, 80, "Must have exactly 80 products in database");
    for (const p of dbProducts) {
      assert(Array.isArray(p.images) && p.images.length > 0, `Product ${p.id} must have images array`);
      for (const img of p.images) {
        assert(img.image_url, `Image in product ${p.id} must have image_url`);
        assert(
          img.image_url.startsWith("http://") ||
            img.image_url.startsWith("https://") ||
            img.image_url.startsWith("/uploads/") ||
            img.image_url.startsWith("/images/"),
          `Image URL in product ${p.id} has invalid prefix: ${img.image_url}`
        );
      }
    }
  });

  console.log("\n===============================================================");
  console.log(`  AUDIT TEST SUMMARY: ${passed} PASSED, ${failed} FAILED`);
  console.log("===============================================================\n");

  if (failed > 0) {
    process.exit(1);
  }
}

runSecurityAuditTests().catch((err) => {
  console.error("Test execution failed:", err);
  process.exit(1);
});
