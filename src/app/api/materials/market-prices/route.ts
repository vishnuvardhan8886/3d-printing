import { NextRequest, NextResponse } from "next/server";
import { apiError } from "@/lib/apiError";
import {
  getAllMarketPrices,
  createMarketPrice,
  getMarketPriceSummaryStats,
  CreateMarketPriceInput,
} from "@/lib/marketPriceStore";
import { checkIsAdmin } from "@/lib/adminAuth";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const material_type = searchParams.get("material_type") || undefined;
    const status = searchParams.get("status") || undefined;
    const supplier = searchParams.get("supplier") || undefined;
    const search = searchParams.get("search") || undefined;
    const approved_only = searchParams.get("approved_only") === "true";

    const items = await getAllMarketPrices({
      material_type,
      status,
      supplier,
      search,
      approved_only,
    });

    const stats = await getMarketPriceSummaryStats();

    return NextResponse.json({
      success: true,
      stats,
      count: items.length,
      market_prices: items,
    });
  } catch (error: any) {
    console.error("GET /api/materials/market-prices error:", error);
    return apiError(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const isAdmin = await checkIsAdmin(req);
    if (!isAdmin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();

    if (!body.material_type || !body.material_name || !body.supplier_name || !body.product_url) {
      return NextResponse.json(
        {
          success: false,
          error: "Missing required fields: material_type, material_name, supplier_name, product_url",
        },
        { status: 400 }
      );
    }

    if (body.listed_price_inr === undefined || Number(body.listed_price_inr) < 0) {
      return NextResponse.json(
        { success: false, error: "listed_price_inr must be a non-negative number" },
        { status: 400 }
      );
    }

    const input: CreateMarketPriceInput = {
      material_type: body.material_type,
      material_name: body.material_name,
      material_brand: body.material_brand || body.supplier_name,
      supplier_name: body.supplier_name,
      product_url: body.product_url,
      spool_weight_grams: Number(body.spool_weight_grams) || 1000,
      listed_price_inr: Number(body.listed_price_inr),
      delivery_charge_inr: Number(body.delivery_charge_inr) || 0,
      is_approved: Boolean(body.is_approved),
      is_preferred: Boolean(body.is_preferred),
      notes: body.notes,
      created_by: body.created_by || "admin",
    };

    const created = await createMarketPrice(input);

    return NextResponse.json(
      { success: true, market_price: created },
      { status: 201 }
    );
  } catch (error: any) {
    console.error("POST /api/materials/market-prices error:", error);
    return apiError(error);
  }
}

