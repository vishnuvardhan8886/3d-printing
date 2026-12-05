import { NextRequest, NextResponse } from "next/server";
import { apiError } from "@/lib/apiError";
import {
  getNotificationTemplates,
  updateNotificationTemplate,
  previewNotificationTemplate,
  getNotificationLogs,
  NotificationEvent,
} from "@/lib/notifications";
import { checkIsAdmin } from "@/lib/auth";

export async function GET(req: NextRequest) {
  try {
    if (!(await checkIsAdmin(req))) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const view = searchParams.get("view");

    if (view === "logs") {
      const logs = getNotificationLogs();
      return NextResponse.json({ success: true, logs });
    }

    const templates = getNotificationTemplates();
    return NextResponse.json({ success: true, templates });
  } catch (err: any) {
    return apiError(err);
  }
}

export async function PUT(req: NextRequest) {
  try {
    if (!(await checkIsAdmin(req))) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    if (!body.event) {
      return NextResponse.json({ success: false, error: "Event name is required." }, { status: 400 });
    }

    const updated = updateNotificationTemplate(body.event as NotificationEvent, {
      enabled: body.enabled,
      subject: body.subject,
      body: body.body,
    });

    return NextResponse.json({ success: true, template: updated });
  } catch (err: any) {
    return apiError(err, 400);
  }
}

export async function POST(req: NextRequest) {
  try {
    if (!(await checkIsAdmin(req))) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const event = body.event as NotificationEvent;
    const sampleData = body.sampleData || {
      recipientName: "Aditi Rao",
      orderNumber: "FR-ORD-00105",
      amount: 1450,
      trackingNumber: "BD938472910IN",
      courierName: "Blue Dart Express",
      pickupLocation: "VIFORGE 3D Tech Studio, Indiranagar",
      productName: "Minimalist Hex Pen Holder",
      ticketId: "FR-TCK-00102",
      couponCode: "PRINTFEST",
    };

    const preview = previewNotificationTemplate(event, sampleData);
    return NextResponse.json({ success: true, preview });
  } catch (err: any) {
    return apiError(err, 400);
  }
}

