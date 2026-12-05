import { NextRequest, NextResponse } from "next/server";
import { apiError } from "@/lib/apiError";
import { getCustomerWishlist, addToWishlist, removeFromWishlist } from "@/lib/wishlistStore";
import { getCustomerFromRequest } from "@/lib/customerAuth";

export async function GET(req: NextRequest) {
  try {
    const customer = await getCustomerFromRequest(req);
    if (!customer) {
      return NextResponse.json({ success: true, items: [] });
    }

    const items = await getCustomerWishlist(customer.id);
    return NextResponse.json({ success: true, items });
  } catch (err: any) {
    return apiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const customer = await getCustomerFromRequest(req);
    if (!customer) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }
    const customerId = customer.id;

    const body = await req.json();
    if (!body.productId) {
      return NextResponse.json({ success: false, error: "Product ID is required." }, { status: 400 });
    }

    await addToWishlist(customerId, body.productId);
    const items = await getCustomerWishlist(customerId);

    return NextResponse.json({ success: true, items });
  } catch (err: any) {
    return apiError(err);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const customer = await getCustomerFromRequest(req);
    if (!customer) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }
    const customerId = customer.id;

    const { searchParams } = new URL(req.url);
    const productId = searchParams.get("productId");

    if (!productId) {
      return NextResponse.json({ success: false, error: "Product ID is required." }, { status: 400 });
    }

    await removeFromWishlist(customerId, productId);
    const items = await getCustomerWishlist(customerId);

    return NextResponse.json({ success: true, items });
  } catch (err: any) {
    return apiError(err);
  }
}

