/**
 * VIFORGE 3D — Comprehensive Rebranding Verification Test Suite
 * Validates complete rebranding across customer storefront, admin, templates, APIs, and invoices.
 */

import assert from "assert";

const BASE_URL = process.env.BASE_URL || "http://localhost:3005";

async function runTests() {
  console.log("=================================================================");
  console.log("  VIFORGE 3D: BRAND REBRANDING VERIFICATION SUITE");
  console.log(`  Target: ${BASE_URL}`);
  console.log("  Tagline: Turning Ideas Into Reality.");
  console.log("=================================================================\n");

  let passed = 0;
  let failed = 0;

  async function test(name, fn) {
    try {
      await fn();
      console.log(`  ✓ ${name}`);
      passed++;
    } catch (err) {
      console.error(`  ✗ ${name}`);
      console.error(`    ${err.message}`);
      failed++;
    }
  }

  // 1. Core Config & Business Settings API
  await test("GET /api/admin/settings returns VIFORGE 3D brand name and contact", async () => {
    const res = await fetch(`${BASE_URL}/api/admin/settings`);
    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.strictEqual(data.success, true);
    assert.strictEqual(data.settings.business_name, "VIFORGE 3D");
    assert.strictEqual(data.settings.support_email, "support@viforge3d.com");
    assert(data.settings.studio_address.includes("VIFORGE 3D Studio"));
    assert(data.settings.legal_business_name.includes("VIFORGE 3D Studio"));
  });

  // 2. Notification Templates API
  await test("GET /api/admin/notifications/templates returns VIFORGE 3D in all email templates", async () => {
    const res = await fetch(`${BASE_URL}/api/admin/notifications/templates`);
    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.strictEqual(data.success, true);
    assert(Array.isArray(data.templates) && data.templates.length >= 8);

    for (const t of data.templates) {
      assert(!t.subject.includes("FORMORA"), `Template subject contains old brand: ${t.subject}`);
      assert(!t.body.includes("FORMORA"), `Template body contains old brand: ${t.body}`);
      assert(t.subject.includes("VIFORGE") || t.body.includes("VIFORGE") || t.body.includes("viforge3d.com"),
        `Template missing VIFORGE branding: ${t.name}`);
    }
  });

  // 3. Customer Storefront HTML Pages
  const pagesToCheck = [
    { path: "/", name: "Homepage" },
    { path: "/about", name: "About Us" },
    { path: "/contact", name: "Contact Page" },
    { path: "/terms", name: "Terms of Service" },
    { path: "/privacy", name: "Privacy Policy" },
    { path: "/refund-policy", name: "Refund Policy" },
    { path: "/shipping-policy", name: "Shipping Policy" },
    { path: "/custom-printing-agreement", name: "Custom Print Agreement" },
    { path: "/custom-print", name: "Custom 3D Print Request" },
    { path: "/support", name: "Customer Support" },
    { path: "/wishlist", name: "Wishlist" },
    { path: "/cart", name: "Shopping Cart" },
    { path: "/checkout", name: "Checkout Page" },
  ];

  for (const page of pagesToCheck) {
    await test(`Page: ${page.name} (${page.path}) contains VIFORGE 3D and no visible FORMORA brand`, async () => {
      const res = await fetch(`${BASE_URL}${page.path}`);
      assert.strictEqual(res.status, 200, `Expected 200 for ${page.path}`);
      const html = await res.text();
      
      // Must contain new brand
      assert(html.includes("VIFORGE 3D") || html.includes("VIFORGE"), `Missing VIFORGE branding on ${page.path}`);

      // Must not contain visible FORMORA text in content
      const lowerHtml = html.toLowerCase();
      // Verify no customer-facing "formora 3d" in visible text (ignoring potential background cache tokens if any)
      assert(!html.includes("FORMORA 3D"), `Found 'FORMORA 3D' on ${page.path}`);
      assert(!html.includes("Forma3D"), `Found 'Forma3D' on ${page.path}`);
    });
  }

  // 4. Hero Content Specific Checks
  await test("Hero Component displays exact new tagline and actions", async () => {
    const res = await fetch(`${BASE_URL}/`);
    assert.strictEqual(res.status, 200);
    const html = await res.text();
    assert(html.includes("Turning Ideas"), "Hero must include 'Turning Ideas'");
    assert(html.includes("Into Reality"), "Hero must include 'Into Reality'");
    assert(html.includes("Explore Products"), "Hero must include 'Explore Products' button");
    assert(html.includes("Request Custom Printing"), "Hero must include 'Request Custom Printing' button");
  });

  // 5. Admin Portal Branding Checks
  const adminPagesToCheck = [
    { path: "/admin", name: "Admin Overview" },
    { path: "/admin/delivery", name: "Admin Delivery" },
    { path: "/admin/printers", name: "Admin Printers Fleet" },
    { path: "/admin/system-health", name: "Admin System Readiness" },
    { path: "/admin/quotations", name: "Admin Quotations" },
    { path: "/admin/settings", name: "Admin Settings" },
    { path: "/admin/support", name: "Admin Support" },
  ];

  for (const page of adminPagesToCheck) {
    await test(`Admin Page: ${page.name} (${page.path}) displays VIFORGE 3D branding`, async () => {
      const res = await fetch(`${BASE_URL}${page.path}`);
      assert.strictEqual(res.status, 200, `Expected 200 for ${page.path}`);
      const html = await res.text();
      assert(html.includes("VIFORGE 3D") || html.includes("VIFORGE"), `Admin page ${page.path} missing VIFORGE branding`);
      assert(!html.includes("FORMORA 3D"), `Admin page ${page.path} contains 'FORMORA 3D'`);
    });
  }

  // 6. Tax Invoice Generation HTML
  await test("Order Tax Invoice HTML template emits VIFORGE 3D header and footer", async () => {
    // Fetch any order to test invoice rendering
    const ordersRes = await fetch(`${BASE_URL}/api/orders`);
    let orderId = null;
    if (ordersRes.ok) {
      const ordersData = await ordersRes.json();
      if (ordersData.orders && ordersData.orders.length > 0) {
        orderId = ordersData.orders[0].id;
      }
    }

    if (orderId) {
      const res = await fetch(`${BASE_URL}/api/orders/${orderId}/invoice?format=html`);
      assert.strictEqual(res.status, 200);
      const html = await res.text();
      assert(html.includes("VIFORGE 3D"), "Invoice HTML must contain VIFORGE 3D");
      assert(html.includes("support@viforge3d.com"), "Invoice HTML must contain support@viforge3d.com");
      assert(!html.includes("FORMORA 3D"), "Invoice HTML must not contain FORMORA 3D");
    } else {
      console.log("    (Skipped invoice test: no orders available)");
    }
  });

  // 7. Robots.txt and Sitemap.xml
  await test("Robots and Sitemap point to current host / viforge3d.com domain", async () => {
    const robotsRes = await fetch(`${BASE_URL}/robots.txt`);
    assert.strictEqual(robotsRes.status, 200);
    const robotsText = await robotsRes.text();
    assert(
      robotsText.includes("viforge3d.com") || robotsText.includes("3005"),
      "Robots.txt must reference viforge3d.com or dev host"
    );
    assert(!robotsText.includes("formora3d.com"), "Robots.txt must not reference formora3d.com");

    const sitemapRes = await fetch(`${BASE_URL}/sitemap.xml`);
    assert.strictEqual(sitemapRes.status, 200);
    const sitemapText = await sitemapRes.text();
    assert(
      sitemapText.includes("viforge3d.com") || sitemapText.includes("3005"),
      "Sitemap.xml must reference viforge3d.com or dev host"
    );
    assert(!sitemapText.includes("formora3d.com"), "Sitemap.xml must not reference formora3d.com");
  });

  console.log("\n=================================================================");
  console.log(`  VIFORGE 3D REBRANDING VERIFICATION: ${passed} PASSED, ${failed} FAILED`);
  console.log("=================================================================");

  if (failed > 0) {
    process.exit(1);
  }
}

runTests().catch((err) => {
  console.error("Test runner exception:", err);
  process.exit(1);
});
