import fs from "fs";
import path from "path";
import crypto from "crypto";
import {
  Order,
  OrderItem,
  OrderStatus,
  OrderPaymentStatus,
  Payment,
  Shipment,
  OrderStatusHistoryEntry,
} from "@/types/database";
import { getProducts, reserveProductStock, restoreProductStock } from "./productsStore";
import { createRazorpayOrder, createRazorpayRefund, isRazorpayLive } from "./razorpay";
import { sendNotification } from "./notifications";
import { createAdminClient } from "@/lib/supabase/admin";
import { assertProductionDatabase } from "@/lib/databaseHealth";
import { validateCoupon, recordCouponRedemption, getCouponByCode } from "./couponsStore";
import { BRAND_CONFIG } from "@/config/brand";

const DATA_DIR = path.join(process.cwd(), "src", "data");
const ORDERS_FILE = path.join(DATA_DIR, "orders.json");
const PAYMENTS_FILE = path.join(DATA_DIR, "payments.json");
const SHIPMENTS_FILE = path.join(DATA_DIR, "shipments.json");
const WEBHOOKS_FILE = path.join(DATA_DIR, "payment_webhooks.json");

function isSupabaseLive(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    !process.env.NEXT_PUBLIC_SUPABASE_URL.includes("placeholder") &&
    process.env.SUPABASE_SERVICE_ROLE_KEY &&
    !process.env.SUPABASE_SERVICE_ROLE_KEY.includes("placeholder")
  );
}

// -----------------------------------------------------------------------------
// VALID STATUS TRANSITION LIFECYCLE
// -----------------------------------------------------------------------------
export const VALID_ORDER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  awaiting_advance: ["payment_pending", "confirmed", "cancelled"],
  payment_pending: ["confirmed", "cancelled", "awaiting_advance"],
  confirmed: ["queued_for_production", "cancelled"],
  queued_for_production: ["printing", "cancelled"],
  printing: ["post_processing", "cancelled"],
  post_processing: ["quality_check", "cancelled"],
  quality_check: ["ready_for_dispatch", "ready_for_pickup", "cancelled"],
  ready_for_dispatch: ["shipped", "cancelled"],
  shipped: ["delivered", "cancelled"],
  delivered: ["refunded"],
  ready_for_pickup: ["picked_up", "cancelled"],
  picked_up: ["refunded"],
  cancelled: ["refunded"],
  refunded: [],
};

export function isValidTransition(current: OrderStatus, next: OrderStatus): boolean {
  if (current === next) return true;
  const allowed = VALID_ORDER_TRANSITIONS[current];
  return allowed ? allowed.includes(next) : false;
}

// -----------------------------------------------------------------------------
// LOCAL FILE STORAGE HELPERS
// -----------------------------------------------------------------------------
export function readLocalOrders(): Order[] {
  try {
    if (!fs.existsSync(ORDERS_FILE)) {
      if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
      fs.writeFileSync(ORDERS_FILE, JSON.stringify([], null, 2), "utf-8");
      return [];
    }
    const raw = fs.readFileSync(ORDERS_FILE, "utf-8");
    return JSON.parse(raw);
  } catch (err) {
    console.error("Error reading orders file:", err);
    return [];
  }
}

export const readOrdersSnapshot = readLocalOrders;

function writeLocalOrders(items: Order[]) {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(ORDERS_FILE, JSON.stringify(items, null, 2), "utf-8");
  } catch (err) {
    console.error("Error writing orders file:", err);
  }
}

