import { NextRequest, NextResponse } from "next/server";
import { apiError } from "@/lib/apiError";
import { verifyWebhookSignature } from "@/lib/razorpay";
import { recordPayment, getOrderByNumber, getOrderById, updateOrderStatus } from "@/lib/ordersStore";
import { createAdminClient } from "@/lib/supabase/admin";
import crypto from "crypto";
import fs from "fs";
import path from "path";

const DATA_DIR = path.join(process.cwd(), "src", "data");
const WEBHOOKS_FILE = path.join(DATA_DIR, "payment_webhooks.json");

function isSupabaseLive(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      !process.env.NEXT_PUBLIC_SUPABASE_URL.includes("placeholder") &&
      process.env.SUPABASE_SERVICE_ROLE_KEY &&
      !process.env.SUPABASE_SERVICE_ROLE_KEY.includes("placeholder")
  );
}

async function isEventProcessed(eventId: string): Promise<boolean> {
  if (isSupabaseLive()) {
    try {
      const admin = createAdminClient();
      const { data, error } = await admin
        .from("payment_webhook_events")
        .select("id")
        .eq("event_id", eventId)
        .limit(1);
      if (!error && data && data.length > 0) {
        return true;
      }
    } catch (err) {
      console.warn("Supabase check for webhook event failed, checking local fallback:", err);
    }
  }

  try {
    if (!fs.existsSync(WEBHOOKS_FILE)) return false;
    const raw = fs.readFileSync(WEBHOOKS_FILE, "utf-8");
    const list: string[] = JSON.parse(raw);
    return list.includes(eventId);
  } catch {
    return false;
  }
}

async function claimEvent(eventId: string, eventType: string, payload: any): Promise<boolean> {
  if (isSupabaseLive()) {
    try {
      const admin = createAdminClient();
      const { error } = await admin.from("payment_webhook_events").insert({
        event_id: eventId,
        event_type: eventType,
        payload,
        processed_at: new Date().toISOString(),
      });
      if (error) {
        if (error.code === "23505" || error.message?.toLowerCase().includes("duplicate")) {
          return false; // Already claimed/processed
        }
        console.warn("Failed to persist webhook event in Supabase:", error);
      }
    } catch (err) {
      console.warn("Failed to persist webhook event in Supabase:", err);
    }
  }

  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    let list: string[] = [];
    if (fs.existsSync(WEBHOOKS_FILE)) {
      list = JSON.parse(fs.readFileSync(WEBHOOKS_FILE, "utf-8"));
    }
    if (list.includes(eventId)) {
      return false;
    }
    list.push(eventId);
    fs.writeFileSync(WEBHOOKS_FILE, JSON.stringify(list, null, 2), "utf-8");
  } catch (err) {
    console.error("Error saving webhook event ID:", err);
  }
  return true;
}

async function releaseEventClaim(eventId: string): Promise<void> {
  if (isSupabaseLive()) {
    const admin = createAdminClient();
    const { error } = await admin
      .from("payment_webhook_events")
      .delete()
      .eq("event_id", eventId);
    if (error) {
      throw new Error(`Failed to release Supabase webhook claim: ${error.message}`);
    }
  }

  if (fs.existsSync(WEBHOOKS_FILE)) {
    const list: string[] = JSON.parse(fs.readFileSync(WEBHOOKS_FILE, "utf-8"));
    const filtered = list.filter((id) => id !== eventId);
    fs.writeFileSync(WEBHOOKS_FILE, JSON.stringify(filtered, null, 2), "utf-8");
  }
}

export async function POST(req: NextRequest) {
  try {
    // 1. Read raw request text for cryptographic HMAC signature verification
    const rawBody = await req.text();
    const signature = req.headers.get("x-razorpay-signature");

    if (!signature) {
      return NextResponse.json(
        { success: false, error: "Missing x-razorpay-signature header" },
        { status: 400 }
      );
    }

    // 2. Verify webhook signature
    const isValid = verifyWebhookSignature({ rawBody, signature });
    if (!isValid) {
      return NextResponse.json(
        { success: false, error: "Invalid webhook signature" },
        { status: 400 }
      );
    }

    const payload = JSON.parse(rawBody);
    const eventId =
      req.headers.get("x-razorpay-event-id") ||
      payload.event_id ||
      payload.id ||
      `sha256_${crypto.createHash("sha256").update(rawBody).digest("hex")}`;
    const eventType = payload.event;

    // 3. Webhook Idempotency Check: claim event_id BEFORE processing
    if (await isEventProcessed(eventId)) {
      return NextResponse.json({
        success: true,
        duplicate: true,
        message: "Webhook event already processed (idempotent)",
        event_id: eventId,
      });
    }
    const claimed = await claimEvent(eventId, eventType, payload);
    if (!claimed) {
      return NextResponse.json({
        success: true,
        duplicate: true,
        message: "Webhook event already processed (idempotent)",
        event_id: eventId,
      });
    }

    // 4. Handle events (release claim on failure so Razorpay retries can reprocess)
    try {
      if (eventType === "payment.captured" || eventType === "order.paid") {
        const paymentEntity = payload.payload?.payment?.entity;
        const orderNumber = paymentEntity?.notes?.order_number || paymentEntity?.description;
        const paymentType = paymentEntity?.notes?.payment_type || "full";
        const amount = paymentEntity?.amount ? paymentEntity.amount / 100 : 0; // Paise to INR

        if (orderNumber && amount > 0) {
          const order = (await getOrderByNumber(orderNumber)) || (await getOrderById(orderNumber));
          if (order) {
            await recordPayment({
              orderId: order.id,
              paymentType,
              amount,
              razorpayOrderId: paymentEntity.order_id,
              razorpayPaymentId: paymentEntity.id,
              status: "captured",
            });
          }
        }
      } else if (eventType === "payment.failed") {
        const paymentEntity = payload.payload?.payment?.entity;
        const orderNumber = paymentEntity?.notes?.order_number;
        if (orderNumber) {
          const order = await getOrderByNumber(orderNumber);
          if (order) {
            await recordPayment({
              orderId: order.id,
              paymentType: paymentEntity?.notes?.payment_type || "full",
              amount: paymentEntity?.amount ? paymentEntity.amount / 100 : 0,
              razorpayOrderId: paymentEntity.order_id,
              razorpayPaymentId: paymentEntity.id,
              status: "failed",
              errorCode: paymentEntity.error_code,
              errorDescription: paymentEntity.error_description,
            });
          }
        }
      } else if (eventType === "refund.processed") {
        const refundEntity = payload.payload?.refund?.entity;
        const orderNumber = refundEntity?.notes?.order_number;
        if (orderNumber) {
          const order = await getOrderByNumber(orderNumber);
          if (order) {
            await updateOrderStatus(order.id, "refunded", "Refund confirmed via Razorpay webhook", "razorpay_webhook");
          }
        }
      }

      return NextResponse.json({
        success: true,
        message: `Processed webhook event ${eventType}`,
        event_id: eventId,
      });
    } catch (procErr) {
      console.error("[webhook] processing failed, releasing claim", eventId, procErr);
      try {
        await releaseEventClaim(eventId);
      } catch (releaseErr) {
        console.error("[webhook] failed to release stale claim", eventId, releaseErr);
      }
      return NextResponse.json({ success: false, error: "Processing failed" }, { status: 500 });
    }
  } catch (err: any) {
    console.error("POST /api/webhooks/razorpay error:", err);
    return apiError(err);
  }
}

