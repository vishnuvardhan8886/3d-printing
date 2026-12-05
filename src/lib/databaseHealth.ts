import { createAdminClient } from "./supabase/admin";

export interface DatabaseHealthStatus {
  isConfigured: boolean;
  isConnected: boolean;
  mode: "supabase_postgresql" | "development_local_json";
  latencyMs?: number;
  lastChecked: string;
  error?: string;
  missingVariables?: string[];
  tablesVerified?: Record<string, boolean>;
  bucketsVerified?: Record<string, boolean>;
}

export class ProductionDatabaseUnavailableError extends Error {
  constructor(operation: string, details?: string) {
    super(
      `PRODUCTION DATABASE UNAVAILABLE: Operation '${operation}' aborted. ` +
      `VIFORGE 3D is running in production mode, which strictly disallows silent fallback to local JSON storage. ` +
      `Ensure NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are configured and reachable. ${details || ""}`
    );
    this.name = "ProductionDatabaseUnavailableError";
  }
}

/**
 * Check whether Supabase environment variables are set and non-placeholder.
 */
export function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  return Boolean(
    url &&
    !url.includes("placeholder") &&
    key &&
    !key.includes("placeholder")
  );
}

/**
 * Identify missing Supabase configuration variables.
 */
export function getMissingSupabaseVariables(): string[] {
  const missing: string[] = [];
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || url.includes("placeholder")) missing.push("NEXT_PUBLIC_SUPABASE_URL");
  if (!anonKey || anonKey.includes("placeholder")) missing.push("NEXT_PUBLIC_SUPABASE_ANON_KEY");
  if (!serviceKey || serviceKey.includes("placeholder")) missing.push("SUPABASE_SERVICE_ROLE_KEY");

  return missing;
}

/**
 * Perform a live ping and schema probe against Supabase to verify PostgreSQL connectivity and tables.
 */
export async function checkDatabaseHealth(): Promise<DatabaseHealthStatus> {
  const isConfigured = isSupabaseConfigured();
  const now = new Date().toISOString();
  const missingVariables = getMissingSupabaseVariables();

  if (!isConfigured) {
    return {
      isConfigured: false,
      isConnected: false,
      mode: "development_local_json",
      lastChecked: now,
      missingVariables,
      error: `Supabase credentials missing or unconfigured: ${missingVariables.join(", ")}. Using local staging sandbox.`,
    };
  }

  const startTime = Date.now();
  try {
    const admin = createAdminClient();
    
    // Core tables to verify
    const tablesToVerify = [
      "categories",
      "products",
      "materials",
      "custom_requests",
      "orders",
      "printers",
      "job_cards",
      "coupons",
      "product_reviews",
      "support_tickets",
      "operational_audit_logs",
    ];

    const tablesVerified: Record<string, boolean> = {};
    for (const table of tablesToVerify) {
      try {
        const { error } = await admin.from(table).select("id").limit(1);
        tablesVerified[table] = !error;
      } catch {
        tablesVerified[table] = false;
      }
    }

    // Core buckets to verify
    const bucketsToVerify = [
      "public-product-images",
      "private-customer-files",
      "private-order-documents",
    ];

    const bucketsVerified: Record<string, boolean> = {};
    try {
      const { data: buckets, error: bError } = await admin.storage.listBuckets();
      if (!bError && buckets) {
        for (const b of bucketsToVerify) {
          bucketsVerified[b] = buckets.some((existing) => existing.id === b || existing.name === b);
        }
      } else {
        for (const b of bucketsToVerify) bucketsVerified[b] = false;
      }
    } catch {
      for (const b of bucketsToVerify) bucketsVerified[b] = false;
    }

    const latencyMs = Date.now() - startTime;
    const allTablesOk = Object.values(tablesVerified).every(Boolean);

    return {
      isConfigured: true,
      isConnected: allTablesOk || tablesVerified["categories"] === true,
      mode: "supabase_postgresql",
      latencyMs,
      lastChecked: now,
      tablesVerified,
      bucketsVerified,
    };
  } catch (err: any) {
    return {
      isConfigured: true,
      isConnected: false,
      mode: "development_local_json",
      latencyMs: Date.now() - startTime,
      lastChecked: now,
      error: `Network connection to Supabase failed: ${err.message}`,
    };
  }
}

/**
 * Enforcement gate for critical write/financial operations.
 * If in production and Supabase is unavailable, fail fast rather than silently corrupting or losing data.
 */
export async function assertProductionDatabase(operation: string): Promise<void> {
  const isProduction =
    process.env.NODE_ENV === "production" || process.env.REQUIRE_SUPABASE === "true";

  if (!isProduction) {
    // In development or test, allow local storage
    return;
  }

  const health = await checkDatabaseHealth();
  if (!health.isConnected) {
    throw new ProductionDatabaseUnavailableError(operation, health.error);
  }
}

