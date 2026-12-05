import { NextRequest, NextResponse } from "next/server";
import { apiError } from "@/lib/apiError";
import {
  getMarketPriceById,
  correctMarketPrice,
  approveMarketPrice,
  rejectMarketPrice,
  setPreferredSupplier,
  deleteMarketPrice,
  getMarketPriceHistory,
} from "@/lib/marketPriceStore";
import { checkIsAdmin } from "@/lib/adminAuth";

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const item = await getMarketPriceById(params.id);
    if (!item) {
      return NextResponse.json(
        { success: false, error: "Market price record not found" },
        { status: 404 }
      );
    }

    const history = await getMarketPriceHistory(item.id, 20);

    return NextResponse.json({
      success: true,
      market_price: item,
      history,
    });
  } catch (error: any) {
    console.error("GET /api/materials/market-prices/[id] error:", error);
    return apiError(error);
  }
}

export async function PUT(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const isAdmin = await checkIsAdmin(req);
    if (!isAdmin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const action = body.action || "correct_price";

    if (action === "correct_price") {
      if (body.listed_price_inr === undefined || Number(body.listed_price_inr) < 0) {
        return NextResponse.json(
          { success: false, error: "Valid listed_price_inr is required" },
          { status: 400 }
        );
      }

      const updated = await correctMarketPrice(params.id, {
        listed_price_inr: Number(body.listed_price_inr),
        spool_weight_grams: body.spool_weight_grams ? Number(body.spool_weight_grams) : undefined,
        delivery_charge_inr: body.delivery_charge_inr !== undefined ? Number(body.delivery_charge_inr) : undefined,
        notes: body.notes,
        corrected_by: body.corrected_by || "admin",
      });

      if (!updated) {
        return NextResponse.json(
          { success: false, error: "Market price not found" },
          { status: 404 }
        );
      }

      return NextResponse.json({ success: true, market_price: updated });
    }

    if (action === "approve") {
      const updated = await approveMarketPrice(params.id, body.approved_by || "admin");
      if (!updated) {
        return NextResponse.json(
          { success: false, error: "Market price not found" },
          { status: 404 }
        );
      }
      return NextResponse.json({ success: true, market_price: updated });
    }

    if (action === "reject") {
      const updated = await rejectMarketPrice(params.id, body.reason, body.rejected_by || "admin");
      if (!updated) {
        return NextResponse.json(
          { success: false, error: "Market price not found" },
          { status: 404 }
        );
      }
      return NextResponse.json({ success: true, market_price: updated });
    }

    if (action === "set_preferred") {
      const updated = await setPreferredSupplier(params.id);
      if (!updated) {
        return NextResponse.json(
          { success: false, error: "Market price not found" },
          { status: 404 }
        );
      }
      return NextResponse.json({ success: true, market_price: updated });
    }

    return NextResponse.json(
      { success: false, error: `Invalid action: ${action}` },
      { status: 400 }
    );
  } catch (error: any) {
    console.error("PUT /api/materials/market-prices/[id] error:", error);
    return apiError(error);
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const isAdmin = await checkIsAdmin(req);
    if (!isAdmin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const deleted = await deleteMarketPrice(params.id);
    if (!deleted) {
      return NextResponse.json(
        { success: false, error: "Market price record not found" },
        { status: 404 }
      );
    }
    return NextResponse.json({ success: true, message: "Market price deleted" });
  } catch (error: any) {
    console.error("DELETE /api/materials/market-prices/[id] error:", error);
    return apiError(error);
  }
}

