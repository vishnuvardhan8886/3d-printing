import { NextRequest, NextResponse } from "next/server";
import { apiError } from "@/lib/apiError";
import { getMarketPriceHistory, getMarketPriceById } from "@/lib/marketPriceStore";
import { checkIsAdmin } from "@/lib/auth";

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  if (!(await checkIsAdmin(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const item = await getMarketPriceById(params.id);
    if (!item) {
      return NextResponse.json(
        { success: false, error: "Market price not found" },
        { status: 404 }
      );
    }

    const { searchParams } = new URL(req.url);
    const limit = Math.min(100, Math.max(1, Number(searchParams.get("limit")) || 50));

    const history = await getMarketPriceHistory(params.id, limit);

    return NextResponse.json({
      success: true,
      market_price_id: params.id,
      supplier_name: item.supplier_name,
      material_name: item.material_name,
      count: history.length,
      history,
    });
  } catch (error: any) {
    console.error("GET /api/materials/market-prices/[id]/history error:", error);
    return apiError(error);
  }
}

