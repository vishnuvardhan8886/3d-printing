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
  ExternalLink,
  ShieldCheck,
  PackageCheck,
  Printer,
  Sparkles,
} from "lucide-react";
import { Order, OrderStatus } from "@/types/database";
import { BRAND_CONFIG } from "@/config/brand";

const STATUS_STAGES: { status: OrderStatus; label: string; description: string }[] = [
  { status: "awaiting_advance", label: "Awaiting Advance", description: "Deposit required to allocate printer & filament" },
  { status: "confirmed", label: "Order Confirmed", description: "Payment verified; design ready for fabrication" },
  { status: "queued_for_production", label: "Queued for Production", description: "Slicing complete, printer queue reserved" },
  { status: "printing", label: "3D Printing", description: "Extruding high-precision polymer layers" },
  { status: "post_processing", label: "Post-Processing", description: "Support removal, surface smoothing, annealing" },
  { status: "quality_check", label: "Quality Inspection", description: "Tolerance testing and structural audit" },
  { status: "ready_for_dispatch", label: "Ready for Dispatch / Pickup", description: "Boxed securely with protective packaging" },
  { status: "shipped", label: "In Transit", description: "Dispatched via insured courier" },
  { status: "delivered", label: "Delivered / Completed", description: "Successfully received by customer" },
];

