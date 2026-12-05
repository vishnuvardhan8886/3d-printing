import { NextRequest, NextResponse } from "next/server";
import { apiError } from "@/lib/apiError";
import { getMaterials, createMaterial } from "@/lib/materialsStore";
import { checkIsAdmin } from "@/lib/auth";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const includeInactive = searchParams.get("all") === "true";

    const materials = await getMaterials(includeInactive);
    return NextResponse.json({ materials });
  } catch (err: any) {
    return apiError(err);
  }
}

export async function POST(request: NextRequest) {
  try {
    const isAdmin = await checkIsAdmin(request);
    if (!isAdmin) {
      return NextResponse.json({ error: "Unauthorized: Admin privileges required." }, { status: 403 });
    }

    const body = await request.json();
    const {
      name,
      type,
      brand,
      color,
      purchase_price,
      spool_weight_grams,
      current_stock_grams,
      min_stock_threshold_grams,
      supplier_name,
      notes,
    } = body;

    if (!name || !type || purchase_price === undefined || spool_weight_grams === undefined) {
      return NextResponse.json(
        { error: "Name, type, purchase price, and spool weight are required." },
        { status: 400 }
      );
    }

    const price = Number(purchase_price);
    const weight = Number(spool_weight_grams);

    if (price <= 0 || weight <= 0) {
      return NextResponse.json(
        { error: "Purchase price and spool weight must be positive numbers." },
        { status: 400 }
      );
    }

    const material = await createMaterial({
      name,
      type,
      brand,
      color,
      purchase_price: price,
      spool_weight_grams: weight,
      current_stock_grams: current_stock_grams !== undefined ? Number(current_stock_grams) : undefined,
      min_stock_threshold_grams: min_stock_threshold_grams !== undefined ? Number(min_stock_threshold_grams) : undefined,
      supplier_name,
      notes,
    });

    return NextResponse.json({ material }, { status: 201 });
  } catch (err: any) {
    return apiError(err);
  }
}
