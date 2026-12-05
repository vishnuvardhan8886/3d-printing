import { NextRequest, NextResponse } from "next/server";
import { apiError } from "@/lib/apiError";
import { getQuoteById, updateQuoteStatus } from "@/lib/quotesStore";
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
        { success: false, error: "Quotation not found" },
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
        { success: false, error: "Unauthorized: you do not have permission to update this quotation." },
        { status: 403 }
      );
    }

    const action = body.action === "changes_requested" ? "changes_requested" : "rejected";
    await updateQuoteStatus(quote.id, action, body.notes);

    return NextResponse.json({
      success: true,
      message: action === "changes_requested" ? "Changes requested on quotation" : "Quotation rejected",
      status: action,
    });
  } catch (err: any) {
    console.error("POST /api/quotes/[id]/reject error:", err);
    return apiError(err);
  }
}
