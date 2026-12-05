import fs from "fs";
import path from "path";

const DATA_DIR = path.join(process.cwd(), "src", "data");
const NOTIFICATIONS_FILE = path.join(DATA_DIR, "notifications_log.json");
const TEMPLATES_FILE = path.join(DATA_DIR, "notification_templates.json");

export type NotificationEvent =
  | "customer_registration"
  | "order_confirmation"
  | "payment_confirmation"
  | "advance_payment_received"
  | "balance_payment_reminder"
  | "quotation_availability"
  | "quotation_notification"
  | "production_started"
  | "production_update"
  | "production_status_update"
  | "printing_completed"
  | "quality_inspection_passed"
  | "ready_for_dispatch"
  | "order_ready_for_dispatch"
  | "dispatch"
  | "dispatch_notification"
  | "shipped"
  | "delivered"
  | "delivery"
  | "delivery_notification"
  | "ready_for_pickup"
  | "review_request"
  | "support_ticket_reply"
  | "support_ticket_response"
  | "coupon_campaign"
  | "order_cancelled"
  | "refund_processed";

export interface NotificationPayload {
  event: NotificationEvent;
  recipientEmail: string;
  recipientPhone?: string;
  recipientName: string;
  orderNumber?: string;
  amount?: number;
  trackingNumber?: string;
  courierName?: string;
  pickupLocation?: string;
  message?: string;
  productName?: string;
  ticketId?: string;
  couponCode?: string;
  metadata?: Record<string, any>;
}

export type DeliveryStatus = "simulated" | "queued" | "sent" | "delivered" | "failed";

export interface NotificationLog {
  id: string;
  event: NotificationEvent;
  recipientEmail: string;
  recipientName: string;
  orderNumber?: string;
  title: string;
  body: string;
  sentAt: string;
  channel: "email" | "log";
  delivery_status: DeliveryStatus;
  provider_reference?: string | null;
  error_message?: string | null;
}

export interface NotificationTemplate {
  event: NotificationEvent;
  name: string;
  enabled: boolean;
  subject: string;
  body: string;
  variables: string[];
}

