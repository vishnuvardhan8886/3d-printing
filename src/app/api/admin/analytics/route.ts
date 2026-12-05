import { NextRequest, NextResponse } from "next/server";
import { apiError } from "@/lib/apiError";
import { getBusinessAnalytics } from "@/lib/analyticsStore";
import { checkIsAdmin } from "@/lib/auth";

export async function GET(req: NextRequest) {
  try {
    if (!(await checkIsAdmin(req))) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const range = (searchParams.get("range") || "all") as "7d" | "30d" | "90d" | "1y" | "all";
    const startDate = searchParams.get("startDate") || undefined;
    const endDate = searchParams.get("endDate") || undefined;

    const analytics = await getBusinessAnalytics({
      range,
      startDate,
      endDate,
    });

    return NextResponse.json({ success: true, analytics });
  } catch (err: any) {
    return apiError(err);
  }
}

