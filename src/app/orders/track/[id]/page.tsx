"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import {
  ShoppingBag,
  Clock,
  CheckCircle2,
  AlertTriangle,
  ArrowLeft,
  FileText,
  CreditCard,
  Truck,
  Building2,
  ShieldCheck,
  Lock,
} from "lucide-react";
import { Order, OrderStatus } from "@/types/database";
import { BRAND_CONFIG } from "@/config/brand";

const STATUS_STAGES: { status: OrderStatus; label: string; description: string }[] = [
  { status: "awaiting_advance", label: "Awaiting Advance", description: "Deposit required to begin printing" },
  { status: "confirmed", label: "Order Confirmed", description: "Payment verified; fabrication scheduled" },
  { status: "queued_for_production", label: "Queued for Production", description: "Slicing complete, printer allocated" },
  { status: "printing", label: "3D Printing", description: "High-precision additive manufacturing in progress" },
  { status: "post_processing", label: "Post-Processing", description: "Support removal, surface smoothing, inspection" },
  { status: "quality_check", label: "Quality Inspection", description: "Tolerance testing and structural check" },
  { status: "ready_for_dispatch", label: "Ready for Dispatch / Pickup", description: "Boxed securely with protective packaging" },
  { status: "shipped", label: "In Transit", description: "Dispatched via insured courier" },
  { status: "delivered", label: "Delivered / Completed", description: "Successfully delivered to customer" },
];

