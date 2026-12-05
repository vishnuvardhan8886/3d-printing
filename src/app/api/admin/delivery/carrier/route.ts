import { NextRequest, NextResponse } from "next/server";
import { apiError } from "@/lib/apiError";
import { checkIsAdmin } from "@/lib/auth";
import {
  checkShippingServiceability,
  calculateShippingFee,
  generateShippingLabelHtml,
  createCarrierShipment,
} from "@/lib/courierService";
import { getOrderById } from "@/lib/ordersStore";
import { getBusinessSettings } from "@/lib/settingsStore";

export async function POST(req: NextRequest) {
  if (!(await checkIsAdmin(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const body = await req.json();
    const { action } = body;

    if (action === "check_serviceability") {
      const { deliveryPincode, weightGrams } = body;
      if (!deliveryPincode) {
        return NextResponse.json(
          { success: false, error: "deliveryPincode is required." },
          { status: 400 }
        );
      }
      const result = await checkShippingServiceability({ deliveryPincode, weightGrams });
      return NextResponse.json({ success: true, result });
    }

    if (action === "calculate_rate") {
      const { subtotal, weightGrams } = body;
      const estimate = await calculateShippingFee(Number(subtotal) || 0, Number(weightGrams) || 200);
      return NextResponse.json({ success: true, estimate });
    }

    if (action === "generate_label") {
      const { orderId } = body;
      if (!orderId) {
        return NextResponse.json(
          { success: false, error: "orderId is required." },
          { status: 400 }
        );
      }

      const order = await getOrderById(orderId);
      if (!order) {
        return NextResponse.json(
          { success: false, error: "Order not found." },
          { status: 404 }
        );
      }

      const settings = await getBusinessSettings();
      const shipment = order.shipment;

      const labelData = {
        orderNumber: order.order_number,
        senderName: settings.business_name,
        senderAddress: settings.studio_address,
        senderPhone: settings.support_phone,
        recipientName: shipment?.recipient_name || order.customer_name,
        recipientAddress: shipment?.address_line1 || "Customer Address",
        recipientPhone: shipment?.recipient_phone || order.customer_phone,
        city: shipment?.city || "Bengaluru",
        state: shipment?.state || "Karnataka",
        postalCode: shipment?.postal_code || "560001",
        weightGrams: order.items?.reduce((sum, i) => sum + (100 * i.quantity), 0) || 250,
        shippingProvider: shipment?.shipping_provider || "Delhivery Surface",
        trackingNumber: shipment?.tracking_number || "AWB-PENDING",
        dispatchDate: shipment?.dispatch_date || new Date().toISOString(),
      };

      const html = generateShippingLabelHtml(labelData);
      return new NextResponse(html, {
        headers: { "Content-Type": "text/html; charset=utf-8" },
      });
    }

    if (action === "create_shipment") {
      const { orderId, preferredCourier } = body;
      const order = await getOrderById(orderId);
      if (!order) {
        return NextResponse.json({ success: false, error: "Order not found" }, { status: 404 });
      }

      const result = await createCarrierShipment({
        orderId: order.id,
        orderNumber: order.order_number,
        recipientName: order.customer_name,
        recipientPhone: order.customer_phone,
        addressLine1: order.shipment?.address_line1 || "Customer Address",
        city: order.shipment?.city || "Bengaluru",
        state: order.shipment?.state || "Karnataka",
        postalCode: order.shipment?.postal_code || "560001",
        weightGrams: 300,
        preferredCourier,
      });

      return NextResponse.json({ success: true, shipment: result });
    }

    return NextResponse.json(
      { success: false, error: "Invalid action. Supported: check_serviceability, calculate_rate, generate_label, create_shipment." },
      { status: 400 }
    );
  } catch (err: any) {
    return apiError(err);
  }
}
