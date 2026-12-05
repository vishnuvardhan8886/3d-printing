/**
 * VIFORGE 3D — Production Courier & Delivery Integration Layer
 * Supports Shiprocket/Carrier API dispatch, rate calculation, serviceability check,
 * printable shipping labels, manual tracking management, and local pickup verification.
 */

import { Shipment, ShipmentDeliveryStatus } from "@/types/database";
import { getBusinessSettings } from "./settingsStore";

export interface ServiceabilityQuery {
  pickupPincode?: string;
  deliveryPincode: string;
  weightGrams?: number;
  cod?: boolean;
}

export interface ServiceabilityResult {
  serviceable: boolean;
  courierName?: string;
  estimatedDays: number;
  rateInr: number;
  isLocalPickupAvailable: boolean;
  message?: string;
}

export interface ShippingRateEstimate {
  rateInr: number;
  isFreeShipping: boolean;
  appliedRule: string;
}

export interface CreateShipmentParams {
  orderId: string;
  orderNumber: string;
  recipientName: string;
  recipientPhone: string;
  addressLine1: string;
  city: string;
  state: string;
  postalCode: string;
  weightGrams: number;
  preferredCourier?: string;
}

export interface CarrierShipmentResult {
  success: boolean;
  provider: "shiprocket" | "manual_carrier" | "local_pickup";
  awbNumber?: string;
  trackingUrl?: string;
  labelUrl?: string;
  estimatedDelivery?: string;
  message: string;
}

export interface ShippingLabelData {
  orderNumber: string;
  senderName: string;
  senderAddress: string;
  senderPhone: string;
  recipientName: string;
  recipientAddress: string;
  recipientPhone: string;
  city: string;
  state: string;
  postalCode: string;
  weightGrams: number;
  shippingProvider: string;
  trackingNumber: string;
  dispatchDate: string;
  codAmount?: number;
}

function getShiprocketConfig() {
  const token = process.env.SHIPROCKET_API_TOKEN;
  const isConfigured = Boolean(token && !token.includes("placeholder"));
  return { token, isConfigured };
}

/**
 * 1. CHECK PINCODE SERVICEABILITY
 */
export async function checkShippingServiceability(
  query: ServiceabilityQuery
): Promise<ServiceabilityResult> {
  const settings = await getBusinessSettings();
  const cleanPincode = query.deliveryPincode.trim().replace(/\s+/g, "");

  // Basic Indian Pincode validation: 6 digits starting with 1-9
  if (!/^[1-9][0-9]{5}$/.test(cleanPincode)) {
    return {
      serviceable: false,
      estimatedDays: 0,
      rateInr: 0,
      isLocalPickupAvailable: false,
      message: "Invalid Indian Postal Pincode (must be 6 digits).",
    };
  }

  // Bengaluru local pincodes check (560xxx)
  const isBengaluruLocal = cleanPincode.startsWith("560");
  const estimatedDays = isBengaluruLocal ? 1 : 3;

  return {
    serviceable: true,
    courierName: isBengaluruLocal ? "VIFORGE Local Logistics / Dunzo" : "Delhivery / Blue Dart",
    estimatedDays,
    rateInr: settings.flat_shipping_fee,
    isLocalPickupAvailable: isBengaluruLocal,
    message: isBengaluruLocal
      ? "Local Express Delivery & Studio Pickup Available."
      : "Standard Nationwide Express Surface/Air Serviceable.",
  };
}

/**
 * 2. CALCULATE DYNAMIC SHIPPING RATES
 */
export async function calculateShippingFee(subtotal: number, weightGrams = 200): Promise<ShippingRateEstimate> {
  const settings = await getBusinessSettings();

  // Free shipping check
  if (subtotal >= settings.free_shipping_threshold) {
    return {
      rateInr: 0,
      isFreeShipping: true,
      appliedRule: `Free Delivery unlocked for orders over ₹${settings.free_shipping_threshold}`,
    };
  }

  // Weight-tier pricing (Base fee + ₹50 per additional 500g above 1kg)
  let calculated = settings.flat_shipping_fee;
  if (weightGrams > 1000) {
    const extraBlocks = Math.ceil((weightGrams - 1000) / 500);
    calculated += extraBlocks * 50;
  }

  return {
    rateInr: calculated,
    isFreeShipping: false,
    appliedRule: `Standard Flat Rate (₹${calculated})`,
  };
}

