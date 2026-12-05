import { NextRequest, NextResponse } from "next/server";
import { apiError } from "@/lib/apiError";
import {
  getCustomRequestByIdOrNumber,
  updateCustomRequestStatus,
} from "@/lib/requestsStore";
import { checkIsAdmin, getCurrentUser } from "@/lib/auth";
import { CustomRequestStatus } from "@/types/database";

export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { searchParams } = new URL(request.url);
    const token = searchParams.get("token") || undefined;

    const isAdmin = await checkIsAdmin(request);
    const currentUser = await getCurrentUser();
    const adminMode = isAdmin;

    const customReq = await getCustomRequestByIdOrNumber(params.id, {
      admin: adminMode,
      userId: currentUser?.id,
      token,
    });

    if (!customReq) {
      return NextResponse.json(
        { error: "Request not found or access unauthorized." },
        { status: 404 }
      );
    }

    return NextResponse.json({ request: customReq });
  } catch (err: any) {
    return apiError(err);
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    if (!(await checkIsAdmin(request))) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { status, admin_notes, note } = body;

    const validStatuses: CustomRequestStatus[] = [
      "submitted",
      "under_review",
      "need_more_info",
      "ready_for_quotation",
      "quoted",
      "accepted",
      "rejected",
      "cancelled",
    ];

    if (status && !validStatuses.includes(status)) {
      return NextResponse.json(
        { error: `Invalid status '${status}'. Must be one of: ${validStatuses.join(", ")}` },
        { status: 400 }
      );
    }

    const targetStatus = status || "under_review";
    const statusNote = note || admin_notes || undefined;

    const updated = await updateCustomRequestStatus(
      params.id,
      targetStatus,
      statusNote,
      "admin"
    );

    if (!updated) {
      return NextResponse.json({ error: "Request not found" }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      message: `Request status updated to '${targetStatus}'.`,
      request: updated,
    });
  } catch (err: any) {
    return apiError(err);
  }
}
