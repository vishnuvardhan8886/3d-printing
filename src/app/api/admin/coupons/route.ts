import { NextRequest, NextResponse } from "next/server";
import { apiError } from "@/lib/apiError";
import { getCoupons, createCoupon } from "@/lib/couponsStore";
import { checkIsAdmin } from "@/lib/auth";

export async function GET(req: NextRequest) {
  try {
    if (!(await checkIsAdmin(req))) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const activeOnly = searchParams.get("active") === "true";
    const coupons = await getCoupons({ activeOnly });

    return NextResponse.json({ success: true, coupons });
  } catch (err: any) {
    return apiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    if (!(await checkIsAdmin(req))) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const coupon = await createCoupon(body);

    return NextResponse.json({ success: true, coupon }, { status: 201 });
  } catch (err: any) {
    return apiError(err, 400);
  }
}

