import { NextRequest, NextResponse } from "next/server";
import { apiError } from "@/lib/apiError";
import { getTicketById, addTicketMessage, getWhatsAppSupportUrl } from "@/lib/supportStore";
import { getCustomerFromRequest, getCustomerByToken } from "@/lib/customerAuth";
import { checkIsAdmin, getCurrentUser } from "@/lib/adminAuth";

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const authHeader = req.headers.get("authorization");
    const cookieToken = req.cookies.get("customer_token")?.value;
    const token = authHeader?.startsWith("Bearer ") ? authHeader.substring(7) : cookieToken;

    let customerId: string | undefined = undefined;
    let customerEmail: string | undefined = undefined;

    if (token) {
      const customer = await getCustomerByToken(token);
      if (customer) {
        customerId = customer.id;
        customerEmail = customer.email;
      }
    }

    if (!customerId) {
      const supUser = await getCurrentUser();
      if (supUser) {
        customerId = supUser.id;
        customerEmail = supUser.email;
      }
    }

    if (!customerId && !customerEmail) {
      return NextResponse.json(
        { success: false, error: "Authentication required to access support ticket." },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(req.url);
    const emailParam = searchParams.get("email");

    if (emailParam && customerEmail && emailParam.trim().toLowerCase() !== customerEmail.trim().toLowerCase()) {
      return NextResponse.json(
        { success: false, error: "Forbidden: You cannot access tickets of another customer." },
        { status: 403 }
      );
    }

    const ticket = await getTicketById(params.id, {
      customerId,
      customerEmail,
      isAdmin: false,
    });

    if (!ticket) {
      return NextResponse.json({ success: false, error: "Ticket not found." }, { status: 404 });
    }

    const whatsappUrl = await getWhatsAppSupportUrl({ ticketId: ticket.id, orderNumber: ticket.order_number || undefined });

    return NextResponse.json({ success: true, ticket, whatsappUrl });
  } catch (err: any) {
    return apiError(err, 403);
  }
}

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const customer = await getCustomerFromRequest(req);
    const isAdmin = await checkIsAdmin(req);
    if (!customer && !isAdmin) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const ticket = await getTicketById(params.id, { isAdmin: true });
    if (!ticket) {
      return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
    }
    if (!isAdmin && (!customer || ticket.customer_id !== customer.id)) {
      return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 });
    }

    const body = await req.json();
    const customerName = isAdmin
      ? body.senderName || "VIFORGE Support (Staff)"
      : customer?.full_name || "Customer";

    if (!body.message || !body.message.trim()) {
      return NextResponse.json({ success: false, error: "Message body is required." }, { status: 400 });
    }

    const message = await addTicketMessage({
      ticketId: params.id,
      sender: isAdmin ? "admin" : "customer",
      senderName: customerName,
      message: body.message,
      attachments: body.attachments || [],
      isInternalNote: false, // Customers can never write internal notes
    });

    return NextResponse.json({ success: true, message }, { status: 201 });
  } catch (err: any) {
    return apiError(err, 400);
  }
}

