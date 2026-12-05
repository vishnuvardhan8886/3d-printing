import { NextRequest, NextResponse } from "next/server";
import { apiError } from "@/lib/apiError";
import { checkIsAdmin } from "@/lib/auth";
import { checkDatabaseHealth } from "@/lib/databaseHealth";
import { isRazorpayLive } from "@/lib/razorpay";
import { getAuditLogs, logEvent } from "@/lib/logger";
import { getPrinters } from "@/lib/productionStore";
import { getBusinessSettings } from "@/lib/settingsStore";
import { probeAllIntegrations } from "@/lib/systemHealthProber";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  if (!(await checkIsAdmin(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const dbHealth = await checkDatabaseHealth();
    const razorpayActive = isRazorpayLive();
    const emailProviderConfigured = Boolean(
      process.env.RESEND_API_KEY && !process.env.RESEND_API_KEY.includes("placeholder")
    );
    const printers = await getPrinters();
    const settings = await getBusinessSettings();
    const recentLogs = await getAuditLogs({ limit: 10 });
    const readiness = await probeAllIntegrations();

    const systemStatus = {
      status: dbHealth.isConnected ? "healthy" : "degraded_development",
      environment: process.env.NODE_ENV || "development",
      timestamp: new Date().toISOString(),
      database: dbHealth,
      payment_gateway: {
        provider: "Razorpay",
        isLiveConfigured: razorpayActive,
        mode: razorpayActive ? "live_or_test_keys_configured" : "offline_development_mock",
        currency: "INR",
      },
      notifications: {
        email_provider: emailProviderConfigured ? "Resend" : "simulated_local",
        whatsapp_configured: Boolean(settings.whatsapp_number),
        whatsapp_number: settings.whatsapp_number,
      },
      printer_fleet: {
        total_units: printers.length,
        available: printers.filter((p) => p.status === "available").length,
        printing: printers.filter((p) => p.status === "printing").length,
        maintenance: printers.filter((p) => p.status === "maintenance").length,
      },
      recent_audit_logs: recentLogs,
      readiness,
    };

    return NextResponse.json({ success: true, systemStatus, readiness });
  } catch (err: any) {
    return apiError(err);
  }
}

export async function POST(req: NextRequest) {
  if (!(await checkIsAdmin(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const body = await req.json();
    const { category, severity, message, metadata } = body;

    if (!category || !message) {
      return NextResponse.json(
        { success: false, error: "category and message are required." },
        { status: 400 }
      );
    }

    const entry = await logEvent({
      category,
      severity: severity || "info",
      message,
      metadata,
      ip_address: req.headers.get("x-forwarded-for") || "local",
    });

    return NextResponse.json({ success: true, logEntry: entry }, { status: 201 });
  } catch (err: any) {
    return apiError(err);
  }
}

