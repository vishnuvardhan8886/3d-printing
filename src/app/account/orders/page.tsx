"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  ShoppingBag,
  Clock,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  ArrowLeft,
  FileText,
  CreditCard,
  Truck,
  Building2,
  ExternalLink,
} from "lucide-react";
import { Order } from "@/types/database";

export default function CustomerOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchOrders();
  }, []);

  const fetchOrders = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/orders");
      const data = await res.json();
      if (res.ok && data.success) {
        setOrders(data.orders || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "printing":
      case "queued_for_production":
      case "post_processing":
        return "bg-sky-100 text-sky-800";
      case "shipped":
      case "ready_for_dispatch":
      case "ready_for_pickup":
        return "bg-purple-100 text-purple-800";
      case "delivered":
      case "picked_up":
      case "confirmed":
        return "bg-[#DDF3E7] text-[#1e5631]";
      case "awaiting_advance":
      case "payment_pending":
        return "bg-amber-100 text-amber-800";
      case "cancelled":
      case "refunded":
        return "bg-rose-100 text-rose-800";
      default:
        return "bg-slate-100 text-slate-800";
    }
  };

  return (
    <div className="min-h-screen bg-[#FAFBFD] py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Navigation */}
        <div className="flex items-center justify-between">
          <Link
            href="/account"
            className="inline-flex items-center gap-2 text-xs font-semibold text-content-secondary hover:text-content-primary transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Account</span>
          </Link>
          <Link
            href="/products"
            className="text-xs font-semibold text-primary hover:underline"
          >
            + New Order
          </Link>
        </div>

        <div>
          <h1 className="text-2xl font-extrabold text-content-primary tracking-tight">
            Order History & Tracking
          </h1>
          <p className="text-xs text-content-secondary mt-1">
            Real-time status tracking for ready-made products and custom 3D print fabrications.
          </p>
        </div>

        {loading ? (
          <div className="py-16 text-center text-xs text-content-secondary bg-surface rounded-2xl border border-border">
            Loading your orders...
          </div>
        ) : orders.length === 0 ? (
          <div className="py-16 text-center bg-surface rounded-2xl border border-border p-6 space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-accent-blue/20 text-primary flex items-center justify-center mx-auto">
              <ShoppingBag className="w-6 h-6" />
            </div>
            <h3 className="text-sm font-bold text-content-primary">No orders placed yet</h3>
            <p className="text-xs text-content-secondary max-w-sm mx-auto">
              You haven't placed any ready-made or custom 3D print orders. Explore our catalogue to get started.
            </p>
            <Link
              href="/products"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-white text-xs font-semibold hover:bg-primary-hover shadow-soft"
            >
              <span>Explore Products</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => (
              <div
                key={order.id}
                className="bg-surface rounded-2xl border border-border p-5 shadow-soft space-y-4 hover:border-slate-300 transition-all"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border pb-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-extrabold text-sm text-content-primary">
                        {order.order_number}
                      </span>
                      <span className="text-[10px] uppercase font-bold text-content-secondary px-2 py-0.5 rounded bg-slate-100">
                        {order.order_type === "custom" ? "Custom 3D Print" : "Catalog Product"}
                      </span>
                    </div>
                    <span className="text-[11px] text-content-secondary">
                      Placed on {new Date(order.created_at).toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" })}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${getStatusBadge(order.status)}`}>
                      {order.status.replace(/_/g, " ")}
                    </span>
                  </div>
                </div>

                {/* Items preview */}
                <div className="space-y-1.5 text-xs">
                  {order.items?.map((item) => (
                    <div key={item.id} className="flex justify-between text-content-secondary">
                      <span>
                        <strong className="text-content-primary">{item.product_name}</strong> × {item.quantity}
                        {item.material && ` (${item.material})`}
                      </span>
                      <span className="font-mono font-semibold text-content-primary">
                        ₹{item.total_price.toLocaleString("en-IN")}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Financial Summary & Actions */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-border text-xs">
                  <div className="flex items-center gap-4">
                    <div>
                      <span className="text-content-secondary text-[11px] block">Total Amount</span>
                      <span className="font-bold text-content-primary font-mono text-sm">
                        ₹{order.total_amount.toLocaleString("en-IN")}
                      </span>
                    </div>

                    <div>
                      <span className="text-content-secondary text-[11px] block">Paid</span>
                      <span className="font-semibold text-[#1e5631] font-mono text-sm">
                        ₹{order.amount_paid.toLocaleString("en-IN")}
                      </span>
                    </div>

                    {order.balance_due > 0 && (
                      <div>
                        <span className="text-content-secondary text-[11px] block">Balance Due</span>
                        <span className="font-bold text-amber-700 font-mono text-sm">
                          ₹{order.balance_due.toLocaleString("en-IN")}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <a
                      href={`/api/orders/${order.id}/invoice?format=html`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border text-[11px] font-semibold text-content-secondary hover:bg-slate-50 transition-colors"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>Invoice</span>
                    </a>

                    <Link
                      href={`/account/orders/${order.id}`}
                      className="flex items-center gap-1 px-3.5 py-1.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-[11px] font-semibold shadow-soft transition-colors"
                    >
                      <span>Track Order</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

