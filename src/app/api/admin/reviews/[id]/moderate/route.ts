import { NextRequest, NextResponse } from "next/server";
import { apiError } from "@/lib/apiError";
import { moderateReview } from "@/lib/reviewsStore";
import { checkIsAdmin } from "@/lib/auth";

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    if (!(await checkIsAdmin(req))) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    if (!body.status) {
      return NextResponse.json({ success: false, error: "Review status is required." }, { status: 400 });
    }

    const updated = await moderateReview(params.id, body.status, body.adminResponse);
    return NextResponse.json({ success: true, review: updated });
  } catch (err: any) {
    return apiError(err, 400);
  }
}

