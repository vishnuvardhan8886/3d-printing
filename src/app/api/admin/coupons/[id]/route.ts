import { NextRequest, NextResponse } from "next/server";
import { apiError } from "@/lib/apiError";
import { updateCoupon, deleteCoupon, getCoupons } from "@/lib/couponsStore";
import { checkIsAdmin } from "@/lib/auth";

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    if (!(await checkIsAdmin(req))) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const coupons = await getCoupons();
    const coupon = coupons.find((c) => c.id === params.id || c.code.toUpperCase() === params.id.toUpperCase());

    if (!coupon) {
      return NextResponse.json({ success: false, error: "Coupon not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true, coupon });
  } catch (err: any) {
    return apiError(err);
  }
}

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    if (!(await checkIsAdmin(req))) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const updated = await updateCoupon(params.id, body);

    return NextResponse.json({ success: true, coupon: updated });
  } catch (err: any) {
    return apiError(err, 400);
  }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    if (!(await checkIsAdmin(req))) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await deleteCoupon(params.id);
    return NextResponse.json({ success: true, message: "Coupon deleted successfully" });
  } catch (err: any) {
    return apiError(err, 400);
  }
}