function readLocalPayments(): Payment[] {
  try {
    if (!fs.existsSync(PAYMENTS_FILE)) {
      if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
      fs.writeFileSync(PAYMENTS_FILE, JSON.stringify([], null, 2), "utf-8");
      return [];
    }
    const raw = fs.readFileSync(PAYMENTS_FILE, "utf-8");
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

function writeLocalPayments(items: Payment[]) {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(PAYMENTS_FILE, JSON.stringify(items, null, 2), "utf-8");
  } catch (err) {
    console.error("Error writing payments file:", err);
  }
}

function readLocalShipments(): Shipment[] {
  try {
    if (!fs.existsSync(SHIPMENTS_FILE)) {
      if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
      fs.writeFileSync(SHIPMENTS_FILE, JSON.stringify([], null, 2), "utf-8");
      return [];
    }
    const raw = fs.readFileSync(SHIPMENTS_FILE, "utf-8");
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

function writeLocalShipments(items: Shipment[]) {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(SHIPMENTS_FILE, JSON.stringify(items, null, 2), "utf-8");
  } catch (err) {
    console.error("Error writing shipments file:", err);
  }
}

function readLocalWebhooks(): string[] {
  try {
    if (!fs.existsSync(WEBHOOKS_FILE)) {
      if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
      fs.writeFileSync(WEBHOOKS_FILE, JSON.stringify([], null, 2), "utf-8");
      return [];
    }
    const raw = fs.readFileSync(WEBHOOKS_FILE, "utf-8");
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

function writeLocalWebhooks(items: string[]) {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(WEBHOOKS_FILE, JSON.stringify(items, null, 2), "utf-8");
  } catch (err) {
    console.error("Error writing webhooks file:", err);
  }
}

// -----------------------------------------------------------------------------
// SEQUENTIAL NUMBER GENERATORS
// -----------------------------------------------------------------------------
function generateNextOrderNumber(existing: Order[]): string {
  let highest = 100;
  for (const o of existing) {
    const match = o.order_number?.match(/FR-ORD-(\d+)/);
    if (match) {
      const num = parseInt(match[1], 10);
      if (num > highest) highest = num;
    }
  }
  return `FR-ORD-${String(highest + 1).padStart(5, "0")}`;
}

function generateNextInvoiceNumber(existing: Order[]): string {
  let highest = 100;
  for (const o of existing) {
    const match = o.invoice_number?.match(/FR-INV-(\d+)/);
    if (match) {
      const num = parseInt(match[1], 10);
      if (num > highest) highest = num;
    }
  }
  return `FR-INV-${String(highest + 1).padStart(5, "0")}`;
}

function generateNextPaymentNumber(existing: Payment[]): string {
  let highest = 100;
  for (const p of existing) {
    const match = p.payment_number?.match(/FR-PAY-(\d+)/);
    if (match) {
      const num = parseInt(match[1], 10);
      if (num > highest) highest = num;
    }
  }
  return `FR-PAY-${String(highest + 1).padStart(5, "0")}`;
}

// -----------------------------------------------------------------------------
// 1. CREATE READY-MADE PRODUCT CATALOG ORDER
// -----------------------------------------------------------------------------
export interface CreateCatalogOrderInput {
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  userId?: string | null;
  items: {
    productId: string;
    quantity: number;
    color?: string;
  }[];
  deliveryType: "courier" | "pickup";
  address?: {
    recipientName?: string;
    recipientPhone?: string;
    addressLine1?: string;
    addressLine2?: string;
    city?: string;
    state?: string;
    postalCode?: string;
  };
  pickupLocation?: string;
  internalNotes?: string;
  couponCode?: string;
  paymentMode?: "razorpay_test" | "simulation";
}

export interface CreateOrderResult {
  order: Order;
  razorpayOrder: {
    id: string;
    amount: number;
    currency: string;
    keyId: string;
    mode?: "razorpay_test" | "simulation";
    isSimulated?: boolean;
  };
  customerToken: string;
}

export async function createCatalogOrder(input: CreateCatalogOrderInput): Promise<CreateOrderResult> {
  await assertProductionDatabase("createCatalogOrder");
  const { customerName, customerEmail, customerPhone, userId, items, deliveryType, address, pickupLocation } = input;

  if (!customerName || !customerEmail || !customerPhone) {
    throw new Error("Customer name, email and phone number are required.");
  }

  if (!items || !Array.isArray(items) || items.length === 0) {
    throw new Error("At least one product item is required to checkout.");
  }

  // Prevent delivery fee bypass: reject remote shipping address on studio pickup orders
  if (deliveryType === "pickup" && address && (address.addressLine1?.trim() || address.city?.trim() || address.postalCode?.trim())) {
    throw new Error("Shipping address cannot be specified for studio pickup orders. Please select courier delivery.");
  }

  // 1. Fetch live product catalog to verify prices and stock
  const allProducts = await getProducts({ admin: true });
  const orderItems: OrderItem[] = [];
  let calculatedSubtotal = 0;
  const reservedProducts: { id: string; qty: number }[] = [];

  const orderId = `ord-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;

  try {
    for (const item of items) {
      const qty = Math.max(1, Math.floor(Number(item.quantity) || 1));
      if (qty > 100) {
        throw new Error(`Quantity limit exceeded for item ${item.productId}. Maximum allowed quantity per item is 100.`);
      }
      const product = allProducts.find((p) => p.id === item.productId && !p.is_deleted);

      if (!product) {
        throw new Error(`Product not found or unavailable: ${item.productId}`);
      }

      // Prevent customer orders for unapproved or draft products
      if (!product.is_published) {
        throw new Error(
          `Product '${product.name}' is currently in draft/review status and cannot be ordered.`
        );
      }
      if (product.approval_status && product.approval_status !== "approved") {
        throw new Error(
          `Product '${product.name}' has not received owner approval for customer purchase.`
        );
      }

      // Safe stock check and atomic reservation
      const reserveResult = await reserveProductStock(product.id, qty);
      if (!reserveResult.success) {
        throw new Error(reserveResult.error || `Insufficient inventory for ${product.name}`);
      }
      reservedProducts.push({ id: product.id, qty });

      // NEVER trust client prices! Pull server price
      const unitPrice = Number(product.discount_price && product.discount_price > 0 ? product.discount_price : product.price);
      const totalPrice = Math.round(unitPrice * qty * 100) / 100;
      calculatedSubtotal = Math.round((calculatedSubtotal + totalPrice) * 100) / 100;

      orderItems.push({
        id: `item-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        order_id: orderId,
        product_id: product.id,
        product_name: product.name,
        material: product.material,
        color: item.color || (product.colors && product.colors[0]) || "Default",
        quantity: qty,
        unit_price: unitPrice,
        total_price: totalPrice,
        created_at: new Date().toISOString(),
      });
    }

    // 2. Coupon Validation & Discount
    let discountAmount = 0;
    let appliedCouponCode: string | null = null;
    let appliedCouponId: string | null = null;

    if (input.couponCode) {
      const couponValidation = await validateCoupon({
        code: input.couponCode,
        subtotal: calculatedSubtotal,
        customerEmail,
        items: orderItems.map((oi) => ({
          productId: oi.product_id || "",
          categoryId: undefined,
          price: oi.unit_price,
          quantity: oi.quantity,
        })),
      });

      if (!couponValidation.valid) {
        throw new Error(couponValidation.error || "Invalid coupon code.");
      }

      discountAmount = couponValidation.discountAmount;
      appliedCouponCode = couponValidation.coupon?.code || null;
      appliedCouponId = couponValidation.coupon?.id || null;
    }

    // 3. Delivery Fee calculation
    const deliveryFee = deliveryType === "pickup" ? 0 : calculatedSubtotal >= 1500 ? 0 : 99;
    const discountedSubtotal = Math.max(0, calculatedSubtotal - discountAmount);
    const totalAmount = Math.max(0, Math.round((discountedSubtotal + deliveryFee) * 100) / 100);

    const existingOrders = readLocalOrders();
    const orderNumber = generateNextOrderNumber(existingOrders);
    const invoiceNumber = generateNextInvoiceNumber(existingOrders);
    const customerToken = `cust_${crypto.randomBytes(16).toString("hex")}`;
    const now = new Date().toISOString();

    // 4. Create Razorpay order (integer paise: ₹100 = 10000 paise)
    const amountInPaise = Math.round(totalAmount * 100);
    const rzpOrder = await createRazorpayOrder({
      amountInPaise,
      receipt: orderNumber,
      notes: {
        order_number: orderNumber,
        customer_email: customerEmail,
        order_type: "catalog",
        coupon_code: appliedCouponCode || "",
      },
      forceMode: input.paymentMode,
    });

    // 5. Construct Order record
    const initialHistoryEntry: OrderStatusHistoryEntry = {
      id: `osh-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      order_id: orderId,
      old_status: null,
      new_status: "payment_pending",
      notes: appliedCouponCode
        ? `Order placed with coupon ${appliedCouponCode} (discount: ₹${discountAmount}), awaiting payment`
        : "Order placed, awaiting Razorpay payment confirmation",
      changed_by: "system_checkout",
      created_at: now,
    };

    const newOrder: Order = {
      id: orderId,
      order_number: orderNumber,
      user_id: userId || null,
      customer_token: customerToken,
      order_type: "catalog",
      customer_name: customerName.trim(),
      customer_email: customerEmail.trim().toLowerCase(),
      customer_phone: customerPhone.trim(),
      status: "payment_pending",
      payment_status: "unpaid",
      delivery_type: deliveryType,
      subtotal: calculatedSubtotal,
      tax_amount: 0,
      delivery_fee: deliveryFee,
      coupon_code: appliedCouponCode,
      discount_amount: discountAmount,
      total_amount: totalAmount,
      advance_amount_required: totalAmount, // Ready-made products require full payment
      amount_paid: 0,
      balance_due: totalAmount,
      invoice_number: invoiceNumber,
      items: orderItems,
      status_history: [initialHistoryEntry],
      created_at: now,
      updated_at: now,
    };

    // 5. Construct Shipment record
    const newShipment: Shipment = {
      id: `ship-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      order_id: orderId,
      delivery_type: deliveryType,
      recipient_name: address?.recipientName || customerName,
      recipient_phone: address?.recipientPhone || customerPhone,
      address_line1: address?.addressLine1 || null,
      address_line2: address?.addressLine2 || null,
      city: address?.city || null,
      state: address?.state || null,
      postal_code: address?.postalCode || null,
      pickup_location: pickupLocation || (deliveryType === "pickup" ? `${BRAND_CONFIG.studio.name}, ${BRAND_CONFIG.studio.city}` : null),
      created_at: now,
      updated_at: now,
    };

    newOrder.shipment = newShipment;

    // Persist locally
    existingOrders.unshift(newOrder);
    writeLocalOrders(existingOrders);

    const shipments = readLocalShipments();
    shipments.unshift(newShipment);
    writeLocalShipments(shipments);

    // Key ID for client
    const keyId = rzpOrder.keyId || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || process.env.RAZORPAY_KEY_ID || "rzp_test_placeholder";

    return {
      order: newOrder,
      razorpayOrder: {
        id: rzpOrder.id,
        amount: rzpOrder.amount,
        currency: rzpOrder.currency,
        keyId,
        mode: rzpOrder.mode,
        isSimulated: rzpOrder.isSimulated,
      },
      customerToken,
    };
  } catch (err: any) {
    // If any step fails after stock reservation, rollback all reserved stock!
    for (const r of reservedProducts) {
      await restoreProductStock(r.id, r.qty);
    }
    throw err;
  }
}

