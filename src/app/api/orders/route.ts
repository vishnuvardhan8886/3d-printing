import { NextRequest, NextResponse } from "next/server";
import { apiError } from "@/lib/apiError";
import { getOrders, OrderFilters } from "@/lib/ordersStore";
import { getCustomerByToken } from "@/lib/customerAuth";
import { getCurrentProfile } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status") || undefined;
    const paymentStatus = searchParams.get("payment_status") || undefined;
    const orderType = searchParams.get("order_type") || undefined;
    const search = searchParams.get("search") || undefined;
    const customerToken = searchParams.get("token") || undefined;
    const userIdParam = searchParams.get("user_id") || undefined;

    // Check auth context
    const authHeader = req.headers.get("authorization");
    const cookieToken = req.cookies.get("customer_token")?.value;
    const token = authHeader?.startsWith("Bearer ") ? authHeader.substring(7) : cookieToken;

    let authenticatedUserId: string | undefined = undefined;
    let isAdmin = false;

    if (token) {
      const customer = await getCustomerByToken(token);
      if (customer) {
        authenticatedUserId = customer.id;
        if (customer.role === "admin") isAdmin = true;
      }
    }

    const currentProfile = await getCurrentProfile();
    if (currentProfile) {
      authenticatedUserId = currentProfile.id;
      isAdmin = currentProfile.role === "admin";
    }

    const filters: OrderFilters = {
      status,
      paymentStatus,
      orderType,
      search,
    };

    // Customer isolation rules:
    // If not admin, restrict strictly to authenticated user's own orders or explicit guest customer token
    if (!isAdmin) {
      if (customerToken) {
        filters.customerToken = customerToken;
      } else if (authenticatedUserId) {
        filters.userId = authenticatedUserId;
      } else {
        // Unauthenticated visitor cannot harvest other users' orders by providing a raw user_id parameter
        return NextResponse.json({ success: true, count: 0, orders: [] });
      }
    } else {
      // Admin can filter by anything
      if (userIdParam) filters.userId = userIdParam;
      if (customerToken) filters.customerToken = customerToken;
    }

    const orders = await getOrders(filters);
    const sanitizedOrders = isAdmin
      ? orders
      : orders.map(({ customer_token, ...rest }) => rest);

    return NextResponse.json({
      success: true,
      count: sanitizedOrders.length,
      orders: sanitizedOrders,
    });
  } catch (err: any) {
    console.error("GET /api/orders error:", err);
    return apiError(err);
  }
}