/**
 * 3. CREATE CARRIER SHIPMENT
 */
export async function createCarrierShipment(
  params: CreateShipmentParams
): Promise<CarrierShipmentResult> {
  const { isConfigured, token } = getShiprocketConfig();

  if (isConfigured && token) {
    try {
      const response = await fetch("https://apiv2.shiprocket.in/v1/external/orders/create/adhoc", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          order_id: params.orderNumber,
          order_date: new Date().toISOString(),
          pickup_location: "Primary",
          billing_customer_name: params.recipientName,
          billing_last_name: "",
          billing_address: params.addressLine1,
          billing_city: params.city,
          billing_pincode: params.postalCode,
          billing_state: params.state,
          billing_country: "India",
          billing_phone: params.recipientPhone,
          shipping_is_billing: true,
          order_items: [
            {
              name: "3D Printed Product",
              sku: "VIFORGE-ITEM",
              units: 1,
              selling_price: 100,
            },
          ],
          payment_method: "Prepaid",
          sub_total: 100,
          length: 15,
          breadth: 15,
          height: 15,
          weight: params.weightGrams / 1000,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        return {
          success: true,
          provider: "shiprocket",
          awbNumber: data.awb_code || data.shipment_id?.toString(),
          trackingUrl: `https://shiprocket.co/tracking/${data.awb_code || ""}`,
          message: "Shipment generated successfully via Shiprocket API integration.",
        };
      } else {
        const errorData = await response.json().catch(() => ({}));
        return {
          success: false,
          provider: "shiprocket",
          message: `Shiprocket API error (${response.status}): ${errorData.message || response.statusText}`,
        };
      }
    } catch (err: any) {
      return {
        success: false,
        provider: "shiprocket",
        message: `Shiprocket network failure: ${err.message}`,
      };
    }
  }

  // Fallback to studio manual dispatch management
  // Strictly avoid fabricating fake live provider shipments
  return {
    success: true,
    provider: "manual_carrier",
    message: "Carrier API credentials unconfigured. Retaining studio manual dispatch & AWB assignment.",
  };
}

/**
 * 4. GENERATE PRINTABLE SHIPPING LABEL
 */
