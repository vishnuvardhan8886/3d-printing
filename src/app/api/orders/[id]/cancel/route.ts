import { NextRequest, NextResponse } from "next/server";
import { apiError } from "@/lib/apiError";
import { cancelOrder, getOrderById } from "@/lib/ordersStore";
import { checkIsAdmin, getCurrentUser } from "@/lib/adminAuth";
import { getCustomerByToken } from "@/lib/customerAuth";
import { safeEqual } from "@/lib/safeEqual";

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const order = await getOrderById(params.id);
    if (!order) {
      return NextResponse.json({ success: false, error: "Order not found" }, { status: 404 });
    }

    const isAdmin = await checkIsAdmin(req);

    // Check customer session
    const authHeader = req.headers.get("authorization");
    const cookieToken = req.cookies.get("customer_token")?.value;
    const token = authHeader?.startsWith("Bearer ") ? authHeader.substring(7) : cookieToken;
    let customerUserId: string | null = null;
    if (token) {
      const customer = await getCustomerByToken(token);
      if (customer) customerUserId = customer.id;
    }
    if (!customerUserId) {
      const supUser = await getCurrentUser();
      if (supUser) customerUserId = supUser.id;
    }

    // Check query token for guest orders
    const { searchParams } = new URL(req.url);
    const guestToken = searchParams.get("token") || req.headers.get("x-customer-token");

    const isAllowed = Boolean(
      isAdmin ||
      (customerUserId && order.user_id === customerUserId) ||
      (guestToken && order.customer_token && safeEqual(guestToken, order.customer_token))
    );

    if (!isAllowed) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    let body: any = {};
    try {
      body = await req.json();
    } catch {
      body = {};
    }

    const reason = body.reason || "Cancelled by user request";
    const actor = isAdmin ? "admin" : customerUserId ? `customer_${customerUserId}` : "customer_guest";

    const cancelled = await cancelOrder(params.id, reason, actor);

    return NextResponse.json({
      success: true,
      message: "Order successfully cancelled and inventory restocked.",
      order: cancelled,
    });
  } catch (err: any) {
    console.error("POST /api/orders/[id]/cancel error:", err);
    return apiError(err, 400);
  }
}

