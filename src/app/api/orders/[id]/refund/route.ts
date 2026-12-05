import { NextRequest, NextResponse } from "next/server";
import { apiError } from "@/lib/apiError";
import { processOrderRefund } from "@/lib/ordersStore";
import { checkIsAdmin, getCurrentProfile } from "@/lib/adminAuth";

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const isAdmin = await checkIsAdmin(req);
    if (!isAdmin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { paymentId, refundAmount, reason } = body;

    // Resolve authenticated administrator identity from session or token
    const profile = await getCurrentProfile();
    const actor = profile?.email || profile?.id || "authenticated_admin";

    const result = await processOrderRefund({
      orderId: params.id,
      paymentId,
      refundAmount: refundAmount ? Number(refundAmount) : undefined,
      reason,
      actor,
    });

    return NextResponse.json({
      success: true,
      message: "Refund processed successfully.",
      order: result.order,
      refund: result.refund,
    });
  } catch (err: any) {
    console.error("POST /api/orders/[id]/refund error:", err);
    return apiError(err, 400);
  }
}

