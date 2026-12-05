import { NextRequest, NextResponse } from "next/server";
import { apiError } from "@/lib/apiError";
import { getPurchases, recordPurchase } from "@/lib/materialsStore";
import { checkIsAdmin } from "@/lib/auth";

export async function GET(request: NextRequest) {
  try {
    if (!(await checkIsAdmin(request))) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const materialId = searchParams.get("material_id") || undefined;

    const purchases = await getPurchases(materialId);
    return NextResponse.json({ purchases });
  } catch (err: any) {
    return apiError(err);
  }
}

export async function POST(request: NextRequest) {
  try {
    if (!(await checkIsAdmin(request))) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const {
      material_id,
      purchase_date,
      supplier_name,
      brand,
      purchase_price,
      weight_grams,
      invoice_number,
      notes,
    } = body;

    if (!material_id || !supplier_name || !purchase_price || !weight_grams) {
      return NextResponse.json(
        { error: "Material, supplier, purchase price, and spool weight are required." },
        { status: 400 }
      );
    }

    const price = Number(purchase_price);
    const weight = Number(weight_grams);

    if (price <= 0 || weight <= 0) {
      return NextResponse.json(
        { error: "Purchase price and weight must be greater than zero." },
        { status: 400 }
      );
    }

    const purchase = await recordPurchase({
      material_id,
      purchase_date,
      supplier_name,
      brand,
      purchase_price: price,
      weight_grams: weight,
      invoice_number,
      notes,
    });

    return NextResponse.json({ purchase }, { status: 201 });
  } catch (err: any) {
    return apiError(err);
  }
}
