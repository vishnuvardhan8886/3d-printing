import { NextRequest, NextResponse } from "next/server";
import { apiError } from "@/lib/apiError";
import { validateCoupon } from "@/lib/couponsStore";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    if (!body.code) {
      return NextResponse.json(
        { success: false, error: "Coupon code is required" },
        { status: 400 }
      );
    }

    const subtotal = Number(body.subtotal) || 0;
    const items = Array.isArray(body.items) ? body.items : [];
    const customerEmail = body.customerEmail;
    const isCustomQuote = Boolean(body.isCustomQuote);

    const result = await validateCoupon({
      code: body.code,
      subtotal,
      items,
      customerEmail,
      isCustomQuote,
    });

    if (!result.valid) {
      return NextResponse.json(
        { success: false, error: result.error, discountAmount: 0, finalSubtotal: subtotal },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      valid: true,
      coupon: {
        code: result.coupon?.code,
        discount_type: result.coupon?.discount_type,
        discount_value: result.coupon?.discount_value,
      },
      discountAmount: result.discountAmount,
      finalSubtotal: result.finalSubtotal,
    });
  } catch (err: any) {
    return apiError(err);
  }
}

