import { NextRequest, NextResponse } from "next/server";
import { apiError } from "@/lib/apiError";
import { mergeGuestWishlist, getCustomerWishlist } from "@/lib/wishlistStore";
import { getCustomerFromRequest } from "@/lib/customerAuth";

export async function POST(req: NextRequest) {
  try {
    const customer = await getCustomerFromRequest(req);
    if (!customer) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }
    const customerId = customer.id;

    const body = await req.json();
    const guestIds = Array.isArray(body.guestProductIds) ? body.guestProductIds : [];
    const addedCount = await mergeGuestWishlist(customerId, guestIds);
    const items = await getCustomerWishlist(customerId);

    return NextResponse.json({
      success: true,
      addedCount,
      items,
    });
  } catch (err: any) {
    return apiError(err);
  }
}

