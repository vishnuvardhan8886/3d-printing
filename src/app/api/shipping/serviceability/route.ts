import { NextRequest, NextResponse } from "next/server";
import { checkShippingServiceability } from "@/lib/courierService";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const pincode = searchParams.get("pincode");

    if (!pincode) {
      return NextResponse.json(
        { serviceable: false, message: "Pincode is required" },
        { status: 400 }
      );
    }

    const weightGrams = Number(searchParams.get("weight")) || 250;
    const result = await checkShippingServiceability({
      deliveryPincode: pincode,
      weightGrams,
    });

    return NextResponse.json(result);
  } catch (err: any) {
    console.error("GET /api/shipping/serviceability error:", err);
    return NextResponse.json(
      { serviceable: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}
