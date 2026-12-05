import { NextRequest, NextResponse } from "next/server";
import { apiError } from "@/lib/apiError";
import { getReviews } from "@/lib/reviewsStore";
import { checkIsAdmin } from "@/lib/auth";
import { ReviewStatus } from "@/types/database";

export async function GET(req: NextRequest) {
  try {
    if (!(await checkIsAdmin(req))) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status") as ReviewStatus | undefined;
    const productId = searchParams.get("productId") || undefined;

    const reviews = await getReviews({
      status,
      productId,
      admin: true,
    });

    return NextResponse.json({ success: true, reviews });
  } catch (err: any) {
    return apiError(err);
  }
}