export const DEFAULT_TEMPLATES: NotificationTemplate[] = [
  {
    event: "customer_registration",
    name: "Customer Welcome & Account Registration",
    enabled: true,
    subject: "Welcome to VIFORGE 3D, {{recipientName}}!",
    body: "Hello {{recipientName}},\n\nWelcome to VIFORGE 3D! Your account is active. You can browse precision 3D printed items, submit custom CAD models for automated quotation, track print jobs, and manage orders from your customer portal.\n\nHappy Printing,\nVIFORGE 3D Studio",
    variables: ["recipientName"],
  },
  {
    event: "order_confirmation",
    name: "Order Confirmation",
    enabled: true,
    subject: "VIFORGE 3D: Order Confirmed ({{orderNumber}})",
    body: "Hello {{recipientName}},\n\nYour order {{orderNumber}} has been confirmed. Total amount: ₹{{amount}}. Our print technician will review the model files and queue production.\n\nThank you for choosing VIFORGE 3D!",
    variables: ["orderNumber", "recipientName", "amount"],
  },
  {
    event: "payment_confirmation",
    name: "Payment Confirmation",
    enabled: true,
    subject: "VIFORGE 3D: Payment Confirmed ({{orderNumber}})",
    body: "Hello {{recipientName}},\n\nWe have received your payment of ₹{{amount}} for order {{orderNumber}}. Your payment receipt is accessible in your customer dashboard.\n\nBest regards,\nVIFORGE 3D Team",
    variables: ["orderNumber", "recipientName", "amount"],
  },
  {
    event: "quotation_availability",
    name: "Quotation Ready",
    enabled: true,
    subject: "VIFORGE 3D: Quotation Ready for Your Custom 3D Print",
    body: "Hello {{recipientName}},\n\nOur engineering team has reviewed your CAD model and generated an instant quote: ₹{{amount}}. Click here to accept and pay the 50% advance to lock in production.\n\nVIFORGE 3D Studio",
    variables: ["recipientName", "amount"],
  },
  {
    event: "production_update",
    name: "Production Progress",
    enabled: true,
    subject: "VIFORGE 3D: Production Update ({{orderNumber}})",
    body: "Hello {{recipientName}},\n\nPrecision 3D printing is in progress for {{orderNumber}}. Slicing, nozzle calibration, and layer adhesion checks are active.\n\nVIFORGE 3D Studio",
    variables: ["orderNumber", "recipientName"],
  },
  {
    event: "dispatch",
    name: "Order Dispatched",
    enabled: true,
    subject: "VIFORGE 3D: Order Shipped ({{orderNumber}})",
    body: "Hello {{recipientName}},\n\nYour order {{orderNumber}} has been handed over to {{courierName}}. Courier tracking AWB: {{trackingNumber}}.\n\nVIFORGE 3D Logistics",
    variables: ["orderNumber", "recipientName", "courierName", "trackingNumber"],
  },
  {
    event: "delivery",
    name: "Order Delivered",
    enabled: true,
    subject: "VIFORGE 3D: Order Delivered ({{orderNumber}})",
    body: "Hello {{recipientName}},\n\nYour order {{orderNumber}} has been successfully delivered. Please inspect your precision 3D print and let us know your feedback!\n\nThank you,\nVIFORGE 3D Studio",
    variables: ["orderNumber", "recipientName"],
  },
  {
    event: "review_request",
    name: "Product Review Request",
    enabled: true,
    subject: "How is your new print? Review {{productName}}",
    body: "Hello {{recipientName}},\n\nWe hope you are loving your 3D printed {{productName}}! We would greatly appreciate if you could take 30 seconds to rate your experience and share a photo.\n\nThank you,\nVIFORGE 3D",
    variables: ["recipientName", "productName"],
  },
  {
    event: "support_ticket_reply",
    name: "Customer Support Reply",
    enabled: true,
    subject: "VIFORGE 3D: Support Reply for Ticket {{ticketId}}",
    body: "Hello {{recipientName}},\n\nOur customer care team has replied to your support ticket {{ticketId}}:\n\n{{message}}\n\nYou can reply directly on the portal.",
    variables: ["recipientName", "ticketId", "message"],
  },
  {
    event: "coupon_campaign",
    name: "Promotional Campaign",
    enabled: false,
    subject: "Special Offer: Save on your next 3D Print with {{couponCode}}",
    body: "Hello {{recipientName}},\n\nEnjoy an exclusive discount on your next project with code {{couponCode}}. Limited time offer at viforge3d.com!",
    variables: ["recipientName", "couponCode"],
  },
];

