import { NextRequest, NextResponse } from "next/server";
import { apiError } from "@/lib/apiError";
import { getReviews, createReview, getProductRatingSummary } from "@/lib/reviewsStore";
import { getCustomerFromRequest } from "@/lib/customerAuth";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const productId = searchParams.get("productId");

    if (!productId) {
      return NextResponse.json({ success: false, error: "Product ID is required." }, { status: 400 });
    }

    const reviews = await getReviews({ productId, status: "approved" });
    const summary = await getProductRatingSummary(productId);

    return NextResponse.json({
      success: true,
      reviews,
      summary,
    });
  } catch (err: any) {
    return apiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    // Resolve authenticated customer if present (never trust body.customerId)
    const customer = await getCustomerFromRequest(req);
    const customerId = customer ? customer.id : null;
    const customerEmail = customer ? customer.email : body.customerEmail;
    const customerName = customer ? customer.full_name : body.customerName;

    if (!customerEmail || !customerName) {
      return NextResponse.json(
        { success: false, error: "Customer name and verified account email are required." },
        { status: 400 }
      );
    }

    const review = await createReview({
      productId: body.productId,
      orderId: body.orderId,
      customerId,
      customerEmail,
      customerName,
      rating: body.rating,
      title: body.title,
      comment: body.comment,
      images: body.images,
    });

    return NextResponse.json({ success: true, review }, { status: 201 });
  } catch (err: any) {
    return apiError(err, 400);
  }
}

