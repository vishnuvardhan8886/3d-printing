import { NextRequest, NextResponse } from "next/server";
import { apiError } from "@/lib/apiError";
import { getQuoteById, updateQuoteStatus } from "@/lib/quotesStore";
import { createCustomOrderFromQuote } from "@/lib/ordersStore";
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

    const quote = await getQuoteById(params.id);

    if (!quote) {
      return NextResponse.json(
        { success: false, error: "Quotation not found." },
        { status: 404 }
      );
    }

    const customer = await getCustomerFromRequest(req);
    const isAdmin = await checkIsAdmin(req);
    const tokenParam = req.nextUrl.searchParams.get("token") || req.headers.get("x-quote-token");
    const quoteAccessToken = (quote as any).access_token || (quote as any).accessToken;

    const isAuthorized = Boolean(
      isAdmin ||
        (customer && quote.customer_id && quote.customer_id === customer.id) ||
        (customer &&
          quote.customer_email &&
          customer.email &&
          quote.customer_email.toLowerCase() === customer.email.toLowerCase()) ||
        (quoteAccessToken && tokenParam && safeEqual(tokenParam, quoteAccessToken))
    );

    if (!isAuthorized) {
      return NextResponse.json(
        { success: false, error: "Unauthorized: you do not have permission to accept this quotation." },
        { status: 403 }
      );
    }

    if (quote.status !== "sent") {
      return NextResponse.json(
        { success: false, error: `Quotation is in '${quote.status}' status and cannot be accepted. Must be in 'sent' status.` },
        { status: 409 }
      );
    }

    if (quote.valid_until && new Date(quote.valid_until).getTime() < Date.now()) {
      return NextResponse.json({ error: "Quote expired" }, { status: 410 });
    }

    // Create custom order FIRST so quote stays 'sent' if order creation fails
    const result = await createCustomOrderFromQuote({
      quoteId: quote.id,
      quoteNumber: quote.quote_number,
      customerName: quote.customer_name,
      customerEmail: quote.customer_email,
      customerPhone: quote.customer_phone || "9876543210",
      userId: customer?.id ?? quote.customer_id ?? undefined,
      modelName: body.modelName || "Custom 3D Fabrication Model",
      materialType: body.materialType || "PLA",
      quantity: (quote as any).quantity || body.quantity || 1,
      subtotal: quote.subtotal,
      deliveryFee: quote.delivery_fee,
      totalAmount: quote.total_amount,
      advancePercentage: quote.advance_percentage,
      advanceAmount: quote.advance_amount,
      balanceAmount: quote.balance_amount,
      deliveryType: body.deliveryType || "courier",
      address: body.address,
    });

    if (!result?.order) {
      return NextResponse.json({ success: false, error: "Order creation failed" }, { status: 500 });
    }

    // Mark quote as accepted only after order creation succeeds
    await updateQuoteStatus(quote.id, "accepted");

    return NextResponse.json({
      success: true,
      message: `Quotation accepted. Advance payment order created for ₹${quote.advance_amount}.`,
      order: result.order,
      razorpayOrder: result.razorpayOrder,
    });
  } catch (err: any) {
    console.error("POST /api/quotes/[id]/accept error:", err);
    return apiError(err, 400);
  }
}
