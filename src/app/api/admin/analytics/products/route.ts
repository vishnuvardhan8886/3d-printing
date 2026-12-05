import { NextRequest, NextResponse } from "next/server";
import { apiError } from "@/lib/apiError";
import { getProductSalesAnalytics } from "@/lib/analyticsStore";
import { checkIsAdmin } from "@/lib/auth";

export async function GET(req: NextRequest) {
  try {
    if (!(await checkIsAdmin(req))) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const categoryId = searchParams.get("category") || undefined;
    const startDate = searchParams.get("startDate") || undefined;
    const endDate = searchParams.get("endDate") || undefined;

    const metrics = await getProductSalesAnalytics({
      categoryId,
      startDate,
      endDate,
    });

    return NextResponse.json({ success: true, metrics });
  } catch (err: any) {
    return apiError(err);
  }
}