// -----------------------------------------------------------------------------
// 2. CREATE CUSTOM PRINT ORDER FROM ACCEPTED QUOTATION
// -----------------------------------------------------------------------------
export interface CreateCustomOrderFromQuoteInput {
  quoteId: string;
  quoteNumber: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  userId?: string | null;
  modelName: string;
  materialType: string;
  quantity: number;
  subtotal: number;
  deliveryFee: number;
  totalAmount: number;
  advancePercentage: number;
  advanceAmount: number;
  balanceAmount: number;
  deliveryType?: "courier" | "pickup";
  address?: any;
  paymentMode?: "razorpay_test" | "simulation";
}

export async function createCustomOrderFromQuote(
  input: CreateCustomOrderFromQuoteInput
): Promise<CreateOrderResult> {
  await assertProductionDatabase("createCustomOrderFromQuote");
  const existingOrders = readLocalOrders();
  const orderId = `ord-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
  const orderNumber = generateNextOrderNumber(existingOrders);
  const invoiceNumber = generateNextInvoiceNumber(existingOrders);
  const customerToken = `cust_${crypto.randomBytes(16).toString("hex")}`;
  const now = new Date().toISOString();

  // Create Razorpay order for the ADVANCE amount (50% or configured percentage)
  const advancePaise = Math.round(input.advanceAmount * 100);
  const rzpOrder = await createRazorpayOrder({
    amountInPaise: advancePaise,
    receipt: orderNumber,
    notes: {
      order_number: orderNumber,
      quote_id: input.quoteId,
      payment_type: "advance",
    },
    forceMode: input.paymentMode,
  });

  const initialHistoryEntry: OrderStatusHistoryEntry = {
    id: `osh-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    order_id: orderId,
    old_status: null,
    new_status: "awaiting_advance",
    notes: `Custom quotation accepted. Awaiting ${input.advancePercentage}% advance payment of ₹${input.advanceAmount}`,
    changed_by: "customer_quote_accept",
    created_at: now,
  };

  const orderItem: OrderItem = {
    id: `item-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    order_id: orderId,
    product_name: input.modelName,
    material: input.materialType,
    quantity: input.quantity,
    unit_price: input.subtotal / Math.max(1, input.quantity),
    total_price: input.subtotal,
    created_at: now,
  };

  const newOrder: Order = {
    id: orderId,
    order_number: orderNumber,
    user_id: input.userId || null,
    customer_token: customerToken,
    quote_id: input.quoteId,
    order_type: "custom",
    customer_name: input.customerName.trim(),
    customer_email: input.customerEmail.trim().toLowerCase(),
    customer_phone: input.customerPhone.trim(),
    status: "awaiting_advance",
    payment_status: "unpaid",
    delivery_type: input.deliveryType || "courier",
    subtotal: input.subtotal,
    tax_amount: 0,
    delivery_fee: input.deliveryFee,
    total_amount: input.totalAmount,
    advance_amount_required: input.advanceAmount,
    amount_paid: 0,
    balance_due: input.totalAmount,
    invoice_number: invoiceNumber,
    items: [orderItem],
    status_history: [initialHistoryEntry],
    created_at: now,
    updated_at: now,
  };

  const newShipment: Shipment = {
    id: `ship-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    order_id: orderId,
    delivery_type: input.deliveryType || "courier",
    recipient_name: input.address?.recipientName || input.customerName,
    recipient_phone: input.address?.recipientPhone || input.customerPhone,
    address_line1: input.address?.addressLine1 || null,
    address_line2: input.address?.addressLine2 || null,
    city: input.address?.city || null,
    state: input.address?.state || null,
    postal_code: input.address?.postalCode || null,
    created_at: now,
    updated_at: now,
  };

  newOrder.shipment = newShipment;

  existingOrders.unshift(newOrder);
  writeLocalOrders(existingOrders);

  const keyId = rzpOrder.keyId || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || process.env.RAZORPAY_KEY_ID || "rzp_test_placeholder";

  return {
    order: newOrder,
    razorpayOrder: {
      id: rzpOrder.id,
      amount: rzpOrder.amount,
      currency: rzpOrder.currency,
      keyId,
      mode: rzpOrder.mode,
      isSimulated: rzpOrder.isSimulated,
    },
    customerToken,
  };
}

