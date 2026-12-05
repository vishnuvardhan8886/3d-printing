import { NextRequest, NextResponse } from "next/server";
import { getOrderById } from "@/lib/ordersStore";
import { getSimulatedTrackingTimeline } from "@/lib/courierService";
import { getCustomerFromRequest } from "@/lib/customerAuth";
import { checkIsAdmin } from "@/lib/auth";
import { safeEqual } from "@/lib/safeEqual";

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;
    const order = await getOrderById(id);

    if (!order) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const customer = await getCustomerFromRequest(req);
    const token =
      req.nextUrl.searchParams.get("token") ||
      req.headers.get("x-customer-token");
    const isAdmin = await checkIsAdmin(req);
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

    const trackingNumber = order.shipment?.tracking_number || undefined;
    const courierName = order.shipment?.courier_name || "Blue Dart Express";

    const timeline = getSimulatedTrackingTimeline(
      order.order_number,
      order.status,
      trackingNumber,
      courierName
    );

    return NextResponse.json({
      success: true,
      timeline,
      is_simulated: true,
      order_id: order.id,
      ...(isAdmin || owns ? { order_number: order.order_number } : {}),
      delivery_type: order.delivery_type,
    });
  } catch (err: any) {
    console.error("GET /api/orders/[id]/tracking error:", err);
    return NextResponse.json(
      { success: false, error: "Failed to fetch tracking details" },
      { status: 500 }
    );
  }
}