export default function GuestOrderTrackingPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const orderId = params.id as string;
  const token = searchParams.get("token");
  const isSuccess = searchParams.get("status") === "success";

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [trackingTimeline, setTrackingTimeline] = useState<any>(null);

  useEffect(() => {
    fetchOrder();
  }, [orderId, token]);

  const fetchOrder = async () => {
    try {
      setLoading(true);
      const url = token ? `/api/orders/${orderId}?token=${token}` : `/api/orders/${orderId}`;
      const res = await fetch(url);
      const data = await res.json();
      if (res.ok && data.success) {
        setOrder(data.order);
        if (data.order.delivery_type === "courier") {
          try {
            const trackRes = await fetch(`/api/orders/${orderId}/tracking`);
            const trackData = await trackRes.json();
            if (trackData.success) {
              setTrackingTimeline(trackData.timeline);
            }
          } catch {
            // Non-critical
          }
        }
      } else {
        setErrorMsg(data.error || "Order not found or invalid access token");
      }
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to load order details");
    } finally {
      setLoading(false);
    }
  };

  const getStageIndex = (status: OrderStatus) => {
    const idx = STATUS_STAGES.findIndex((s) => s.status === status);
    if (idx !== -1) return idx;
    if (status === "payment_pending") return 0;
    if (status === "ready_for_pickup") return 6;
    if (status === "picked_up") return 8;
    return 1;
  };

  if (loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center bg-[#FAFBFD]">
        <div className="text-xs text-content-secondary">Verifying secure guest access token...</div>
      </div>
    );
  }

  if (errorMsg || !order) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center p-4 bg-[#FAFBFD]">
        <div className="text-center max-w-md space-y-3">
          <AlertTriangle className="w-10 h-10 text-rose-500 mx-auto" />
          <h2 className="text-base font-bold text-content-primary">Order Access Denied</h2>
          <p className="text-xs text-content-secondary">
            {errorMsg || "Invalid guest token or order not found."}
          </p>
          <Link
            href="/products"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-white text-xs font-semibold"
          >
            <span>Return to Catalogue</span>
          </Link>
        </div>
      </div>
    );
  }

  const currentStageIdx = getStageIndex(order.status);

  return (
    <div className="min-h-screen bg-[#FAFBFD] py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Navigation & Status Header */}
        <div className="flex items-center justify-between">
          <Link
            href="/products"
            className="inline-flex items-center gap-2 text-xs font-semibold text-content-secondary hover:text-content-primary transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Storefront</span>
          </Link>
          <a
            href={`/api/orders/${order.id}/invoice?format=html`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border bg-surface text-xs font-semibold text-content-primary hover:bg-slate-50 transition-colors shadow-soft"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Download Invoice</span>
          </a>
        </div>

        {isSuccess && (
          <div className="p-4 rounded-xl bg-[#DDF3E7] text-[#1e5631] border border-[#c0e6d0] text-xs font-semibold flex items-center gap-2 animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>
              Payment received & verified! Order {order.order_number} is locked in and scheduled for production.
            </span>
          </div>
        )}

        {/* Order Details Card */}
        <div className="bg-surface rounded-2xl border border-border p-6 shadow-soft space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border pb-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xl font-extrabold text-content-primary">{order.order_number}</span>
                <span className="text-[10px] uppercase font-bold text-content-secondary px-2.5 py-0.5 rounded-full bg-slate-100">
                  {order.order_type === "custom" ? "Custom 3D Print" : "Catalog Product"}
                </span>
              </div>
              <p className="text-xs text-content-secondary mt-1">
                Recipient: <strong>{order.customer_name}</strong> ({order.customer_email})
              </p>
            </div>

            <div className="text-right">
              <span className="text-xs text-content-secondary block">Paid Amount</span>
              <span className="text-xl font-extrabold text-[#1e5631] font-mono">
                ₹{order.amount_paid.toLocaleString("en-IN")}
              </span>
              <span className="text-[10px] uppercase font-bold text-content-secondary block">
                {order.payment_status.replace("_", " ")}
              </span>
            </div>
          </div>

          {/* Timeline */}
          <div className="pt-2">
            <h3 className="text-xs font-bold text-content-secondary uppercase tracking-wider mb-4">
              Real-Time Production Stages
            </h3>
            <div className="relative border-l-2 border-slate-200 ml-4 space-y-6 pb-2">
              {STATUS_STAGES.map((stage, idx) => {
                const isPassed = idx < currentStageIdx;
                const isCurrent = idx === currentStageIdx;
                return (
                  <div key={stage.status} className="relative pl-6">
                    <div
                      className={`absolute -left-[9px] top-0.5 w-4 h-4 rounded-full border-2 transition-all ${isPassed
                        ? "bg-[#1e5631] border-[#1e5631]"
                        : isCurrent
                          ? "bg-primary border-primary animate-pulse"
                          : "bg-white border-slate-300"
                        }`}
                    />
                    <div>
                      <span
                        className={`text-xs font-bold ${isPassed ? "text-[#1e5631]" : isCurrent ? "text-primary text-sm" : "text-content-secondary"
                          }`}
                      >
                        {stage.label}
                      </span>
                      <p className="text-[11px] text-content-secondary mt-0.5">{stage.description}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Ordered Items summary */}
        <div className="bg-surface rounded-2xl border border-border p-6 shadow-soft space-y-3 text-xs">
          <h3 className="text-sm font-bold text-content-primary border-b border-border pb-3">
            Fulfillment & Parts
          </h3>
          <div className="space-y-2">
            {order.items?.map((item) => (
              <div key={item.id} className="flex justify-between">
                <span>
                  <strong>{item.product_name}</strong> × {item.quantity} ({item.material || "Standard Polymer"})
                </span>
                <span className="font-mono font-bold text-content-primary">
                  ₹{item.total_price.toLocaleString("en-IN")}
                </span>
              </div>
            ))}
          </div>
          <div className="border-t border-border pt-3 flex justify-between font-bold text-sm">
            <span>Total:</span>
            <span>₹{order.total_amount.toLocaleString("en-IN")}</span>
          </div>

          {order.shipment && (
            <div className="border-t border-border pt-3 space-y-2">
              <span className="font-bold text-content-primary block">
                {order.delivery_type === "pickup" ? "Studio Pickup Information" : "Courier Dispatch Details"}
              </span>
              {order.delivery_type === "pickup" ? (
                <div className="p-2.5 rounded-xl bg-purple-50 text-purple-900 border border-purple-200 text-xs space-y-1">
                  <div>Location: {order.shipment.pickup_location || `${BRAND_CONFIG.studio.name}, ${BRAND_CONFIG.studio.city}`}</div>
                  {order.shipment.pickup_confirmation_code && (
                    <div className="font-bold font-mono">Pickup PIN: {order.shipment.pickup_confirmation_code}</div>
                  )}
                </div>
              ) : (
                <div className="p-2.5 rounded-xl bg-blue-50/60 text-blue-900 border border-blue-200 text-xs space-y-1">
                  <div>Courier: {order.shipment.shipping_provider || order.shipment.courier_name || "Express Courier"}</div>
                  {order.shipment.tracking_number && (
                    <div className="font-mono font-bold">Tracking AWB: {order.shipment.tracking_number}</div>
                  )}
                  {order.shipment.expected_delivery_date && (
                    <div>Expected Delivery: {new Date(order.shipment.expected_delivery_date).toLocaleDateString("en-IN")}</div>
                  )}
                </div>
              )}
            </div>
          )}

          {trackingTimeline && (
            <div className="border-t border-border pt-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-bold text-content-primary block">
                  Carrier Transit Milestones
                </span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 font-semibold">
                  {trackingTimeline.simulation_badge}
                </span>
              </div>
              <div className="space-y-3 border-l-2 border-slate-200 ml-1 pl-3 pt-1">
                {trackingTimeline.events.map((evt: any, i: number) => (
                  <div key={i} className="text-xs space-y-0.5 relative pl-2">
                    <span className="absolute -left-[17px] top-1 w-2 h-2 rounded-full bg-primary" />
                    <div className="font-semibold text-content-primary">{evt.activity}</div>
                    <div className="text-[11px] text-content-secondary flex flex-col sm:flex-row sm:justify-between">
                      <span>{evt.location}</span>
                      <span className="text-[10px] text-slate-500">{new Date(evt.timestamp).toLocaleString("en-IN", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

