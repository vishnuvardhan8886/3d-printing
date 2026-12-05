import { NextRequest, NextResponse } from "next/server";
import { apiError } from "@/lib/apiError";
import { checkIsAdmin } from "@/lib/auth";
import { getMaterials, updateMaterial, updateMaterialStock } from "@/lib/materialsStore";
import { getMarketMaterialPrices } from "@/lib/marketPriceStore";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  if (!(await checkIsAdmin(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const materials = await getMaterials();
    const marketPrices = await getMarketMaterialPrices();

    // Enrich inventory items with market reference rates and low stock alerts
    const inventory = materials.map((m) => {
      const isLowStock = m.current_stock_grams <= m.min_stock_threshold_grams;
      const matchedMarket = marketPrices.find(
        (mp) => mp.material_type.toLowerCase() === m.type.toLowerCase()
      );

      return {
        ...m,
        is_low_stock: isLowStock,
        market_reference_price_inr: matchedMarket?.listed_price_inr || null,
        market_cost_per_gram: matchedMarket?.approved_cost_per_gram || matchedMarket?.cost_per_gram || null,
        market_supplier: matchedMarket?.supplier_name || null,
        storage_location: m.storage_location || "Shelf A1 (Workshop)",
      };
    });

    return NextResponse.json({
      success: true,
      count: inventory.length,
      inventory,
    });
  } catch (err: any) {
    return apiError(err);
  }
}

export async function PUT(req: NextRequest) {
  if (!(await checkIsAdmin(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const body = await req.json();
    const { id, currentStockGrams, storageLocation, minStockThresholdGrams, reason } = body;

    if (!id) {
      return NextResponse.json(
        { success: false, error: "Material ID is required." },
        { status: 400 }
      );
    }

    let updated = null;
    if (currentStockGrams !== undefined) {
      updated = await updateMaterialStock(id, Number(currentStockGrams), reason || "Manual Inventory Adjustment");
    }

    if (storageLocation !== undefined || minStockThresholdGrams !== undefined) {
      updated = await updateMaterial(id, {
        storage_location: storageLocation,
        min_stock_threshold_grams: minStockThresholdGrams ? Number(minStockThresholdGrams) : undefined,
      });
    }

    return NextResponse.json({
      success: true,
      message: "Inventory item updated successfully",
      item: updated,
    });
  } catch (err: any) {
    return apiError(err, 400);
  }
}
