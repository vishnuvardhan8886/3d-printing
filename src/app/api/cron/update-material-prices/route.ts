export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { apiError } from "@/lib/apiError";
import { runMarketPriceTracking } from "@/lib/marketPriceTracker";
import { safeEqual } from "@/lib/safeEqual";
import fs from "fs";
import path from "path";

const DATA_DIR = path.join(process.cwd(), "src", "data");
const CRON_STATE_FILE = path.join(DATA_DIR, "cron_price_tracking_state.json");

function getLastRunTimestamp(): number {
  try {
    if (!fs.existsSync(CRON_STATE_FILE)) return 0;
    const data = JSON.parse(fs.readFileSync(CRON_STATE_FILE, "utf-8"));
    return Number(data.last_run_epoch || 0);
  } catch {
    return 0;
  }
}

function recordCronRun(summary: any) {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(
      CRON_STATE_FILE,
      JSON.stringify(
        {
          last_run_epoch: Date.now(),
          last_run_iso: new Date().toISOString(),
          summary,
        },
        null,
        2
      ),
      "utf-8"
    );
  } catch (err) {
    console.error("Error writing cron state:", err);
  }
}

export async function GET(req: NextRequest) {
  try {
    const cronSecret = process.env.CRON_SECRET;

    // Fail closed: require CRON_SECRET to be configured
    if (!cronSecret) {
      return NextResponse.json(
        { success: false, error: "Server error: CRON_SECRET is not configured." },
        { status: 500 }
      );
    }

    const authHeader = req.headers.get("authorization");
    const bearerToken = authHeader?.startsWith("Bearer ")
      ? authHeader.substring(7).trim()
      : null;

    if (!bearerToken || !safeEqual(bearerToken, cronSecret)) {
      return NextResponse.json(
        { success: false, error: "Unauthorized: Valid Authorization Bearer CRON_SECRET is required." },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(req.url);

    // Duplicate-run protection: Prevent multiple runs within 15 minutes unless forced
    const force = searchParams.get("force") === "true";
    const lastRunEpoch = getLastRunTimestamp();
    const minIntervalMs = 15 * 60 * 1000; // 15 minutes
    if (!force && lastRunEpoch > 0 && Date.now() - lastRunEpoch < minIntervalMs) {
      return NextResponse.json({
        success: true,
        job: "daily_material_market_price_tracking",
        message: "Duplicate run prevented: scheduled price tracking ran recently.",
        status: "skipped_duplicate",
        last_executed_at: new Date(lastRunEpoch).toISOString(),
      });
    }

    // Execute daily automated online price research
    const summary = await runMarketPriceTracking({ sourceType: "cron" });
    recordCronRun(summary);

    return NextResponse.json({
      success: true,
      job: "daily_material_market_price_tracking",
      executed_at: summary.timestamp,
      total_checked: summary.total_checked,
      price_updates: summary.updated_count,
      unavailable_sources: summary.unavailable_count,
      duration_ms: summary.duration_ms,
      status: "completed",
    });
  } catch (error: any) {
    console.error("GET /api/cron/update-material-prices error:", error);
    return apiError(error);
  }
}

