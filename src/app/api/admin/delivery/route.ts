import { NextRequest, NextResponse } from "next/server";
import { apiError } from "@/lib/apiError";
import { checkIsAdmin } from "@/lib/auth";
import { getShipments, updateShipmentDelivery } from "@/lib/productionStore";
import { getOrders } from "@/lib/ordersStore";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  if (!(await checkIsAdmin(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const { searchParams } = new URL(req.url);
    const deliveryType = searchParams.get("type") || undefined;
    const deliveryStatus = searchParams.get("status") || undefined;

    const shipments = await getShipments({ deliveryType, deliveryStatus });
    const orders = await getOrders();

    // Enrich shipments with order totals, customer contact and order number
    const enriched = shipments.map((s) => {
      const order = orders.find((o) => o.id === s.order_id);
      return {
        ...s,
        order_number: order?.order_number || "FR-ORD",
        customer_name: order?.customer_name || s.recipient_name || "Customer",
        customer_phone: order?.customer_phone || s.recipient_phone || "",
        customer_email: order?.customer_email || "",
        order_status: order?.status || "confirmed",
        order_type: order?.order_type || "catalog",
        total_amount: order?.total_amount || 0,
        balance_due: order?.balance_due || 0,
      };
    });

    return NextResponse.json({
      success: true,
      count: enriched.length,
      shipments: enriched,
    });
  } catch (err: any) {
    return apiError(err);
  }
}

export async function PUT(req: NextRequest) {
  if (!(await checkIsAdmin(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const body = await req.json();
    const {
      orderId,
      shippingProvider,
      trackingNumber,
      dispatchDate,
      expectedDeliveryDate,
      deliveryStatus,
      pickupConfirmationCode,
      deliveryNotes,
      trackingUrl,
    } = body;

    if (!orderId) {
      return NextResponse.json(
        { success: false, error: "orderId is required." },
        { status: 400 }
      );
    }

    const updated = await updateShipmentDelivery(orderId, {
      shippingProvider,
      trackingNumber,
      dispatchDate,
      expectedDeliveryDate,
      deliveryStatus,
      pickupConfirmationCode,
      deliveryNotes,
      trackingUrl,
    });

    return NextResponse.json({
      success: true,
      message: "Shipment & delivery details updated successfully",
      shipment: updated,
    });
  } catch (err: any) {
    return apiError(err, 400);
  }
}

