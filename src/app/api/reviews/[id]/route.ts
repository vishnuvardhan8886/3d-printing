import { NextRequest, NextResponse } from "next/server";
import { apiError } from "@/lib/apiError";
import { getReviewById, updateReview, deleteReview } from "@/lib/reviewsStore";
import { getCustomerFromRequest, getCustomerByToken } from "@/lib/customerAuth";
import { checkIsAdmin } from "@/lib/auth";

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const review = await getReviewById(params.id);
    if (!review) {
      return NextResponse.json({ success: false, error: "Review not found" }, { status: 404 });
    }
    return NextResponse.json({ success: true, review });
  } catch (err: any) {
    return apiError(err);
  }
}

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const customer = await getCustomerFromRequest(req);
    const isAdmin = await checkIsAdmin(req);
    if (!customer && !isAdmin) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const review = await getReviewById(params.id);
    if (!review) {
      return NextResponse.json({ success: false, error: "Review not found" }, { status: 404 });
    }

    if (!isAdmin && (!customer || review.customer_id !== customer.id)) {
      return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
    }

    const body = await req.json();
    const customerId = customer?.id || review.customer_id || "";

    const updated = await updateReview(params.id, customerId, {
      rating: body.rating,
      title: body.title,
      comment: body.comment,
      images: body.images,
    });

    return NextResponse.json({ success: true, review: updated });
  } catch (err: any) {
    return apiError(err, 400);
  }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const isAdmin = await checkIsAdmin(req);

    const authHeader = req.headers.get("authorization");
    const cookieToken = req.cookies.get("customer_token")?.value;
    const token = authHeader?.startsWith("Bearer ") ? authHeader.substring(7) : cookieToken;

    let customerId: string | undefined = undefined;
    if (token) {
      const customer = await getCustomerByToken(token);
      if (customer) customerId = customer.id;
    }

    const success = await deleteReview(params.id, customerId, isAdmin);
    if (!success) {
      return NextResponse.json({ success: false, error: "Review not found or deletion not allowed." }, { status: 404 });
    }

    return NextResponse.json({ success: true, message: "Review deleted successfully" });
  } catch (err: any) {
    return apiError(err, 400);
  }
}

