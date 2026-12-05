import { NextRequest, NextResponse } from "next/server";
import { apiError } from "@/lib/apiError";
import { getTickets, createTicket } from "@/lib/supportStore";
import { checkIsAdmin } from "@/lib/auth";
import { TicketCategory, TicketPriority, TicketStatus } from "@/types/database";

export async function GET(req: NextRequest) {
  try {
    if (!(await checkIsAdmin(req))) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status") as TicketStatus | undefined;
    const priority = searchParams.get("priority") as TicketPriority | undefined;
    const category = searchParams.get("category") as TicketCategory | undefined;
    const search = searchParams.get("search") || undefined;

    const tickets = await getTickets({
      status,
      priority,
      category,
      search,
      isAdmin: true,
    });

    return NextResponse.json({ success: true, tickets });
  } catch (err: any) {
    return apiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    if (!(await checkIsAdmin(req))) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const ticket = await createTicket({
      customerName: body.customerName,
      customerEmail: body.customerEmail,
      customerPhone: body.customerPhone,
      orderNumber: body.orderNumber,
      category: body.category || "order_issue",
      priority: body.priority || "medium",
      subject: body.subject,
      description: body.description,
      attachments: body.attachments,
    });

    return NextResponse.json({ success: true, ticket }, { status: 201 });
  } catch (err: any) {
    return apiError(err, 400);
  }
}

