import { NextRequest, NextResponse } from "next/server";
import { apiError } from "@/lib/apiError";
import { checkIsAdmin } from "@/lib/auth";
import { runMarketPriceTracking } from "@/lib/marketPriceTracker";

export async function POST(req: NextRequest) {
  if (!(await checkIsAdmin(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    let body: any = {};
    try {
      body = await req.json();
    } catch {
      body = {};
    }

    const itemId = body.itemId || undefined;
    const forcedStatusForTesting = body.forcedStatusForTesting || undefined;

    const result = await runMarketPriceTracking({
      itemId,
      sourceType: "manual",
      forcedStatusForTesting,
    });

    return NextResponse.json({
      success: true,
      message: `Checked ${result.total_checked} suppliers (${result.updated_count} price updates, ${result.unavailable_count} unavailable)`,
      summary: result,
    });
  } catch (error: any) {
    console.error("POST /api/materials/market-prices/refresh error:", error);
    return apiError(error);
  }
}

