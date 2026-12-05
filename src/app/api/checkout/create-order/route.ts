import { NextRequest, NextResponse } from "next/server";
import { createCatalogOrder, CreateCatalogOrderInput } from "@/lib/ordersStore";
import { getCustomerFromRequest } from "@/lib/customerAuth";

export async function POST(req: NextRequest) {
  try {
    const isProduction = process.env.NODE_ENV === "production";
    const body = await req.json();

    if (isProduction && body.paymentMode === "simulation") {
      return NextResponse.json(
        { success: false, error: "Payment simulation mode is forbidden in production environments." },
        { status: 403 }
      );
    }

    if (!body.customerName || !body.customerEmail || !body.customerPhone) {
      return NextResponse.json(
        { success: false, error: "Customer name, email and phone number are required." },
        { status: 400 }
      );
    }

    if (!body.items || !Array.isArray(body.items) || body.items.length === 0) {
      return NextResponse.json(
        { success: false, error: "Cart is empty. Please select products to checkout." },
        { status: 400 }
      );
    }

    // Resolve authenticated user strictly from session (never trust body.userId)
    const customer = await getCustomerFromRequest(req);
    const userId = customer ? customer.id : null;

    const input: CreateCatalogOrderInput = {
      customerName: body.customerName,
      customerEmail: body.customerEmail,
      customerPhone: body.customerPhone,
      userId,
      items: body.items,
      deliveryType: body.deliveryType === "pickup" ? "pickup" : "courier",
      address: body.address,
      pickupLocation: body.pickupLocation,
      internalNotes: body.internalNotes,
      couponCode: body.couponCode,
      paymentMode: body.paymentMode === "razorpay_test" ? "razorpay_test" : "simulation",
    };

    const result = await createCatalogOrder(input);

    return NextResponse.json(
      {
        success: true,
        order: result.order,
        razorpayOrder: result.razorpayOrder,
        customerToken: result.customerToken,
      },
      { status: 201 }
    );
  } catch (err: any) {
    console.error("POST /api/checkout/create-order error:", err);
    const isSetupError = Boolean(err.message && err.message.includes("Razorpay Test Mode is not configured"));
    return NextResponse.json(
      {
        success: false,
        error: err.message || "Failed to process checkout order",
        setupRequired: isSetupError,
      },
      { status: 400 }
    );
  }
}

