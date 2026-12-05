import { NextRequest, NextResponse } from "next/server";
import { apiError } from "@/lib/apiError";
import { getOrderById, updateOrderStatus } from "@/lib/ordersStore";
import { getCustomerByToken } from "@/lib/customerAuth";
import { getCurrentProfile } from "@/lib/auth";
import { checkIsAdmin } from "@/lib/adminAuth";
import { safeEqual } from "@/lib/safeEqual";

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const order = await getOrderById(params.id);
    if (!order) {
      return NextResponse.json(
        { success: false, error: "Order not found" },
        { status: 404 }
      );
    }

    // Access authorization check
    const { searchParams } = new URL(req.url);
    const guestToken = searchParams.get("token") || req.headers.get("x-customer-token");

    const authHeader = req.headers.get("authorization");
    const cookieToken = req.cookies.get("customer_token")?.value;
    const token = authHeader?.startsWith("Bearer ") ? authHeader.substring(7) : cookieToken;

    let authenticatedUserId: string | null = null;
    let isAdmin = false;

    if (token) {
      const customer = await getCustomerByToken(token);
      if (customer) authenticatedUserId = customer.id;
    }

    const currentProfile = await getCurrentProfile();
    if (currentProfile) {
      authenticatedUserId = currentProfile.id;
      isAdmin = currentProfile.role === "admin";
    }

    // Is admin OR is order owner OR has valid customer token
    const isOwner = Boolean(
      isAdmin ||
      (authenticatedUserId && order.user_id === authenticatedUserId) ||
      (guestToken && order.customer_token && safeEqual(guestToken, order.customer_token))
    );

    if (!isOwner) {
      return NextResponse.json(
        { success: false, error: "Unauthorized access to order" },
        { status: 403 }
      );
    }

    // If customer view, sanitize admin internal notes
    const sanitizedOrder = { ...order };
    if (!isAdmin) {
      delete sanitizedOrder.internal_notes;
    }

    return NextResponse.json({
      success: true,
      order: sanitizedOrder,
      isAdmin,
    });
  } catch (err: any) {
    console.error("GET /api/orders/[id] error:", err);
    return apiError(err);
  }
}

export async function PUT(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const isAdmin = await checkIsAdmin(req);
    if (!isAdmin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { status, notes, changedBy } = body;

    if (!status) {
      return NextResponse.json(
        { success: false, error: "New status is required" },
        { status: 400 }
      );
    }

    const updated = await updateOrderStatus(params.id, status, notes, changedBy || "admin");

    return NextResponse.json({
      success: true,
      message: `Order status updated to ${status}`,
      order: updated,
    });
  } catch (err: any) {
    console.error("PUT /api/orders/[id] error:", err);
    return apiError(err, 400);
  }
}

