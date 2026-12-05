import { NextRequest, NextResponse } from "next/server";
import { apiError } from "@/lib/apiError";
import { getTickets, createTicket, getWhatsAppSupportUrl } from "@/lib/supportStore";
import { getCustomerFromRequest, getCustomerByToken } from "@/lib/customerAuth";
import { getCurrentUser } from "@/lib/adminAuth";

export async function GET(req: NextRequest) {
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
        { success: false, error: "Authentication required to access support tickets." },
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

    const tickets = await getTickets({
      customerId,
      customerEmail,
      isAdmin: false,
    });

    return NextResponse.json({ success: true, tickets });
  } catch (err: any) {
    return apiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    const customer = await getCustomerFromRequest(req);
    const customerId = customer ? customer.id : null;
    const customerName = body.customerName || customer?.full_name;
    const customerEmail = body.customerEmail || customer?.email;
    const customerPhone = body.customerPhone || customer?.phone || null;

    if (!customerName || !customerEmail) {
      return NextResponse.json(
        { success: false, error: "Customer name and email are required to submit a ticket." },
        { status: 400 }
      );
    }

    const ticket = await createTicket({
      customerId,
      customerName,
      customerEmail,
      customerPhone,
      orderNumber: body.orderNumber,
      category: body.category || "order_issue",
      priority: body.priority || "medium",
      subject: body.subject,
      description: body.description,
      attachments: body.attachments || [],
    });

    const whatsappUrl = await getWhatsAppSupportUrl({ ticketId: ticket.id, orderNumber: body.orderNumber });

    return NextResponse.json(
      {
        success: true,
        ticket,
        whatsappUrl,
      },
      { status: 201 }
    );
  } catch (err: any) {
    return apiError(err, 400);
  }
}

