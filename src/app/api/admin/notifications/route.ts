import { NextRequest, NextResponse } from "next/server";
import { apiError } from "@/lib/apiError";
import { getNotificationLogs, sendNotification, NotificationPayload } from "@/lib/notifications";
import { checkIsAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    if (!(await checkIsAdmin(req))) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const orderNumber = searchParams.get("orderNumber") || undefined;
    const email = searchParams.get("email") || undefined;

    let logs = getNotificationLogs(orderNumber);
    if (email) {
      logs = logs.filter((l) => l.recipientEmail.toLowerCase() === email.toLowerCase());
    }

    return NextResponse.json({ success: true, logs });
  } catch (err: any) {
    return apiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    if (!(await checkIsAdmin(req))) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body: NotificationPayload = await req.json();
    if (!body.event || !body.recipientEmail || !body.recipientName) {
      return NextResponse.json(
        { success: false, error: "event, recipientEmail, and recipientName are required" },
        { status: 400 }
      );
    }

    const logEntry = await sendNotification(body);
    return NextResponse.json({ success: true, notification: logEntry }, { status: 201 });
  } catch (err: any) {
    return apiError(err);
  }
}