// -----------------------------------------------------------------------------
// 3. INITIATE PAYMENT FOR EXISTING ORDER (Advance or Balance)
// -----------------------------------------------------------------------------
export async function initiateOrderPayment(
  orderId: string,
  paymentType: "advance" | "balance" | "full",
  paymentMode?: "razorpay_test" | "simulation"
): Promise<{ razorpayOrder: any; payableAmount: number; keyId: string }> {
  const order = await getOrderById(orderId);
  if (!order) {
    throw new Error("Order not found");
  }

  let payableAmount = 0;
  if (paymentType === "advance") {
    payableAmount = order.advance_amount_required;
  } else if (paymentType === "balance") {
    payableAmount = order.balance_due;
  } else {
    payableAmount = order.balance_due > 0 ? order.balance_due : order.total_amount;
  }

  if (payableAmount <= 0) {
    throw new Error("Order has no outstanding balance.");
  }

  const amountInPaise = Math.round(payableAmount * 100);
  const rzpOrder = await createRazorpayOrder({
    amountInPaise,
    receipt: order.order_number,
    notes: {
      order_id: order.id,
      order_number: order.order_number,
      payment_type: paymentType,
    },
    forceMode: paymentMode,
  });

  const keyId = rzpOrder.keyId || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || process.env.RAZORPAY_KEY_ID || "rzp_test_placeholder";

  return {
    razorpayOrder: rzpOrder,
    payableAmount,
    keyId,
  };
}

// -----------------------------------------------------------------------------
// 4. RECORD PAYMENT (IDEMPOTENT & CRYPTOGRAPHICALLY SECURE)
// -----------------------------------------------------------------------------
export interface RecordPaymentInput {
  orderId: string;
  paymentType: "advance" | "balance" | "full";
  amount: number;
  razorpayOrderId?: string | null;
  razorpayPaymentId?: string | null;
  razorpaySignature?: string | null;
  status: "captured" | "failed" | "pending";
  errorCode?: string | null;
  errorDescription?: string | null;
}

