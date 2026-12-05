import { NextRequest, NextResponse } from "next/server";
import { apiError } from "@/lib/apiError";
import { getLowStockAlerts } from "@/lib/analyticsStore";
import { updateBusinessSettings } from "@/lib/settingsStore";
import { checkIsAdmin } from "@/lib/auth";

export async function GET(req: NextRequest) {
  try {
    if (!(await checkIsAdmin(req))) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const alerts = await getLowStockAlerts();
    return NextResponse.json({ success: true, alerts });
  } catch (err: any) {
    return apiError(err);
  }
}

export async function PUT(req: NextRequest) {
  try {
    if (!(await checkIsAdmin(req))) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    if (body.lowFilamentThreshold || body.lowProductThreshold) {
      await updateBusinessSettings({
        low_filament_threshold_grams: body.lowFilamentThreshold
          ? Number(body.lowFilamentThreshold)
          : undefined,
        low_product_stock_threshold: body.lowProductThreshold
          ? Number(body.lowProductThreshold)
          : undefined,
      });
    }

    const alerts = await getLowStockAlerts();
    return NextResponse.json({ success: true, message: "Alert thresholds updated.", alerts });
  } catch (err: any) {
    return apiError(err, 400);
  }
}

