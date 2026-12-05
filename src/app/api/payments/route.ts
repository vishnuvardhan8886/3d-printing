import { NextRequest, NextResponse } from "next/server";
import { apiError } from "@/lib/apiError";
import { getPayments, getOrderById } from "@/lib/ordersStore";
import { checkIsAdmin } from "@/lib/adminAuth";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const admin = await checkIsAdmin(req);
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const orderId = searchParams.get("order_id") || undefined;
    const status = searchParams.get("status") || undefined;

    const payments = await getPayments({ orderId, status });

    // Enrich payments with customer details from orders
    const enriched = await Promise.all(
      payments.map(async (p) => {
        const order = await getOrderById(p.order_id);
        return {
          ...p,
          order_number: order?.order_number || p.order_id,
          customer_name: order?.customer_name || "Customer",
          customer_email: order?.customer_email || "",
          order_type: order?.order_type || "catalog",
          order_total: order?.total_amount || 0,
        };
      })
    );

    return NextResponse.json({
      success: true,
      count: enriched.length,
      payments: enriched,
    });
  } catch (err: any) {
    console.error("GET /api/payments error:", err);
    return apiError(err);
  }
}
