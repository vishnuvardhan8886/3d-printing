/**
 * Database Audit & Inspection Script
 * Reads all collections from src/data/*.json and displays tables, record counts, and status.
 */

import fs from "fs";
import path from "path";

const DATA_DIR = path.join(process.cwd(), "src", "data");

function auditDatabase() {
  console.log("=================================================================");
  console.log("  VIFORGE 3D — DATABASE AUDIT & COLLECTION STATUS");
  console.log("=================================================================\n");

  const files = fs.readdirSync(DATA_DIR).filter(f => f.endsWith(".json"));
  let totalRecords = 0;
  const tableSummaries = [];

  for (const file of files) {
    const filePath = path.join(DATA_DIR, file);
    const content = fs.readFileSync(filePath, "utf-8").trim();
    let recordCount = 0;
    let type = "unknown";
    let sampleKeys = [];

    try {
      const parsed = JSON.parse(content);
      if (Array.isArray(parsed)) {
        recordCount = parsed.length;
        type = "Array (Table / Collection)";
        if (parsed.length > 0 && typeof parsed[0] === "object" && parsed[0] !== null) {
          sampleKeys = Object.keys(parsed[0]).slice(0, 5);
        }
      } else if (typeof parsed === "object" && parsed !== null) {
        recordCount = 1;
        type = "Single Object (Configuration / State)";
        sampleKeys = Object.keys(parsed).slice(0, 5);
      }
    } catch (e) {
      type = "Invalid JSON: " + e.message;
    }

    totalRecords += recordCount;
    tableSummaries.push({
      file,
      type,
      recordCount,
      sampleKeys: sampleKeys.join(", ")
    });
  }

  // Sort by table name
  tableSummaries.sort((a, b) => a.file.localeCompare(b.file));

  console.log(`Found ${files.length} active database tables / collections (Total Records: ${totalRecords}):\n`);

  console.log(
    "| " +
    "Collection / Table File".padEnd(32) + " | " +
    "Type".padEnd(20) + " | " +
    "Count".padStart(8) + " | " +
    "Primary / Sample Columns"
  );
  console.log("|-" + "-".repeat(32) + "-|-" + "-".repeat(20) + "-|-" + "-".repeat(8) + "-|-" + "-".repeat(30));

  for (const t of tableSummaries) {
    console.log(
      "| " +
      t.file.padEnd(32) + " | " +
      t.type.slice(0, 20).padEnd(20) + " | " +
      String(t.recordCount).padStart(8) + " | " +
      t.sampleKeys
    );
  }

  console.log("\n=================================================================");
  console.log("  SUMMARY BY CORE DOMAIN");
  console.log("=================================================================");

  // Domain breakdown
  const domains = {
    "Storefront & Products": ["custom_products.json", "custom_categories.json", "product_reviews.json", "customer_wishlists.json"],
    "Orders & Checkout": ["orders.json", "payments.json", "shipments.json", "payment_webhooks.json"],
    "Custom Manufacturing": ["custom_requests.json", "quotes.json", "job_cards.json"],
    "Materials & Market Pricing": ["custom_materials.json", "material_purchases.json", "market_prices.json", "market_price_history.json", "cost_snapshots.json"],
    "Production & Printer Fleet": ["printers.json", "failed_prints.json", "quality_inspections.json", "printer_maintenance.json", "printer_simulation_state.json"],
    "Customer & Identity": ["customer_profiles.json", "customer_sessions.json", "password_resets.json"],
    "Marketing & Support": ["coupons.json", "coupon_redemptions.json", "support_tickets.json", "ticket_messages.json"],
    "Settings & System": ["business_settings.json", "notification_templates.json", "notifications_log.json", "operational_audit_logs.json"]
  };

  for (const [domain, fileList] of Object.entries(domains)) {
    let domainCount = 0;
    for (const f of fileList) {
      const match = tableSummaries.find(t => t.file === f);
      if (match) domainCount += match.recordCount;
    }
    console.log(`- ${domain}: ${domainCount} records across ${fileList.length} collections`);
  }
}

auditDatabase();
