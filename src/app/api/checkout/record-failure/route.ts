import { NextRequest, NextResponse } from "next/server";
import { recordPayment, getOrderById, getOrderByNumber } from "@/lib/ordersStore";
import { getCustomerFromRequest } from "@/lib/customerAuth";
import { checkIsAdmin } from "@/lib/auth";
import { safeEqual } from "@/lib/safeEqual";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const orderId = body.orderId || body.orderNumber;
    const razorpayOrderId = body.razorpayOrderId || body.razorpay_order_id;
    const razorpayPaymentId = body.razorpayPaymentId || body.razorpay_payment_id;
    const errorCode = body.errorCode || body.error_code || "GATEWAY_PAYMENT_FAILED";
    const errorDescription = body.errorDescription || body.error_description || "Payment failed or declined at gateway";

    if (!orderId) {
      return NextResponse.json(
        { success: false, error: "Order ID is required to record payment failure." },
        { status: 400 }
      );
    }

    const order = (await getOrderById(orderId)) || (await getOrderByNumber(orderId));
    if (!order) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const customer = await getCustomerFromRequest(req);
    const isAdmin = await checkIsAdmin(req);
    const token =
      body.customer_token ||
      body.customerToken ||
      req.nextUrl.searchParams.get("token") ||
      req.headers.get("x-customer-token");

    const owns = Boolean(
      customer &&
        ((order.user_id && order.user_id === customer.id) ||
          (order.customer_email &&
            customer.email &&
            order.customer_email.toLowerCase() === customer.email.toLowerCase()))
    );
    const tokenOk = Boolean(
      typeof token === "string" &&
        token.length > 0 &&
        order.customer_token &&
        safeEqual(token, order.customer_token ?? "")
    );

    if (!isAdmin && !owns && !tokenOk) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const result = await recordPayment({
      orderId: order.id,
      paymentType: "full",
      amount: 0,
      razorpayOrderId: razorpayOrderId || null,
      razorpayPaymentId: razorpayPaymentId || null,
      status: "failed",
      errorCode,
      errorDescription,
    });

    return NextResponse.json({
      success: true,
      message: "Payment failure recorded successfully. Order remains unpaid with reserved inventory intact.",
      order: result.order,
      payment: result.payment,
    });
  } catch (err: any) {
    console.error("POST /api/checkout/record-failure error:", err);
    return NextResponse.json(
      { success: false, error: "Failed to record payment failure" },
      { status: 500 }
    );
  }
}
