import { NextRequest, NextResponse } from "next/server";
import { apiError } from "@/lib/apiError";
import { checkIsAdmin } from "@/lib/auth";
import { getProductionAnalytics } from "@/lib/productionStore";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  if (!(await checkIsAdmin(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const analytics = await getProductionAnalytics();
    return NextResponse.json({
      success: true,
      analytics,
    });
  } catch (err: any) {
    return apiError(err);
  }
}

