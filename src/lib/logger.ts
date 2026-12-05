/**
 * VIFORGE 3D — Production Operational & Security Audit Logger
 * Sanitizes sensitive credentials, tokens and PII before recording logs.
 * Persists to Supabase `operational_audit_logs` with offline local storage fallback.
 */

import fs from "fs";
import path from "path";
import { createAdminClient } from "./supabase/admin";

export type LogCategory =
  | "api_error"
  | "payment_failure"
  | "database_alert"
  | "cron_failure"
  | "security_event"
  | "admin_audit"
  | "shipment_event";

export type LogSeverity = "info" | "warning" | "error" | "critical";

export interface LogEntry {
  id: string;
  category: LogCategory;
  severity: LogSeverity;
  message: string;
  metadata: Record<string, any>;
  actor_id?: string | null;
  actor_email?: string | null;
  ip_address?: string | null;
  created_at: string;
}

const DATA_DIR = path.join(process.cwd(), "src", "data");
const AUDIT_LOGS_FILE = path.join(DATA_DIR, "operational_audit_logs.json");

const SENSITIVE_KEYS = new Set([
  "password",
  "password_hash",
  "token",
  "accesstoken",
  "secret",
  "keysecret",
  "razorpaysignature",
  "authorization",
  "apikey",
  "cookie",
  "cvv",
  "creditcard",
]);

/**
 * Deep recursive sanitizer to strip passwords, tokens and secrets from metadata
 */
export function sanitizeLogData(obj: any): any {
  if (obj === null || obj === undefined) return obj;

  if (typeof obj === "string") {
    if (obj.length > 500) {
      return obj.substring(0, 500) + "... [truncated]";
    }
    return obj;
  }

  if (Array.isArray(obj)) {
    return obj.map(sanitizeLogData);
  }

  if (typeof obj === "object") {
    const clean: Record<string, any> = {};
    for (const [key, val] of Object.entries(obj)) {
      const lower = key.toLowerCase().replace(/[^a-z]/g, "");
      if (SENSITIVE_KEYS.has(lower)) {
        clean[key] = "[REDACTED_SECURITY_DATA]";
      } else {
        clean[key] = sanitizeLogData(val);
      }
    }
    return clean;
  }

  return obj;
}

function isSupabaseLive(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      !process.env.NEXT_PUBLIC_SUPABASE_URL.includes("placeholder") &&
      process.env.SUPABASE_SERVICE_ROLE_KEY &&
      !process.env.SUPABASE_SERVICE_ROLE_KEY.includes("placeholder")
  );
}

function readLocalLogs(): LogEntry[] {
  try {
    if (!fs.existsSync(AUDIT_LOGS_FILE)) return [];
    return JSON.parse(fs.readFileSync(AUDIT_LOGS_FILE, "utf-8"));
  } catch {
    return [];
  }
}

function writeLocalLogs(items: LogEntry[]) {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(AUDIT_LOGS_FILE, JSON.stringify(items.slice(0, 500), null, 2), "utf-8");
  } catch (err) {
    console.error("Error writing audit logs file:", err);
  }
}

/**
 * Log an operational or security event
 */
export async function logEvent(params: {
  category: LogCategory;
  severity: LogSeverity;
  message: string;
  metadata?: Record<string, any>;
  actor_id?: string;
  actor_email?: string;
  ip_address?: string;
}): Promise<LogEntry> {
  const sanitizedMeta = sanitizeLogData(params.metadata || {});
  const entry: LogEntry = {
    id: `log-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    category: params.category,
    severity: params.severity,
    message: params.message,
    metadata: sanitizedMeta,
    actor_id: params.actor_id || null,
    actor_email: params.actor_email || null,
    ip_address: params.ip_address || null,
    created_at: new Date().toISOString(),
  };

  if (isSupabaseLive()) {
    try {
      const admin = createAdminClient();
      await admin.from("operational_audit_logs").insert({
        id: entry.id,
        category: entry.category,
        severity: entry.severity,
        message: entry.message,
        metadata: entry.metadata,
        actor_id: entry.actor_id,
        actor_email: entry.actor_email,
        ip_address: entry.ip_address,
        created_at: entry.created_at,
      });
    } catch (err) {
      console.warn("Failed to insert log into Supabase, saving locally:", err);
    }
  }

  const logs = readLocalLogs();
  logs.unshift(entry);
  writeLocalLogs(logs);

  return entry;
}

export async function getAuditLogs(options?: {
  category?: LogCategory;
  severity?: LogSeverity;
  limit?: number;
}): Promise<LogEntry[]> {
  const limit = options?.limit || 50;

  if (isSupabaseLive()) {
    try {
      const admin = createAdminClient();
      let query = admin
        .from("operational_audit_logs")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(limit);

      if (options?.category) {
        query = query.eq("category", options.category);
      }
      if (options?.severity) {
        query = query.eq("severity", options.severity);
      }

      const { data, error } = await query;
      if (!error && data) {
        return data as LogEntry[];
      }
    } catch {
      // Fallback
    }
  }

  let logs = readLocalLogs();
  if (options?.category) {
    logs = logs.filter((l) => l.category === options.category);
  }
  if (options?.severity) {
    logs = logs.filter((l) => l.severity === options.severity);
  }

  return logs.slice(0, limit);
}

