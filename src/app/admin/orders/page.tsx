"use client";

import React, { useState, useEffect } from "react";
import {
  ShoppingBag,
  Search,
  Filter,
  Eye,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Printer,
  Truck,
  Building2,
  FileText,
  CreditCard,
  XCircle,
  Edit2,
  RotateCcw,
  Sparkles,
  ArrowRight,
  ExternalLink,
  ChevronDown,
} from "lucide-react";
import { Order, OrderStatus } from "@/types/database";

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("all");
  const [selectedType, setSelectedType] = useState("all");
  const [selectedPaymentStatus, setSelectedPaymentStatus] = useState("all");

  // Selected Order for Modal
  const [activeOrder, setActiveOrder] = useState<Order | null>(null);
  const [statusUpdateVal, setStatusUpdateVal] = useState<OrderStatus>("confirmed");
  const [statusNote, setStatusNote] = useState("");
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

  // Cancel & Refund modals
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [isRefundModalOpen, setIsRefundModalOpen] = useState(false);
  const [refundAmountVal, setRefundAmountVal] = useState("");
  const [refundReasonVal, setRefundReasonVal] = useState("");
  const [actionLoading, setActionLoading] = useState(false);

  const [notification, setNotification] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const showNotification = (type: "success" | "error", message: string) => {
    setNotification({ type, message });
    setTimeout(() => setNotification(null), 4000);
  };

  useEffect(() => {
    fetchOrders();
  }, [selectedStatus, selectedType, selectedPaymentStatus]);

  const fetchOrders = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (selectedStatus !== "all") params.set("status", selectedStatus);
      if (selectedType !== "all") params.set("order_type", selectedType);
      if (selectedPaymentStatus !== "all") params.set("payment_status", selectedPaymentStatus);
      if (searchQuery) params.set("search", searchQuery);

      const res = await fetch(`/api/orders?${params.toString()}`);
      const data = await res.json();
      if (res.ok && data.success) {
        setOrders(data.orders || []);
      }
    } catch (err: any) {
      showNotification("error", err.message || "Failed to load orders");
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeOrder) return;

    try {
      setIsUpdatingStatus(true);
      const res = await fetch(`/api/orders/${activeOrder.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: statusUpdateVal,
          notes: statusNote,
          changedBy: "Admin",
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to update status");
      }

      showNotification("success", `Order ${activeOrder.order_number} status updated to ${statusUpdateVal}`);
      setActiveOrder(data.order);
      await fetchOrders();
    } catch (err: any) {
      showNotification("error", err.message);
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const handleCancelOrder = async () => {
    if (!activeOrder || !cancelReason) return;
    try {
      setActionLoading(true);
      const res = await fetch(`/api/orders/${activeOrder.id}/cancel`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reason: cancelReason,
          actor: "Admin",
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to cancel order");
      }

      showNotification("success", `Order ${activeOrder.order_number} cancelled and stock restored.`);
      setIsCancelModalOpen(false);
      setActiveOrder(data.order);
      await fetchOrders();
    } catch (err: any) {
      showNotification("error", err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleProcessRefund = async () => {
    if (!activeOrder) return;
    try {
      setActionLoading(true);
      const res = await fetch(`/api/orders/${activeOrder.id}/refund`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          refundAmount: parseFloat(refundAmountVal) || activeOrder.amount_paid,
          reason: refundReasonVal || "Admin customer refund",
          actor: "Admin",
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to process refund");
      }

      showNotification("success", `Refund processed for ${activeOrder.order_number}`);
      setIsRefundModalOpen(false);
      setActiveOrder(data.order);
      await fetchOrders();
    } catch (err: any) {
      showNotification("error", err.message);
    } finally {
      setActionLoading(false);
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
    <div className="space-y-6">
      {/* Toast */}
      {notification && (
        <div
          className={`fixed top-4 right-4 z-50 px-4 py-3 rounded-xl shadow-lg border flex items-center gap-2.5 text-xs font-semibold animate-in fade-in ${
            notification.type === "success"
              ? "bg-[#DDF3E7] text-[#1e5631] border-[#c0e6d0]"
              : "bg-red-50 text-red-800 border-red-200"
          }`}
        >
          {notification.type === "success" ? <CheckCircle2 className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
          <span>{notification.message}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#DDF3E7] text-[#1e5631] uppercase tracking-wider">
              Order Pipeline
            </span>
            <span className="text-xs text-content-secondary">
              Total {orders.length} orders
            </span>
          </div>
          <h1 className="text-2xl font-extrabold text-content-primary tracking-tight mt-1">
            Order Management & Fabrication Stages
          </h1>
          <p className="text-xs text-content-secondary mt-1 max-w-2xl">
            Live lifecycle control for catalog products and custom 3D fabrications. Manage status transitions, Razorpay advance payments, balances, courier tracking, and tax invoices.
          </p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-surface rounded-2xl border border-border p-4 shadow-soft flex flex-col md:flex-row items-center justify-between gap-3">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-content-secondary" />
          <input
            type="text"
            placeholder="Search order #, customer, email..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && fetchOrders()}
            className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-border bg-[#FAFBFD] text-xs text-content-primary focus:outline-none focus:border-primary"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto text-xs">
          {/* Status Filter */}
          <div className="flex items-center gap-1.5 text-content-secondary">
            <Filter className="w-3.5 h-3.5" />
            <span>Status:</span>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="px-2.5 py-1.5 rounded-xl border border-border bg-[#FAFBFD] font-medium"
            >
              <option value="all">All Statuses</option>
              <option value="awaiting_advance">Awaiting Advance</option>
              <option value="payment_pending">Payment Pending</option>
              <option value="confirmed">Confirmed</option>
              <option value="queued_for_production">Queued</option>
              <option value="printing">3D Printing</option>
              <option value="post_processing">Post-Processing</option>
              <option value="quality_check">Quality Check</option>
              <option value="ready_for_dispatch">Ready for Dispatch</option>
              <option value="shipped">Shipped</option>
              <option value="delivered">Delivered</option>
              <option value="cancelled">Cancelled</option>
              <option value="refunded">Refunded</option>
            </select>
          </div>

          {/* Type Filter */}
          <div className="flex items-center gap-1.5 text-content-secondary ml-2">
            <span>Type:</span>
            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              className="px-2.5 py-1.5 rounded-xl border border-border bg-[#FAFBFD] font-medium"
            >
              <option value="all">All Types</option>
              <option value="catalog">Catalog</option>
              <option value="custom">Custom Print</option>
            </select>
          </div>

          {/* Payment Status */}
          <div className="flex items-center gap-1.5 text-content-secondary ml-2">
            <span>Payment:</span>
            <select
              value={selectedPaymentStatus}
              onChange={(e) => setSelectedPaymentStatus(e.target.value)}
              className="px-2.5 py-1.5 rounded-xl border border-border bg-[#FAFBFD] font-medium"
            >
              <option value="all">All Payments</option>
              <option value="unpaid">Unpaid</option>
              <option value="partially_paid">Partially Paid</option>
              <option value="fully_paid">Fully Paid</option>
              <option value="refunded">Refunded</option>
            </select>
          </div>
        </div>
      </div>

      {/* Orders Table */}
      <div className="bg-surface rounded-2xl border border-border shadow-soft overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-border bg-[#FAFBFD] text-content-secondary font-semibold">
                <th className="py-3 px-4">Order # & Type</th>
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Items / Specs</th>
                <th className="py-3 px-4 text-center">Fulfillment</th>
                <th className="py-3 px-4 text-right">Total Amount</th>
                <th className="py-3 px-4 text-right">Paid / Balance</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-content-secondary">
                    Loading orders...
                  </td>
                </tr>
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-content-secondary">
                    No orders match your filter criteria.
                  </td>
                </tr>
              ) : (
                orders.map((order) => (
                  <tr key={order.id} className="hover:bg-slate-50 transition-colors">
                    {/* Order # */}
                    <td className="py-3 px-4">
                      <span className="font-bold text-content-primary block font-mono">
                        {order.order_number}
                      </span>
                      <span className="text-[10px] uppercase font-bold text-content-secondary px-2 py-0.5 rounded bg-slate-100 inline-block mt-0.5">
                        {order.order_type === "custom" ? "Custom Print" : "Catalog"}
                      </span>
                    </td>

                    {/* Customer */}
                    <td className="py-3 px-4">
                      <span className="font-bold text-content-primary block">
                        {order.customer_name}
                      </span>
                      <span className="text-[11px] text-content-secondary block">
                        {order.customer_email}
                      </span>
                      <span className="text-[10px] text-content-secondary block font-mono">
                        {order.customer_phone}
                      </span>
                    </td>

                    {/* Items */}
                    <td className="py-3 px-4 max-w-xs">
                      <span className="font-medium text-content-primary line-clamp-1">
                        {order.items?.map((i) => `${i.product_name} (${i.quantity})`).join(", ") || "Custom Item"}
                      </span>
                      <span className="text-[10px] text-content-secondary">
                        {order.items?.length || 1} line item(s)
                      </span>
                    </td>

                    {/* Fulfillment */}
                    <td className="py-3 px-4 text-center">
                      <span className="inline-flex items-center gap-1 font-semibold text-content-secondary capitalize">
                        {order.delivery_type === "pickup" ? (
                          <Building2 className="w-3.5 h-3.5 text-primary" />
                        ) : (
                          <Truck className="w-3.5 h-3.5 text-primary" />
                        )}
                        <span>{order.delivery_type}</span>
                      </span>
                    </td>

                    {/* Total Amount */}
                    <td className="py-3 px-4 text-right">
                      <span className="font-bold text-content-primary font-mono text-[13px]">
                        ₹{order.total_amount.toLocaleString("en-IN")}
                      </span>
                    </td>

                    {/* Paid & Balance */}
                    <td className="py-3 px-4 text-right">
                      <span className="font-semibold text-[#1e5631] font-mono block">
                        ₹{order.amount_paid.toLocaleString("en-IN")}
                      </span>
                      {order.balance_due > 0 ? (
                        <span className="text-[10px] text-amber-700 font-bold font-mono">
                          Due: ₹{order.balance_due.toLocaleString("en-IN")}
                        </span>
                      ) : (
                        <span className="text-[10px] text-[#1e5631] font-semibold">Cleared</span>
                      )}
                    </td>

                    {/* Status Badge */}
                    <td className="py-3 px-4 text-center">
                      <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${getStatusBadge(order.status)}`}>
                        {order.status.replace(/_/g, " ")}
                      </span>
                    </td>

                    {/* Actions */}
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => {
                            setActiveOrder(order);
                            setStatusUpdateVal(order.status);
                            setStatusNote("");
                          }}
                          className="px-3 py-1.5 rounded-lg border border-border bg-surface hover:bg-slate-50 text-content-primary font-semibold flex items-center gap-1"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Manage</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ORDER DETAILS & LIFECYCLE MANAGEMENT DRAWER/MODAL */}
      {activeOrder && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-surface rounded-2xl border border-border shadow-2xl max-w-2xl w-full p-6 space-y-5 max-h-[90vh] overflow-y-auto">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-extrabold text-content-primary">
                    Order {activeOrder.order_number}
                  </h3>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${getStatusBadge(activeOrder.status)}`}>
                    {activeOrder.status.replace(/_/g, " ")}
                  </span>
                </div>
                <p className="text-xs text-content-secondary mt-0.5">
                  Placed on {new Date(activeOrder.created_at).toLocaleString()}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <a
                  href={`/api/orders/${activeOrder.id}/invoice?format=html`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded-xl border border-border text-xs font-semibold hover:bg-slate-50 flex items-center gap-1"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Invoice</span>
                </a>
                <button
                  onClick={() => setActiveOrder(null)}
                  className="p-1.5 rounded-lg hover:bg-slate-100 text-content-secondary"
                >
                  ✕
                </button>
              </div>
            </div>

            {/* Customer & Fulfillment Info */}
            <div className="grid grid-cols-2 gap-4 text-xs p-3.5 rounded-xl bg-[#FAFBFD] border border-border">
              <div>
                <span className="text-[11px] font-bold uppercase text-content-secondary block mb-1">
                  Customer
                </span>
                <span className="font-bold text-content-primary block">{activeOrder.customer_name}</span>
                <span className="text-content-secondary block">{activeOrder.customer_email}</span>
                <span className="text-content-secondary block font-mono">{activeOrder.customer_phone}</span>
              </div>

              <div>
                <span className="text-[11px] font-bold uppercase text-content-secondary block mb-1">
                  Fulfillment ({activeOrder.delivery_type})
                </span>
                {activeOrder.delivery_type === "pickup" ? (
                  <span className="text-content-secondary">
                    Local Studio Pickup ({activeOrder.shipment?.pickup_location || "Studio"})
                  </span>
                ) : (
                  <span className="text-content-secondary">
                    {activeOrder.shipment?.address_line1}, {activeOrder.shipment?.city} {activeOrder.shipment?.postal_code}
                  </span>
                )}
              </div>
            </div>

            {/* Financial Summary */}
            <div className="p-3.5 rounded-xl bg-accent-blue/15 border border-accent-blue/30 text-xs space-y-1">
              <div className="flex justify-between">
                <span className="text-content-secondary">Subtotal:</span>
                <span className="font-mono font-bold">₹{activeOrder.subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-content-secondary">Delivery Charge:</span>
                <span className="font-mono font-bold">₹{activeOrder.delivery_fee.toFixed(2)}</span>
              </div>
              <div className="flex justify-between border-t border-accent-blue/30 pt-1 text-sm font-extrabold text-content-primary">
                <span>Total Amount:</span>
                <span className="font-mono text-primary">₹{activeOrder.total_amount.toFixed(2)}</span>
              </div>
              <div className="flex justify-between pt-1">
                <span className="text-content-secondary">Amount Paid:</span>
                <span className="font-mono font-bold text-[#1e5631]">₹{activeOrder.amount_paid.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-content-secondary">Remaining Balance:</span>
                <span className="font-mono font-bold text-amber-700">₹{activeOrder.balance_due.toFixed(2)}</span>
              </div>
            </div>

            {/* Status Transition Control */}
            <form onSubmit={handleUpdateStatus} className="space-y-3 pt-2 border-t border-border text-xs">
              <h4 className="font-bold text-content-primary">Advance Fabrication Lifecycle Stage</h4>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-content-secondary mb-1">Next Status:</label>
                  <select
                    value={statusUpdateVal}
                    onChange={(e) => setStatusUpdateVal(e.target.value as OrderStatus)}
                    className="w-full px-3 py-2 rounded-xl border border-border bg-[#FAFBFD] font-bold text-content-primary"
                  >
                    <option value="confirmed">Confirmed</option>
                    <option value="queued_for_production">Queued for Production</option>
                    <option value="printing">3D Printing</option>
                    <option value="post_processing">Post-Processing</option>
                    <option value="quality_check">Quality Check</option>
                    <option value="ready_for_dispatch">Ready for Dispatch</option>
                    <option value="shipped">Shipped</option>
                    <option value="ready_for_pickup">Ready for Pickup</option>
                    <option value="delivered">Delivered / Completed</option>
                    <option value="cancelled">Cancelled</option>
                    <option value="refunded">Refunded</option>
                  </select>
                </div>

                <div>
                  <label className="block text-content-secondary mb-1">Status Note (Optional):</label>
                  <input
                    type="text"
                    placeholder="e.g. Sliced with 0.16mm layer height"
                    value={statusNote}
                    onChange={(e) => setStatusNote(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-border bg-[#FAFBFD]"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between pt-1">
                <button
                  type="submit"
                  disabled={isUpdatingStatus}
                  className="px-4 py-2 rounded-xl bg-primary text-white font-bold hover:bg-primary-hover shadow-soft transition-all disabled:opacity-60"
                >
                  {isUpdatingStatus ? "Updating..." : "Update Status"}
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setCancelReason("");
                      setIsCancelModalOpen(true);
                    }}
                    className="px-3 py-1.5 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 font-semibold"
                  >
                    Cancel Order
                  </button>
                  {activeOrder.amount_paid > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setRefundAmountVal(activeOrder.amount_paid.toString());
                        setRefundReasonVal("");
                        setIsRefundModalOpen(true);
                      }}
                      className="px-3 py-1.5 rounded-xl border border-amber-300 text-amber-700 hover:bg-amber-50 font-semibold"
                    >
                      Process Refund
                    </button>
                  )}
                </div>
              </div>
            </form>

            {/* Audit Status History */}
            {activeOrder.status_history && activeOrder.status_history.length > 0 && (
              <div className="pt-2 border-t border-border">
                <span className="text-[11px] font-bold text-content-secondary uppercase block mb-2">
                  Status Transition Log
                </span>
                <div className="max-h-36 overflow-y-auto space-y-1.5 text-[11px]">
                  {activeOrder.status_history.map((h, i) => (
                    <div key={i} className="flex justify-between items-center p-2 rounded-lg bg-slate-50 border border-slate-200">
                      <div>
                        <span className="font-bold text-content-primary capitalize">{h.new_status.replace(/_/g, " ")}</span>
                        {h.notes && <span className="text-content-secondary ml-2 italic">"{h.notes}"</span>}
                      </div>
                      <span className="text-content-secondary text-[10px] font-mono">
                        {new Date(h.created_at).toLocaleString([], { hour: "2-digit", minute: "2-digit", month: "short", day: "numeric" })}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* CANCEL MODAL */}
      {isCancelModalOpen && activeOrder && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-surface rounded-2xl border border-border shadow-2xl max-w-md w-full p-6 space-y-4 text-xs">
            <h3 className="text-base font-bold text-rose-600 flex items-center gap-2">
              <AlertTriangle className="w-5 h-5" />
              <span>Cancel Order {activeOrder.order_number}</span>
            </h3>
            <p className="text-content-secondary">
              Cancelling this order will restore reserved product stock back to catalogue inventory and notify the customer.
            </p>
            <div>
              <label className="block font-semibold text-content-primary mb-1">Cancellation Reason</label>
              <textarea
                rows={2}
                required
                placeholder="e.g. Customer requested cancellation / unfeasible 3D geometry"
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-border bg-[#FAFBFD]"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-border">
              <button
                onClick={() => setIsCancelModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-border text-content-secondary hover:bg-slate-50"
              >
                Back
              </button>
              <button
                onClick={handleCancelOrder}
                disabled={actionLoading || !cancelReason}
                className="px-4 py-2 rounded-xl bg-rose-600 text-white font-bold hover:bg-rose-700 disabled:opacity-60"
              >
                {actionLoading ? "Cancelling..." : "Confirm Cancellation"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* REFUND MODAL */}
      {isRefundModalOpen && activeOrder && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-surface rounded-2xl border border-border shadow-2xl max-w-md w-full p-6 space-y-4 text-xs">
            <h3 className="text-base font-bold text-amber-700 flex items-center gap-2">
              <RotateCcw className="w-5 h-5" />
              <span>Process Refund ({activeOrder.order_number})</span>
            </h3>
            <p className="text-content-secondary">
              Initiates refund via Razorpay for captured customer payment.
            </p>
            <div>
              <label className="block font-semibold text-content-primary mb-1">Refund Amount (₹)</label>
              <input
                type="number"
                step="0.01"
                max={activeOrder.amount_paid}
                value={refundAmountVal}
                onChange={(e) => setRefundAmountVal(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-border bg-[#FAFBFD] font-mono font-bold"
              />
            </div>
            <div>
              <label className="block font-semibold text-content-primary mb-1">Refund Rationale</label>
              <input
                type="text"
                placeholder="e.g. Mutually agreed return or print failure"
                value={refundReasonVal}
                onChange={(e) => setRefundReasonVal(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-border bg-[#FAFBFD]"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-border">
              <button
                onClick={() => setIsRefundModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-border text-content-secondary hover:bg-slate-50"
              >
                Back
              </button>
              <button
                onClick={handleProcessRefund}
                disabled={actionLoading}
                className="px-4 py-2 rounded-xl bg-amber-600 text-white font-bold hover:bg-amber-700 disabled:opacity-60"
              >
                {actionLoading ? "Processing..." : "Process Refund"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
