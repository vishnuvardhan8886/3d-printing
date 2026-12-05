import { NextRequest, NextResponse } from "next/server";
import { apiError } from "@/lib/apiError";
import { getTicketById, addTicketMessage, updateTicketStatus } from "@/lib/supportStore";
import { checkIsAdmin } from "@/lib/auth";
import { TicketStatus } from "@/types/database";

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    if (!(await checkIsAdmin(req))) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const ticket = await getTicketById(params.id, { isAdmin: true });
    if (!ticket) {
      return NextResponse.json({ success: false, error: "Ticket not found." }, { status: 404 });
    }

    return NextResponse.json({ success: true, ticket });
  } catch (err: any) {
    return apiError(err);
  }
}

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    if (!(await checkIsAdmin(req))) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    if (!body.message || !body.message.trim()) {
      return NextResponse.json({ success: false, error: "Message body is required." }, { status: 400 });
    }

    const message = await addTicketMessage({
      ticketId: params.id,
      sender: "admin",
      senderName: body.senderName || "VIFORGE Support (Staff)",
      message: body.message,
      attachments: body.attachments || [],
      isInternalNote: Boolean(body.isInternalNote),
    });

    return NextResponse.json({ success: true, message }, { status: 201 });
  } catch (err: any) {
    return apiError(err, 400);
  }
}

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    if (!(await checkIsAdmin(req))) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    if (!body.status) {
      return NextResponse.json({ success: false, error: "Status is required." }, { status: 400 });
    }

    const updated = await updateTicketStatus(params.id, body.status as TicketStatus);
    return NextResponse.json({ success: true, ticket: updated });
  } catch (err: any) {
    return apiError(err, 400);
  }
}