export async function recordPayment(input: RecordPaymentInput): Promise<{ payment: Payment; order: Order }> {
  const payments = readLocalPayments();
  const orders = readLocalOrders();

  const orderIndex = orders.findIndex((o) => o.id === input.orderId || o.order_number === input.orderId);
  if (orderIndex === -1) {
    throw new Error(`Order not found: ${input.orderId}`);
  }

  const order = orders[orderIndex];

  // Idempotency: If this Razorpay Payment ID is already captured, return existing
  if (input.razorpayPaymentId && input.status === "captured") {
    const existingPayment = payments.find(
      (p) => p.razorpay_payment_id === input.razorpayPaymentId && p.status === "captured"
    );
    if (existingPayment) {
      return { payment: existingPayment, order };
    }
  }

  const paymentNumber = generateNextPaymentNumber(payments);
  const now = new Date().toISOString();

  const newPayment: Payment = {
    id: `pay-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    payment_number: paymentNumber,
    order_id: order.id,
    payment_type: input.paymentType,
    amount: input.amount,
    currency: "INR",
    status: input.status,
    razorpay_order_id: input.razorpayOrderId || null,
    razorpay_payment_id: input.razorpayPaymentId || null,
    razorpay_signature: input.razorpaySignature || null,
    error_code: input.errorCode || null,
    error_description: input.errorDescription || null,
    created_at: now,
    updated_at: now,
  };

  payments.unshift(newPayment);
  writeLocalPayments(payments);

  // If captured successfully, update order financial state
  if (input.status === "captured") {
    order.amount_paid = Math.round((order.amount_paid + input.amount) * 100) / 100;
    order.balance_due = Math.max(0, Math.round((order.total_amount - order.amount_paid) * 100) / 100);

    if (order.balance_due <= 0) {
      order.payment_status = "fully_paid";
    } else if (order.amount_paid >= order.advance_amount_required) {
      order.payment_status = "partially_paid";
    }

    // Status progression:
    // If order was awaiting advance or payment pending, move to confirmed and queued for production!
    const oldStatus = order.status;
    if (order.status === "awaiting_advance" || order.status === "payment_pending") {
      order.status = "confirmed";

      order.status_history = order.status_history || [];
      order.status_history.push({
        id: `osh-${Date.now()}-1`,
        order_id: order.id,
        old_status: oldStatus,
        new_status: "confirmed",
        notes: `Payment verified (₹${input.amount}). Order confirmed and locked.`,
        changed_by: "razorpay_webhook",
        created_at: now,
      });

      // Advance directly to production queue
      order.status = "queued_for_production";
      order.status_history.push({
        id: `osh-${Date.now()}-2`,
        order_id: order.id,
        old_status: "confirmed",
        new_status: "queued_for_production",
        notes: "Queued for 3D slicing and printer allocation",
        changed_by: "system_scheduler",
        created_at: new Date(Date.now() + 100).toISOString(),
      });

      // If coupon was applied, record redemption atomically before returning
      if (order.coupon_code) {
        try {
          const cpn = await getCouponByCode(order.coupon_code);
          if (cpn) {
            await recordCouponRedemption({
              couponId: cpn.id,
              couponCode: cpn.code,
              orderId: order.order_number,
              customerEmail: order.customer_email,
              discountApplied: order.discount_amount || 0,
              customerId: order.user_id,
            });
          }
        } catch (e) {
          console.warn("Failed recording coupon redemption:", e);
        }
      }
    }

    order.updated_at = now;
    orders[orderIndex] = order;
    writeLocalOrders(orders);

    // Send customer notification
    if (input.paymentType === "advance") {
      await sendNotification({
        event: "advance_payment_received",
        recipientEmail: order.customer_email,
        recipientName: order.customer_name,
        orderNumber: order.order_number,
        amount: input.amount,
      });
    } else {
      await sendNotification({
        event: "order_confirmation",
        recipientEmail: order.customer_email,
        recipientName: order.customer_name,
        orderNumber: order.order_number,
        amount: input.amount,
      });
    }
  } else if (input.status === "failed") {
    // If payment failed, record failed attempt in order audit history while preserving unpaid order & stock
    order.status_history = order.status_history || [];
    order.status_history.push({
      id: `osh-${Date.now()}-failed`,
      order_id: order.id,
      old_status: order.status,
      new_status: order.status,
      notes: `Payment attempt failed (${input.errorCode || "PAYMENT_FAILED"}: ${input.errorDescription || "Gateway declined"}). Order remains unpaid.`,
      changed_by: "payment_gateway",
      created_at: now,
    });
    order.updated_at = now;
    orders[orderIndex] = order;
    writeLocalOrders(orders);
  }

  return { payment: newPayment, order };
}

// -----------------------------------------------------------------------------
// 5. UPDATE ORDER STATUS (WITH LIFECYCLE ENFORCEMENT)
// -----------------------------------------------------------------------------
export async function updateOrderStatus(
  orderId: string,
  newStatus: OrderStatus,
  notes?: string,
  changedBy?: string
): Promise<Order> {
  const orders = readLocalOrders();
  const index = orders.findIndex((o) => o.id === orderId || o.order_number === orderId);

  if (index === -1) {
    throw new Error(`Order not found: ${orderId}`);
  }

  const order = orders[index];
  const oldStatus = order.status;

  if (!isValidTransition(oldStatus, newStatus)) {
    throw new Error(
      `Invalid order status transition from '${oldStatus}' to '${newStatus}'. Allowed: ${(VALID_ORDER_TRANSITIONS[oldStatus] || []).join(", ")}`
    );
  }

  const now = new Date().toISOString();
  order.status = newStatus;
  order.updated_at = now;

  order.status_history = order.status_history || [];
  order.status_history.push({
    id: `osh-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    order_id: order.id,
    old_status: oldStatus,
    new_status: newStatus,
    notes: notes || `Status changed from ${oldStatus} to ${newStatus}`,
    changed_by: changedBy || "admin",
    created_at: now,
  });

  orders[index] = order;
  writeLocalOrders(orders);

  // Trigger contextual customer notifications
  if (newStatus === "printing") {
    await sendNotification({
      event: "production_started",
      recipientEmail: order.customer_email,
      recipientName: order.customer_name,
      orderNumber: order.order_number,
    });
  } else if (newStatus === "ready_for_dispatch") {
    await sendNotification({
      event: "order_ready_for_dispatch",
      recipientEmail: order.customer_email,
      recipientName: order.customer_name,
      orderNumber: order.order_number,
    });
  } else if (newStatus === "shipped") {
    await sendNotification({
      event: "shipped",
      recipientEmail: order.customer_email,
      recipientName: order.customer_name,
      orderNumber: order.order_number,
      trackingNumber: order.shipment?.tracking_number || undefined,
      courierName: order.shipment?.courier_name || undefined,
    });
  } else if (newStatus === "ready_for_pickup") {
    await sendNotification({
      event: "ready_for_pickup",
      recipientEmail: order.customer_email,
      recipientName: order.customer_name,
      orderNumber: order.order_number,
      pickupLocation: order.shipment?.pickup_location || undefined,
    });
  } else if (newStatus === "delivered") {
    await sendNotification({
      event: "delivered",
      recipientEmail: order.customer_email,
      recipientName: order.customer_name,
      orderNumber: order.order_number,
    });
  }

  return order;
}