export function generateShippingLabelHtml(data: ShippingLabelData): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Shipping Label - ${data.orderNumber}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; margin: 0; padding: 20px; background: #fff; color: #1e293b; }
    .label-box { width: 420px; border: 2px solid #000; padding: 16px; margin: 0 auto; box-sizing: border-box; }
    .header { border-bottom: 2px solid #000; padding-bottom: 8px; margin-bottom: 12px; display: flex; justify-content: space-between; align-items: center; }
    .logo { font-size: 18px; font-weight: 800; letter-spacing: -0.5px; }
    .carrier { font-size: 14px; font-weight: 700; text-transform: uppercase; background: #f1f5f9; padding: 4px 8px; border-radius: 4px; }
    .section { margin-bottom: 12px; }
    .title { font-size: 9px; font-weight: 700; text-transform: uppercase; color: #64748b; margin-bottom: 2px; }
    .name { font-size: 13px; font-weight: 700; }
    .address { font-size: 11px; line-height: 1.4; }
    .awb-box { border: 1px dashed #000; padding: 8px; text-align: center; margin: 12px 0; background: #fafafa; }
    .awb-num { font-size: 16px; font-weight: 800; font-family: monospace; letter-spacing: 1px; }
    .footer { border-top: 1px solid #cbd5e1; padding-top: 8px; display: flex; justify-content: space-between; font-size: 10px; color: #64748b; }
  </style>
</head>
<body>
  <div class="label-box">
    <div class="header">
      <div class="logo">VIFORGE 3D</div>
      <div class="carrier">${data.shippingProvider}</div>
    </div>
    <div class="awb-box">
      <div class="title">AWB TRACKING NUMBER</div>
      <div class="awb-num">${data.trackingNumber}</div>
    </div>
    <div class="section">
      <div class="title">SHIP TO:</div>
      <div class="name">${data.recipientName}</div>
      <div class="address">
        ${data.recipientAddress}<br />
        ${data.city}, ${data.state} - <strong>${data.postalCode}</strong><br />
        Phone: ${data.recipientPhone}
      </div>
    </div>
    <div class="section">
      <div class="title">SHIPPED FROM:</div>
      <div class="name">${data.senderName}</div>
      <div class="address">
        ${data.senderAddress}<br />
        Phone: ${data.senderPhone}
      </div>
    </div>
    <div style="border: 2px solid #000; padding: 6px; text-align: center; margin: 10px 0; font-weight: 800; font-size: 11px; letter-spacing: 0.5px; background: #fffbe8;">
      FRAGILE — HANDLE WITH CARE (PRECISION 3D PRINT)
    </div>
    <div class="footer">
      <span>Order: <strong>${data.orderNumber}</strong></span>
      <span>Weight: <strong>${data.weightGrams}g</strong></span>
      <span>Date: ${data.dispatchDate.split("T")[0]}</span>
    </div>
  </div>
</body>
</html>`;
}

/**
 * 5. SIMULATED CARRIER TRACKING TIMELINE (PRE-HARDWARE SIMULATION)
 * Multi-stage carrier milestones clearly labeled as simulated telemetry.
 */
export interface SimulatedTrackingEvent {
  status: string;
  activity: string;
  location: string;
  timestamp: string;
  is_simulated: boolean;
}

export interface SimulatedTrackingTimeline {
  orderNumber: string;
  trackingNumber: string;
  courierName: string;
  currentStatus: string;
  estimatedDeliveryDate: string;
  is_simulated: boolean;
  simulation_badge: string;
  events: SimulatedTrackingEvent[];
}

export function getSimulatedTrackingTimeline(
  orderNumber: string,
  currentStatus: string = "shipped",
  trackingNumber?: string,
  courierName: string = "Blue Dart Express"
): SimulatedTrackingTimeline {
  const awb = trackingNumber || `BD-SIM-${orderNumber.replace(/[^0-9]/g, "").padStart(6, "0")}`;
  const now = Date.now();
  const dayMs = 24 * 60 * 60 * 1000;

  const events: SimulatedTrackingEvent[] = [
    {
      status: "manifest_created",
      activity: "Electronic Shipping Manifest Generated by Studio",
      location: "VIFORGE 3D Studio, Bengaluru (560038)",
      timestamp: new Date(now - 2 * dayMs).toISOString(),
      is_simulated: true,
    },
    {
      status: "picked_up",
      activity: "Package Picked Up by Courier Executive",
      location: "Bengaluru Central Logistics Hub",
      timestamp: new Date(now - 1.5 * dayMs).toISOString(),
      is_simulated: true,
    },
    {
      status: "in_transit",
      activity: "Sorted at Regional Hub & Departed on Freight Line",
      location: "Bengaluru South Sorting Center",
      timestamp: new Date(now - 1 * dayMs).toISOString(),
      is_simulated: true,
    },
  ];

  if (currentStatus === "shipped") {
    events.push({
      status: "out_for_delivery",
      activity: "Arrived at Destination Distribution Facility",
      location: "Local Delivery Hub",
      timestamp: new Date(now - 0.2 * dayMs).toISOString(),
      is_simulated: true,
    });
  } else if (currentStatus === "delivered" || currentStatus === "completed" || currentStatus === "picked_up") {
    events.push(
      {
        status: "out_for_delivery",
        activity: "Out for Delivery with Delivery Associate",
        location: "Destination Local Delivery Hub",
        timestamp: new Date(now - 0.4 * dayMs).toISOString(),
        is_simulated: true,
      },
      {
        status: "delivered",
        activity: "Delivered to Recipient with OTP Verification",
        location: "Customer Destination Address",
        timestamp: new Date(now - 0.1 * dayMs).toISOString(),
        is_simulated: true,
      }
    );
  }

  const estimatedDelivery = new Date(now + 1 * dayMs).toLocaleDateString("en-IN", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  return {
    orderNumber,
    trackingNumber: awb,
    courierName,
    currentStatus,
    estimatedDeliveryDate: estimatedDelivery,
    is_simulated: true,
    simulation_badge: "[SIMULATED CARRIER TELEMETRY - PRE-HARDWARE]",
    events: events.reverse(),
  };
}

