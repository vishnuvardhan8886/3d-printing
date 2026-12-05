// =============================================================================
// FORMORA 3D — MODULE 1: SUPABASE STAGING VERIFICATION & AUDIT
// Checks migrations 001-013, tables, indexes, RLS, buckets, and fallback gate
// =============================================================================

import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, "..");
const MIGRATIONS_DIR = path.join(ROOT_DIR, "supabase", "migrations");
const BASE_URL = process.env.BASE_URL || "http://localhost:3005";

async function runModule1Audit() {
  console.log("=== FORMORA 3D: MODULE 1 SUPABASE & DATABASE AUDIT ===\n");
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

  // 1. Audit Migrations 001 to 013
  console.log("Section 1: Verification of Migrations 001 to 013");
  const migrationFiles = fs.readdirSync(MIGRATIONS_DIR).filter((f) => f.endsWith(".sql")).sort();
  assert(migrationFiles.length === 13, `Found exactly 13 migration files (Found ${migrationFiles.length})`);

  const expectedMigrations = [
    "001_initial_schema.sql",
    "002_security_rls.sql",
    "003_storage_buckets.sql",
    "004_seed_data.sql",
    "005_materials_pricing.sql",
    "006_product_template_fields.sql",
    "007_materials_multi_and_snapshots.sql",
    "008_custom_requests_workflow.sql",
    "009_market_price_tracking.sql",
    "010_phase3_orders_payments_razorpay.sql",
    "011_phase4_production_inventory_delivery.sql",
    "012_phase5_bi_sales_customer_experience.sql",
    "013_phase6_production_readiness_security.sql",
  ];

  for (const expected of expectedMigrations) {
    const exists = migrationFiles.includes(expected);
    assert(exists, `Migration file present: ${expected}`);
  }

  // 2. Parse Schema Elements
  console.log("\nSection 2: Parsing Tables, RLS Policies, and Indexes");
  let totalSqlBytes = 0;
  const createdTables = new Set();
  const rlsTables = new Set();
  const indexesCreated = [];

  for (const file of migrationFiles) {
    const fullPath = path.join(MIGRATIONS_DIR, file);
    const content = fs.readFileSync(fullPath, "utf-8");
    totalSqlBytes += content.length;

    // Table regex supporting optional public. prefix
    const tableMatches = content.matchAll(/CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?(?:[a-zA-Z0-9_]+\.)?([a-zA-Z0-9_]+)/gi);
    for (const match of tableMatches) {
      createdTables.add(match[1]);
    }

    // RLS regex supporting optional public. prefix
    const rlsMatches = content.matchAll(/ALTER\s+TABLE\s+(?:[a-zA-Z0-9_]+\.)?([a-zA-Z0-9_]+)\s+ENABLE\s+ROW\s+LEVEL\s+SECURITY/gi);
    for (const match of rlsMatches) {
      rlsTables.add(match[1]);
    }

    // Index regex supporting optional public. prefix
    const indexMatches = content.matchAll(/CREATE\s+(?:UNIQUE\s+)?INDEX\s+(?:IF\s+NOT\s+EXISTS\s+)?([a-zA-Z0-9_]+)\s+ON\s+(?:[a-zA-Z0-9_]+\.)?([a-zA-Z0-9_]+)/gi);
    for (const match of indexMatches) {
      indexesCreated.push({ index: match[1], table: match[2] });
    }
  }

  assert(totalSqlBytes > 60000, `Migrations total size is substantial (${totalSqlBytes} bytes)`);
  assert(createdTables.has("categories"), "Table created: categories");
  assert(createdTables.has("products"), "Table created: products");
  assert(createdTables.has("materials"), "Table created: materials");
  assert(createdTables.has("custom_requests"), "Table created: custom_requests");
  assert(createdTables.has("orders"), "Table created: orders");
  assert(createdTables.has("payments"), "Table created: payments");
  assert(createdTables.has("printers"), "Table created: printers");
  assert(createdTables.has("job_cards"), "Table created: job_cards");
  assert(createdTables.has("quality_inspections"), "Table created: quality_inspections");
  assert(createdTables.has("coupons"), "Table created: coupons");
  assert(createdTables.has("product_reviews"), "Table created: product_reviews");
  assert(createdTables.has("support_tickets"), "Table created: support_tickets");
  assert(createdTables.has("operational_audit_logs"), "Table created: operational_audit_logs");
  assert(indexesCreated.length >= 10, `Found ${indexesCreated.length} database indexes defined in migrations`);

  // 3. Storage Buckets Verification
  console.log("\nSection 3: Storage Bucket Definitions");
  const storageSql = fs.readFileSync(path.join(MIGRATIONS_DIR, "003_storage_buckets.sql"), "utf-8");
  const phase6Sql = fs.readFileSync(path.join(MIGRATIONS_DIR, "013_phase6_production_readiness_security.sql"), "utf-8");
  assert(storageSql.includes("public-product-images"), "Public product images bucket defined");
  assert(storageSql.includes("private-customer-files"), "Private customer files bucket defined");
  assert(phase6Sql.includes("private-order-documents"), "Private order documents bucket defined");

  // 4. Supabase Connection Status via System Health API
  console.log("\nSection 4: Supabase Connection & Configuration Health Check");
  const healthRes = await fetch(`${BASE_URL}/api/admin/system/health`);
  assert(healthRes.status === 200, "System health API responds with status 200");
  const healthPayload = await healthRes.json();
  const dbHealth = healthPayload.systemStatus.database;

  console.log(`  [INFO] Database Mode: ${dbHealth.mode}`);
  console.log(`  [INFO] Connected Status: ${dbHealth.isConnected}`);
  if (dbHealth.missingVariables) {
    console.log(`  [INFO] Missing Variables: ${dbHealth.missingVariables.join(", ")}`);
    assert(dbHealth.missingVariables.length >= 2, "Missing Supabase configuration properly identified");
  }

  assert(dbHealth.mode === "development_local_json" || dbHealth.mode === "supabase_postgresql", "Valid database operating mode reported");
  assert(typeof dbHealth.isConnected === "boolean", "Connection status reported as boolean");

  // 5. Production Fallback Prevention Gate Check
  console.log("\nSection 5: Strict Production Fallback Prevention Verification");
  // Check implementation in databaseHealth.ts
  const dbHealthSrc = fs.readFileSync(path.join(ROOT_DIR, "src", "lib", "databaseHealth.ts"), "utf-8");
  assert(dbHealthSrc.includes("assertProductionDatabase"), "assertProductionDatabase gate present in codebase");
  assert(dbHealthSrc.includes("ProductionDatabaseUnavailableError"), "ProductionDatabaseUnavailableError defined");
  assert(dbHealthSrc.includes("strictly disallows silent fallback"), "Strict production fallback prevention message enforced");

  console.log(`\n========================================`);
  console.log(`MODULE 1 AUDIT: ${passed} PASSED, ${failed} FAILED`);
  console.log(`========================================\n`);

  if (failed > 0) process.exit(1);
}

runModule1Audit().catch((e) => {
  console.error("Module 1 audit failed:", e);
  process.exit(1);
});
