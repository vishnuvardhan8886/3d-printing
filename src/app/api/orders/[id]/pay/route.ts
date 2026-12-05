import { NextRequest, NextResponse } from "next/server";
import { apiError } from "@/lib/apiError";
import { getOrderById, initiateOrderPayment } from "@/lib/ordersStore";
import { getCustomerFromRequest } from "@/lib/customerAuth";
import { checkIsAdmin } from "@/lib/auth";
import { safeEqual } from "@/lib/safeEqual";

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    let body: any = {};
    try {
      body = await req.json();
    } catch {
      body = {};
    }

    const order = await getOrderById(params.id);
    if (!order) {
      return NextResponse.json(
        { success: false, error: "Order not found" },
        { status: 404 }
      );
    }

    const customer = await getCustomerFromRequest(req);
    const isAdmin = await checkIsAdmin(req);
    const guestToken =
      req.nextUrl.searchParams.get("token") ||
      req.headers.get("x-customer-token") ||
      body.customerToken;

    const isAuthorized = Boolean(
      isAdmin ||
        (customer && order.user_id && order.user_id === customer.id) ||
        (customer &&
          order.customer_email &&
          customer.email &&
          order.customer_email.toLowerCase() === customer.email.toLowerCase()) ||
        (order.customer_token && guestToken && safeEqual(guestToken, order.customer_token))
    );

    if (!isAuthorized) {
      return NextResponse.json(
        { success: false, error: "Unauthorized access to order payment" },
        { status: 403 }
      );
    }

    const paymentType: "advance" | "balance" | "full" = body.paymentType || "balance";

    let expectedAmount = 0;
    if (paymentType === "advance") {
      expectedAmount = order.advance_amount_required;
    } else if (paymentType === "balance") {
      expectedAmount = order.balance_due;
    } else {
      expectedAmount = order.balance_due > 0 ? order.balance_due : order.total_amount;
    }

    // Reject if client attempts to override the DB-computed amount
    const clientAmount = body.amount ?? body.totalAmount;
    if (
      clientAmount !== undefined &&
      clientAmount !== null &&
      Math.abs(Number(clientAmount) - expectedAmount) > 0.01
    ) {
      return NextResponse.json(
        { success: false, error: "Invalid payment amount: client amount does not match order balance." },
        { status: 400 }
      );
    }

    const result = await initiateOrderPayment(params.id, paymentType);

    return NextResponse.json({
      success: true,
      payableAmount: result.payableAmount,
      razorpayOrder: result.razorpayOrder,
      keyId: result.keyId,
    });
  } catch (err: any) {
    console.error("POST /api/orders/[id]/pay error:", err);
    return apiError(err, 400);
  }
}