export async function updateOrderShipment(
  orderId: string,
  shipmentUpdates: Partial<Shipment>,
  newOrderStatus?: OrderStatus
): Promise<Order> {
  const orders = readLocalOrders();
  const index = orders.findIndex((o) => o.id === orderId || o.order_number === orderId);
  if (index === -1) {
    throw new Error(`Order not found: ${orderId}`);
  }

  const order = orders[index];
  const now = new Date().toISOString();

  order.shipment = {
    ...(order.shipment || {
      id: `ship-${Date.now()}`,
      order_id: order.id,
      delivery_type: order.delivery_type,
      recipient_name: order.customer_name,
      recipient_phone: order.customer_phone,
      created_at: now,
      updated_at: now,
    }),
    ...shipmentUpdates,
    updated_at: now,
  };

  if (newOrderStatus) {
    order.status = newOrderStatus;
    order.status_history = order.status_history || [];
    order.status_history.push({
      id: `osh-${Date.now()}`,
      order_id: order.id,
      old_status: order.status,
      new_status: newOrderStatus,
      notes: `Fulfillment status updated to ${newOrderStatus}`,
      changed_by: "delivery_hub",
      created_at: now,
    });
  }

  order.updated_at = now;
  orders[index] = order;
  writeLocalOrders(orders);
  return order;
}

// -----------------------------------------------------------------------------
// 6. CANCEL ORDER & RESTOCK INVENTORY
// -----------------------------------------------------------------------------
export async function cancelOrder(orderId: string, reason: string, changedBy?: string): Promise<Order> {
  const order = await updateOrderStatus(orderId, "cancelled", reason, changedBy);

  // If this was a catalog order, restore reserved product inventory!
  if (order.order_type === "catalog" && order.items) {
    for (const item of order.items) {
      if (item.product_id) {
        await restoreProductStock(item.product_id, item.quantity);
      }
    }
  }

  await sendNotification({
    event: "order_cancelled",
    recipientEmail: order.customer_email,
    recipientName: order.customer_name,
    orderNumber: order.order_number,
    message: reason,
  });

  return order;
}

// -----------------------------------------------------------------------------
// 7. PROCESS REFUND (VIA RAZORPAY & SECURE AUDIT)
// -----------------------------------------------------------------------------
const refundLocks = new Map<string, Promise<unknown>>();
async function withRefundLock<T>(orderId: string, fn: () => Promise<T>): Promise<T> {
  const prev = refundLocks.get(orderId) ?? Promise.resolve();
  const next = prev.then(fn, fn);
  refundLocks.set(
    orderId,
    next.finally(() => {
      if (refundLocks.get(orderId) === next) refundLocks.delete(orderId);
    })
  );
  return next;
}