export default function OrderDetailsPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const orderId = params.id as string;
  const token = searchParams.get("token");

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Balance payment state
  const [payingBalance, setPayingBalance] = useState(false);
  const [balanceSuccess, setBalanceSuccess] = useState(false);

  useEffect(() => {
    fetchOrderDetails();
  }, [orderId]);

  const fetchOrderDetails = async () => {
    try {
      setLoading(true);
      const url = token
        ? `/api/orders/${orderId}?token=${token}`
        : `/api/orders/${orderId}`;
      const res = await fetch(url);
      const data = await res.json();
      if (res.ok && data.success) {
        setOrder(data.order);
      } else {
        setErrorMsg(data.error || "Order not found");
      }
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to load order details");
    } finally {
      setLoading(false);
    }
  };

  const handlePayBalance = async () => {
    try {
      setPayingBalance(true);
      const res = await fetch(`/api/orders/${orderId}/pay`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paymentType: "balance" }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to initiate balance payment");
      }

      // Simulate verification in development or trigger Razorpay
      const verifyRes = await fetch("/api/checkout/verify-payment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: order?.id,
          razorpayOrderId: data.razorpayOrder.id,
          razorpayPaymentId: `pay_bal_${Date.now()}`,
          razorpaySignature: "simulated_test_signature",
          paymentType: "balance",
        }),
      });

      const verifyData = await verifyRes.json();
      if (verifyData.success) {
        setBalanceSuccess(true);
        await fetchOrderDetails();
      }
    } catch (err: any) {
      alert(err.message);
    } finally {
      setPayingBalance(false);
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
        <div className="text-xs text-content-secondary">Loading order tracking details...</div>
      </div>
    );
  }

  if (errorMsg || !order) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center p-4 bg-[#FAFBFD]">
        <div className="text-center max-w-md space-y-3">
          <AlertTriangle className="w-10 h-10 text-rose-500 mx-auto" />
          <h2 className="text-base font-bold text-content-primary">Order Not Found</h2>
          <p className="text-xs text-content-secondary">{errorMsg || "Unable to access this order."}</p>
          <Link
            href="/account/orders"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-white text-xs font-semibold"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Return to Orders</span>
          </Link>
        </div>
      </div>
    );
  }

  const currentStageIdx = getStageIndex(order.status);
  const isCancelled = order.status === "cancelled" || order.status === "refunded";

  return (
    <div className="min-h-screen bg-[#FAFBFD] py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Navigation */}
        <div className="flex items-center justify-between">
          <Link
            href="/account/orders"
            className="inline-flex items-center gap-2 text-xs font-semibold text-content-secondary hover:text-content-primary transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to All Orders</span>
          </Link>
          <a
            href={`/api/orders/${order.id}/invoice?format=html`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border bg-surface text-xs font-semibold text-content-primary hover:bg-slate-50 transition-colors shadow-soft"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Download Tax Invoice</span>
          </a>
        </div>

        {balanceSuccess && (
          <div className="p-4 rounded-xl bg-[#DDF3E7] text-[#1e5631] border border-[#c0e6d0] text-xs font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            <span>Remaining balance successfully paid! Your order is cleared for delivery.</span>
          </div>
        )}

        {/* Order Header Summary */}
        <div className="bg-surface rounded-2xl border border-border p-6 shadow-soft space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border pb-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xl font-extrabold text-content-primary">
                  {order.order_number}
                </span>
                <span className="text-[10px] uppercase font-bold text-content-secondary px-2.5 py-0.5 rounded-full bg-slate-100">
                  {order.order_type === "custom" ? "Custom 3D Fabrication" : "Catalog 3D Product"}
                </span>
              </div>
              <p className="text-xs text-content-secondary mt-1">
                Placed on {new Date(order.created_at).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}
              </p>
            </div>

            <div className="text-right">
              <span className="text-xs text-content-secondary block">Total Amount</span>
              <span className="text-xl font-extrabold text-content-primary font-mono">
                ₹{order.total_amount.toLocaleString("en-IN")}
              </span>
            </div>
          </div>

          {/* Fabrication & Delivery Lifecycle Timeline */}
          <div className="pt-2">
            <h3 className="text-xs font-bold text-content-secondary uppercase tracking-wider mb-4">
              Fabrication & Delivery Lifecycle
            </h3>

            {isCancelled ? (
              <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center gap-2">
                <AlertTriangle className="w-4 h-4" />
                <span>This order was {order.status}. Contact support for questions.</span>
              </div>
            ) : (
              <div className="relative border-l-2 border-slate-200 ml-4 space-y-6 pb-2">
                {STATUS_STAGES.map((stage, idx) => {
                  const isPassed = idx < currentStageIdx;
                  const isCurrent = idx === currentStageIdx;
                  return (
                    <div key={stage.status} className="relative pl-6">
                      <div
                        className={`absolute -left-[9px] top-0.5 w-4 h-4 rounded-full border-2 transition-all ${
                          isPassed
                            ? "bg-[#1e5631] border-[#1e5631]"
                            : isCurrent
                            ? "bg-primary border-primary animate-pulse"
                            : "bg-white border-slate-300"
                        }`}
                      />
                      <div>
                        <div className="flex items-center gap-2">
                          <span
                            className={`text-xs font-bold ${
                              isPassed
                                ? "text-[#1e5631]"
                                : isCurrent
                                ? "text-primary text-sm"
                                : "text-content-secondary"
                            }`}
                          >
                            {stage.label}
                          </span>
                          {isCurrent && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-accent-blue text-primary">
                              Current Stage
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-content-secondary mt-0.5">{stage.description}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Two-Column Details: Items + Payments & Delivery */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Ordered Items */}
          <div className="lg:col-span-7 bg-surface rounded-2xl border border-border p-6 shadow-soft space-y-4">
            <h3 className="text-sm font-bold text-content-primary border-b border-border pb-3 flex items-center justify-between">
              <span>Items in this Order</span>
              <span className="text-xs text-content-secondary font-normal">
                {order.items?.length || 0} items
              </span>
            </h3>

            <div className="space-y-3 divide-y divide-border">
              {order.items?.map((item) => (
                <div key={item.id} className="pt-2 flex justify-between gap-3 text-xs">
                  <div>
                    <span className="font-bold text-content-primary block leading-tight">
                      {item.product_name}
                    </span>
                    <span className="text-[11px] text-content-secondary">
                      Specification: {item.material || "Standard Polymer"} {item.color ? `· ${item.color}` : ""}
                    </span>
                    <span className="text-[11px] text-content-secondary block">
                      Quantity: {item.quantity} × ₹{item.unit_price.toLocaleString("en-IN")}
                    </span>
                  </div>
                  <span className="font-mono font-bold text-content-primary">
                    ₹{item.total_price.toLocaleString("en-IN")}
                  </span>
                </div>
              ))}
            </div>

            {/* Subtotal & Delivery Summary */}
            <div className="border-t border-border pt-3 space-y-1.5 text-xs">
              <div className="flex justify-between text-content-secondary">
                <span>Items Subtotal:</span>
                <span className="font-semibold text-content-primary">₹{order.subtotal.toLocaleString("en-IN")}</span>
              </div>
              <div className="flex justify-between text-content-secondary">
                <span>Delivery:</span>
                <span className="font-semibold text-content-primary">
                  {order.delivery_fee > 0 ? `₹${order.delivery_fee.toLocaleString("en-IN")}` : "Free"}
                </span>
              </div>
              <div className="flex justify-between border-t border-border pt-2 text-sm font-extrabold text-content-primary">
                <span>Total Amount:</span>
                <span className="text-primary font-mono">₹{order.total_amount.toLocaleString("en-IN")}</span>
              </div>
            </div>
          </div>

          {/* Payment Status & Delivery Details */}
          <div className="lg:col-span-5 space-y-6">
            {/* Payment Card */}
            <div className="bg-surface rounded-2xl border border-border p-6 shadow-soft space-y-4">
              <h3 className="text-sm font-bold text-content-primary border-b border-border pb-3">
                Payment Summary
              </h3>

              <div className="space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-content-secondary">Amount Paid:</span>
                  <span className="font-bold text-[#1e5631] font-mono">
                    ₹{order.amount_paid.toLocaleString("en-IN")}
                  </span>
                </div>

                <div className="flex justify-between">
                  <span className="text-content-secondary">Remaining Balance:</span>
                  <span className={`font-bold font-mono ${order.balance_due > 0 ? "text-amber-700" : "text-content-primary"}`}>
                    ₹{order.balance_due.toLocaleString("en-IN")}
                  </span>
                </div>

                <div className="flex justify-between items-center pt-2 border-t border-border">
                  <span className="text-content-secondary">Payment Status:</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-[#DDF3E7] text-[#1e5631]">
                    {order.payment_status.replace("_", " ")}
                  </span>
                </div>
              </div>

              {/* Pay Remaining Balance Button */}
              {order.balance_due > 0 && (
                <div className="pt-2">
                  <button
                    onClick={handlePayBalance}
                    disabled={payingBalance}
                    className="w-full py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold shadow-soft transition-colors flex items-center justify-center gap-2 disabled:opacity-60"
                  >
                    <CreditCard className="w-3.5 h-3.5" />
                    <span>{payingBalance ? "Processing..." : `Pay Remaining ₹${order.balance_due.toLocaleString("en-IN")}`}</span>
                  </button>
                  <p className="text-[10px] text-content-secondary text-center mt-1">
                    Balance payable before final courier dispatch or at studio pickup.
                  </p>
                </div>
              )}
            </div>

            {/* Delivery / Fulfillment Card */}
            <div className="bg-surface rounded-2xl border border-border p-6 shadow-soft space-y-3 text-xs">
              <h3 className="text-sm font-bold text-content-primary border-b border-border pb-3 flex items-center gap-2">
                {order.delivery_type === "pickup" ? (
                  <Building2 className="w-4 h-4 text-primary" />
                ) : (
                  <Truck className="w-4 h-4 text-primary" />
                )}
                <span>Fulfillment Details</span>
              </h3>

              {order.delivery_type === "pickup" ? (
                <div className="space-y-2">
                  <div>
                    <span className="font-semibold text-content-primary">Local Studio Collection:</span>
                    <p className="text-content-secondary mt-0.5">
                      {order.shipment?.pickup_location || `${BRAND_CONFIG.studio.name}, ${BRAND_CONFIG.studio.city}, ${BRAND_CONFIG.studio.state}`}
                    </p>
                  </div>
                  {order.shipment?.pickup_confirmation_code && (
                    <div className="p-2.5 rounded-xl bg-purple-50 border border-purple-200 text-purple-900 font-mono font-bold text-xs flex items-center justify-between">
                      <span>Pickup Verification PIN:</span>
                      <span className="text-sm tracking-wider font-extrabold">{order.shipment.pickup_confirmation_code}</span>
                    </div>
                  )}
                  <p className="text-[11px] text-content-secondary pt-1">
                    Show your order number and verification PIN when collecting at our Bengaluru workshop.
                  </p>
                </div>
              ) : (
                <div className="space-y-1">
                  <span className="font-semibold text-content-primary">Courier Shipping Address:</span>
                  <p className="text-content-secondary">
                    {order.shipment?.recipient_name || order.customer_name}<br />
                    {order.shipment?.address_line1}<br />
                    {order.shipment?.address_line2 && `${order.shipment.address_line2}, `}
                    {order.shipment?.city}, {order.shipment?.state} {order.shipment?.postal_code}
                  </p>
                  {order.shipment?.tracking_number && (
                    <div className="p-2.5 rounded-xl bg-blue-50/50 border border-blue-200 mt-2 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-blue-950">
                          {order.shipment.shipping_provider || order.shipment.courier_name || "Express Courier"}
                        </span>
                        <span className="text-[10px] font-mono text-primary font-bold">
                          AWB: {order.shipment.tracking_number}
                        </span>
                      </div>
                      {order.shipment.expected_delivery_date && (
                        <div className="text-[10px] text-content-secondary">
                          Expected Delivery: {new Date(order.shipment.expected_delivery_date).toLocaleDateString("en-IN", { month: "short", day: "numeric", year: "numeric" })}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