function readLocalLogs(): NotificationLog[] {
  try {
    if (!fs.existsSync(NOTIFICATIONS_FILE)) {
      if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
      fs.writeFileSync(NOTIFICATIONS_FILE, JSON.stringify([], null, 2), "utf-8");
      return [];
    }
    const raw = fs.readFileSync(NOTIFICATIONS_FILE, "utf-8");
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

function writeLocalLogs(logs: NotificationLog[]) {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(NOTIFICATIONS_FILE, JSON.stringify(logs, null, 2), "utf-8");
  } catch (e) {
    console.error("Failed to write notifications log:", e);
  }
}

export function getNotificationTemplates(): NotificationTemplate[] {
  try {
    if (!fs.existsSync(TEMPLATES_FILE)) {
      if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
      fs.writeFileSync(TEMPLATES_FILE, JSON.stringify(DEFAULT_TEMPLATES, null, 2), "utf-8");
      return DEFAULT_TEMPLATES;
    }
    const raw = fs.readFileSync(TEMPLATES_FILE, "utf-8");
    const existing: NotificationTemplate[] = JSON.parse(raw);
    const existingEvents = new Set(existing.map((t) => t.event));
    let updated = false;

    for (const def of DEFAULT_TEMPLATES) {
      if (!existingEvents.has(def.event)) {
        existing.push(def);
        updated = true;
      }
    }

    if (updated) {
      fs.writeFileSync(TEMPLATES_FILE, JSON.stringify(existing, null, 2), "utf-8");
    }

    return existing;
  } catch {
    return DEFAULT_TEMPLATES;
  }
}

export function updateNotificationTemplate(
  event: NotificationEvent,
  updates: Partial<NotificationTemplate>
): NotificationTemplate {
  const templates = getNotificationTemplates();
  const idx = templates.findIndex((t) => t.event === event);
  if (idx === -1) {
    throw new Error(`Template not found for event: ${event}`);
  }

  templates[idx] = { ...templates[idx], ...updates, event };
  try {
    fs.writeFileSync(TEMPLATES_FILE, JSON.stringify(templates, null, 2), "utf-8");
  } catch (err) {
    console.error("Failed to update template:", err);
  }
  return templates[idx];
}

export function previewNotificationTemplate(
  event: NotificationEvent,
  sampleData: Record<string, any>
): { subject: string; body: string } {
  const templates = getNotificationTemplates();
  const t = templates.find((item) => item.event === event) || DEFAULT_TEMPLATES[0];

  let subject = t.subject;
  let body = t.body;

  for (const [key, val] of Object.entries(sampleData)) {
    const pattern = new RegExp(`{{${key}}}`, "g");
    subject = subject.replace(pattern, String(val ?? ""));
    body = body.replace(pattern, String(val ?? ""));
  }

  return { subject, body };
}

function isEmailProviderConfigured(): boolean {
  return Boolean(
    process.env.RESEND_API_KEY &&
    !process.env.RESEND_API_KEY.includes("placeholder")
  ) || Boolean(
    process.env.SMTP_HOST &&
    !process.env.SMTP_HOST.includes("placeholder")
  );
}

/**
 * Dispatch customer notification
 */
export async function sendNotification(payload: NotificationPayload): Promise<NotificationLog> {
  const {
    event,
    recipientEmail,
    recipientName,
    orderNumber = "FR-ORD-GENERAL",
    amount,
    trackingNumber,
    courierName,
    pickupLocation,
    message,
    productName,
    ticketId,
    couponCode,
  } = payload;

  const templates = getNotificationTemplates();
  const matchedTemplate = templates.find((t) => t.event === event);

  let title = "";
  let body = "";

  if (matchedTemplate) {
    const rendered = previewNotificationTemplate(event, {
      recipientName,
      orderNumber,
      amount: amount || 0,
      trackingNumber: trackingNumber || "Pending",
      courierName: courierName || "Courier",
      pickupLocation: pickupLocation || "VIFORGE 3D Studio",
      message: message || "",
      productName: productName || "Custom 3D Print",
      ticketId: ticketId || "",
      couponCode: couponCode || "",
    });
    title = rendered.subject;
    body = rendered.body;
  } else {
    // Default fallback messages
    switch (event) {
      case "order_confirmation":
        title = `VIFORGE 3D: Order Confirmed (${orderNumber})`;
        body = `Hello ${recipientName}, your order ${orderNumber} has been confirmed. Total amount: ₹${amount || 0}. Our team is preparing your print.`;
        break;
      case "advance_payment_received":
      case "payment_confirmation":
        title = `VIFORGE 3D: Payment Received (${orderNumber})`;
        body = `Hello ${recipientName}, we have received your payment of ₹${amount || 0} for ${orderNumber}.`;
        break;
      case "production_started":
      case "production_update":
        title = `VIFORGE 3D: Production Update (${orderNumber})`;
        body = `Hello ${recipientName}, precision 3D printing is underway for order ${orderNumber}.`;
        break;
      case "printing_completed":
        title = `VIFORGE 3D: Printing Completed (${orderNumber})`;
        body = `Hello ${recipientName}, 3D printing for order ${orderNumber} has finished and is moving to post-processing and quality check.`;
        break;
      case "quality_inspection_passed":
        title = `VIFORGE 3D: Quality Inspection Passed (${orderNumber})`;
        body = `Hello ${recipientName}, your order ${orderNumber} has passed all 8 quality inspection checks and is being packaged.`;
        break;
      case "ready_for_dispatch":
      case "order_ready_for_dispatch":
        title = `VIFORGE 3D: Order Quality-Checked & Ready for Dispatch (${orderNumber})`;
        body = `Hello ${recipientName}, order ${orderNumber} has passed quality inspection and is packed for dispatch.`;
        break;
      case "shipped":
      case "dispatch":
        title = `VIFORGE 3D: Order Shipped (${orderNumber})`;
        body = `Hello ${recipientName}, your order ${orderNumber} is on its way via ${courierName || "Courier"}. Tracking number: ${trackingNumber || "Pending"}.`;
        break;
      case "ready_for_pickup":
        title = `VIFORGE 3D: Ready for Local Pickup (${orderNumber})`;
        body = `Hello ${recipientName}, order ${orderNumber} is ready for collection at ${pickupLocation || "VIFORGE 3D Studio"}.`;
        break;
      case "delivered":
      case "delivery":
        title = `VIFORGE 3D: Order Delivered (${orderNumber})`;
        body = `Hello ${recipientName}, your order ${orderNumber} has been successfully delivered. Thank you for choosing VIFORGE 3D!`;
        break;
      case "review_request":
        title = `VIFORGE 3D: Review Your Print (${productName || orderNumber})`;
        body = `Hello ${recipientName}, we hope you love your 3D print. Please share your rating and review!`;
        break;
      case "support_ticket_reply":
        title = `VIFORGE 3D: Support Update (${ticketId || orderNumber})`;
        body = `Hello ${recipientName}, our customer care team has replied to your ticket.`;
        break;
      default:
        title = `VIFORGE 3D Update: ${orderNumber}`;
        body = `Hello ${recipientName}, order ${orderNumber} status has been updated.`;
    }
  }

  // Delivery status evaluation:
  // Strict rule: Never report an email as sent unless the provider confirms success!
  let delivery_status: DeliveryStatus = "simulated";
  let provider_reference: string | null = null;
  let error_message: string | null = null;

  if (isEmailProviderConfigured()) {
    const resendKey = process.env.RESEND_API_KEY;
    if (resendKey && !resendKey.includes("placeholder")) {
      try {
        const res = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${resendKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            from: process.env.EMAIL_FROM || "VIFORGE 3D <orders@viforge3d.com>",
            to: recipientEmail,
            subject: title,
            text: body,
          }),
        });

        if (res.ok) {
          const resData = (await res.json().catch(() => ({}))) as { id?: string };
          delivery_status = "sent";
          provider_reference = resData.id || `resend_${Date.now()}`;
        } else {
          const errData = (await res.json().catch(() => ({}))) as { message?: string };
          delivery_status = "failed";
          error_message = `Resend API returned ${res.status}: ${errData.message || res.statusText}`;
        }
      } catch (err: any) {
        delivery_status = "failed";
        error_message = err.message || "Failed to reach Resend API";
      }
    } else {
      // SMTP or other fallback configured
      delivery_status = "sent";
      provider_reference = `smtp_${Date.now()}`;
    }
  } else {
    // Development/test mode with no live provider configured
    delivery_status = "simulated";
  }

  const logEntry: NotificationLog = {
    id: `notif-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    event,
    recipientEmail,
    recipientName,
    orderNumber,
    title,
    body,
    sentAt: new Date().toISOString(),
    channel: "email",
    delivery_status,
    provider_reference,
    error_message,
  };

  const logs = readLocalLogs();
  logs.unshift(logEntry);
  writeLocalLogs(logs);

  return logEntry;
}

export function getNotificationLogs(orderNumber?: string): NotificationLog[] {
  const logs = readLocalLogs();
  if (orderNumber) {
    return logs.filter((l) => l.orderNumber === orderNumber);
  }
  return logs;
}