export async function processOrderRefund(params: {
  orderId: string;
  paymentId?: string;
  refundAmount?: number;
  reason?: string;
  actor: string;
}): Promise<{ order: Order; refund: any }> {
  const { orderId, paymentId, refundAmount, reason, actor } = params;

  if (!actor || typeof actor !== "string" || !actor.trim()) {
    throw new Error("A valid authenticated administrator actor is required to process refunds.");
  }

  // Resolve order FIRST so both order.id and order.order_number lock on the same canonical order.id
  const initialOrder = (await getOrderById(orderId)) || (await getOrderByNumber(orderId));
  if (!initialOrder) {
    throw new Error(`Order not found: ${orderId}`);
  }

  return withRefundLock(initialOrder.id, async () => {
    const orders = readLocalOrders();
    const order = orders.find((o) => o.id === initialOrder.id);

    if (!order) {
      throw new Error(`Order not found: ${orderId}`);
    }

    if (order.amount_paid <= 0) {
      throw new Error("Cannot refund an order with ₹0 paid amount.");
    }

    const payments = readLocalPayments();
    const paymentToRefund = paymentId
      ? payments.find((p) => p.id === paymentId || p.razorpay_payment_id === paymentId)
      : payments.find((p) => p.order_id === order.id && p.status === "captured");

    const amountToRefund = refundAmount && refundAmount > 0 ? refundAmount : order.amount_paid;
    const paid = Number(order.amount_paid ?? 0);
    if (!Number.isFinite(amountToRefund) || amountToRefund <= 0) {
      throw new Error("Invalid refund amount");
    }
    if (amountToRefund > paid) {
      throw new Error("Refund exceeds amount paid");
    }
    const alreadyRefunded = payments
      .filter((p) => p.order_id === order.id && p.status === "refunded")
      .reduce((sum, p) => sum + Number(p.amount ?? 0), 0);
    if (alreadyRefunded + amountToRefund > paid) {
      throw new Error("Refund exceeds amount paid");
    }

    // TODO(security): multi-instance production requires either (a) a separate refund-worker queue that serializes per order_id, or (b) a Postgres function that executes the full refund including the Razorpay HTTP call via pg_net/http extension.
    if (isSupabaseLive()) {
      const supabase = createAdminClient();
      const { data: atomicData, error: atomicErr } = await supabase.rpc("process_refund_atomic", {
        p_order_id: order.id,
        p_amount: amountToRefund,
        p_reason: reason || "Admin customer refund",
      });
      if (atomicErr) {
        console.error("[refund] process_refund_atomic failed", atomicErr);
        throw new Error("REFUND_LOCK_FAILED");
      }
      // Fail CLOSED: empty result, null success, or any non-true value must abort.
      const lockRow = Array.isArray(atomicData) ? atomicData[0] : null;
      if (!lockRow || lockRow.success !== true) {
        console.error("[refund] process_refund_atomic returned no lock row", atomicData);
        throw new Error((lockRow && lockRow.message) || "REFUND_LOCK_FAILED");
      }
    }

    const amountInPaise = Math.round(amountToRefund * 100);
    const nowIso = new Date().toISOString();
    const pendingPayment: Payment = {
      id: `pay-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      payment_number: `FR-PAY-REF-${Date.now().toString().slice(-5)}`,
      order_id: order.id,
      payment_type: paymentToRefund?.payment_type || "full",
      amount: amountToRefund,
      currency: "INR",
      status: "refund_pending",
      razorpay_order_id: paymentToRefund?.razorpay_order_id || null,
      refund_reason: reason || "Customer requested refund",
      created_at: nowIso,
      updated_at: nowIso,
    };
    payments.unshift(pendingPayment);
    writeLocalPayments(payments);

    // Call Razorpay Refund; on failure, mark pending row as failed
    let refundResult: any;
    try {
      refundResult = await createRazorpayRefund({
        paymentId: paymentToRefund?.razorpay_payment_id || `pay_mock_${Date.now()}`,
        amountInPaise,
        notes: {
          order_id: order.id,
          reason: reason || "Admin customer refund",
        },
      });
    } catch (rzpErr) {
      pendingPayment.status = "failed";
      pendingPayment.updated_at = new Date().toISOString();
      writeLocalPayments(payments);
      if (isSupabaseLive()) {
        const supabase = createAdminClient();
        await supabase
          .from("payments")
          .update({ status: "failed", updated_at: pendingPayment.updated_at })
          .eq("order_id", order.id)
          .eq("status", "refund_pending");
      }
      throw rzpErr;
    }

    // Update the pending row to status='refunded'
    const doneIso = new Date().toISOString();
    pendingPayment.status = "refunded";
    pendingPayment.razorpay_payment_id = refundResult.id;
    pendingPayment.refund_id = refundResult.id;
    pendingPayment.refunded_at = doneIso;
    pendingPayment.updated_at = doneIso;
    writeLocalPayments(payments);

    if (isSupabaseLive()) {
      const supabase = createAdminClient();
      const { error: updateErr } = await supabase
        .from("payments")
        .update({
          status: "refunded",
          payment_type: pendingPayment.payment_type,
          razorpay_order_id: pendingPayment.razorpay_order_id,
          razorpay_payment_id: refundResult.id,
          updated_at: doneIso,
        })
        // Note: matches by (order_id, status='refund_pending') -- safe because process_refund_atomic holds a per-order lock that serializes pending inserts. If multi-pending is ever allowed, match by payment_id instead.
        .eq("order_id", order.id)
        .eq("status", "refund_pending");
      if (updateErr) {
        console.error("[refund] Failed to update refund_pending payment row in Supabase:", updateErr);
      }
    }

    // Only mark order fully refunded and restore stock on a full refund
    const isFullRefund = alreadyRefunded + amountToRefund >= paid;
    const oldOrderStatus = order.status;
    if (isFullRefund) {
      order.status = "refunded";
      order.payment_status = "refunded";
      order.balance_due = 0;
    }
    order.updated_at = doneIso;

    order.status_history = order.status_history || [];
    order.status_history.push({
      id: `osh-${Date.now()}`,
      order_id: order.id,
      old_status: oldOrderStatus,
      new_status: isFullRefund ? "refunded" : oldOrderStatus,
      notes: `${isFullRefund ? "Full" : "Partial"} refund processed: ₹${amountToRefund}. Reason: ${reason || "Customer refund"}`,
      changed_by: actor,
      created_at: doneIso,
    });

    writeLocalOrders(orders);

    // Restore inventory only on full refund
    if (isFullRefund && order.order_type === "catalog" && order.items) {
      for (const item of order.items) {
        if (item.product_id) {
          await restoreProductStock(item.product_id, item.quantity);
        }
      }
    }

    await sendNotification({
      event: "refund_processed",
      recipientEmail: order.customer_email,
      recipientName: order.customer_name,
      orderNumber: order.order_number,
      amount: amountToRefund,
    });

    return { order, refund: refundResult };
  });
}

// -----------------------------------------------------------------------------
// 8. QUERY ORDERS (WITH SECURE CUSTOMER ISOLATION)
// -----------------------------------------------------------------------------
export interface OrderFilters {
  userId?: string;
  customerToken?: string;
  status?: string;
  paymentStatus?: string;
  orderType?: string;
  search?: string;
}

export async function getOrders(filters?: OrderFilters): Promise<Order[]> {
  let list = readLocalOrders();

  if (filters?.userId) {
    list = list.filter((o) => o.user_id === filters.userId);
  }

  if (filters?.customerToken) {
    list = list.filter((o) => o.customer_token === filters.customerToken);
  }

  if (filters?.status && filters.status !== "all") {
    list = list.filter((o) => o.status === filters.status);
  }

  if (filters?.paymentStatus && filters.paymentStatus !== "all") {
    list = list.filter((o) => o.payment_status === filters.paymentStatus);
  }

  if (filters?.orderType && filters.orderType !== "all") {
    list = list.filter((o) => o.order_type === filters.orderType);
  }

  if (filters?.search) {
    const q = filters.search.toLowerCase().trim();
    list = list.filter(
      (o) =>
        o.order_number.toLowerCase().includes(q) ||
        o.customer_name.toLowerCase().includes(q) ||
        o.customer_email.toLowerCase().includes(q) ||
        o.customer_phone.includes(q)
    );
  }

  return list;
}

export async function getOrderById(id: string): Promise<Order | null> {
  const list = readLocalOrders();
  return list.find((o) => o.id === id || o.order_number === id) || null;
}

export async function getOrderByNumber(orderNumber: string): Promise<Order | null> {
  return getOrderById(orderNumber);
}

export async function getOrderByToken(token: string): Promise<Order | null> {
  if (!token) return null;
  const list = readLocalOrders();
  return list.find((o) => o.customer_token === token) || null;
}

// -----------------------------------------------------------------------------
// 9. QUERY PAYMENTS
// -----------------------------------------------------------------------------
export async function getPayments(filters?: { orderId?: string; status?: string }): Promise<Payment[]> {
  let list = readLocalPayments();

  if (filters?.orderId) {
    list = list.filter((p) => p.order_id === filters.orderId);
  }

  if (filters?.status && filters.status !== "all") {
    list = list.filter((p) => p.status === filters.status);
  }

  return list;
}

// -----------------------------------------------------------------------------
// 10. GENERATE PROFESSIONAL INVOICE DATA
// -----------------------------------------------------------------------------
export interface InvoiceData {
  business: {
    brand: string;
    legalName: string;
    city: string;
    country: string;
    email: string;
    website: string;
  };
  invoiceNumber: string;
  invoiceDate: string;
  orderNumber: string;
  orderType: string;
  customer: {
    name: string;
    email: string;
    phone: string;
  };
  deliveryType: string;
  shippingAddress: any;
  items: OrderItem[];
  subtotal: number;
  taxAmount: number;
  deliveryFee: number;
  totalAmount: number;
  amountPaid: number;
  balanceDue: number;
  paymentStatus: string;
  payments: Payment[];
}

export async function generateInvoice(orderId: string): Promise<InvoiceData | null> {
  const order = await getOrderById(orderId);
  if (!order) return null;

  const payments = await getPayments({ orderId: order.id });

  return {
    business: {
      brand: BRAND_CONFIG.name,
      legalName: BRAND_CONFIG.legalNameDraft,
      city: `${BRAND_CONFIG.studio.city}, ${BRAND_CONFIG.studio.state}`,
      country: BRAND_CONFIG.studio.country,
      email: BRAND_CONFIG.supportEmail,
      website: BRAND_CONFIG.websiteUrl,
    },
    invoiceNumber: order.invoice_number || `FR-INV-${order.order_number.replace("FR-ORD-", "")}`,
    invoiceDate: order.created_at.split("T")[0],
    orderNumber: order.order_number,
    orderType: order.order_type === "custom" ? "Custom 3D Printing Fabrication" : "Ready-Made 3D Print Product",
    customer: {
      name: order.customer_name,
      email: order.customer_email,
      phone: order.customer_phone,
    },
    deliveryType: order.delivery_type === "courier" ? "Insured Courier Delivery" : "Local Pickup at Studio",
    shippingAddress: order.shipment || null,
    items: order.items || [],
    subtotal: order.subtotal,
    taxAmount: order.tax_amount || 0,
    deliveryFee: order.delivery_fee || 0,
    totalAmount: order.total_amount,
    amountPaid: order.amount_paid,
    balanceDue: order.balance_due,
    paymentStatus: order.payment_status,
    payments,
  };
}
