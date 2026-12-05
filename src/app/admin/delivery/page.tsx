"use client";

import React, { useState, useEffect } from "react";
import {
  Truck,
  MapPin,
  Package,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  ExternalLink,
  Edit2,
  X,
  RefreshCw,
  Send,
  ShieldCheck,
  Calendar,
} from "lucide-react";
import { Shipment, ShipmentDeliveryStatus } from "@/types/database";

const STATUS_CONFIG: Record<
  ShipmentDeliveryStatus,
  { label: string; color: string; badge: string }
> = {
  manifested: { label: "Manifested", color: "text-slate-600", badge: "bg-slate-100 text-slate-700 border-slate-300" },
  in_transit: { label: "In Transit", color: "text-blue-600", badge: "bg-blue-50 text-blue-700 border-blue-200" },
  out_for_delivery: { label: "Out for Delivery", color: "text-indigo-600", badge: "bg-indigo-50 text-indigo-700 border-indigo-200 animate-pulse" },
  delivered: { label: "Delivered", color: "text-emerald-600", badge: "bg-emerald-50 text-emerald-800 border-emerald-200" },
  ready_for_pickup: { label: "Ready for Pickup", color: "text-teal-600", badge: "bg-teal-50 text-teal-800 border-teal-200" },
  picked_up: { label: "Picked Up", color: "text-emerald-600", badge: "bg-emerald-50 text-emerald-800 border-emerald-200" },
  failed_attempt: { label: "Delivery Attempt Failed", color: "text-amber-600", badge: "bg-amber-50 text-amber-800 border-amber-200" },
  returned: { label: "Returned to Origin", color: "text-red-600", badge: "bg-red-50 text-red-800 border-red-200" },
};

export default function AdminDeliveryPage() {
  const [shipments, setShipments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  // Modal
  const [selectedShipment, setSelectedShipment] = useState<any | null>(null);
  const [form, setForm] = useState({
    shippingProvider: "Delhivery Surface",
    trackingNumber: "",
    dispatchDate: "",
    expectedDeliveryDate: "",
    deliveryStatus: "manifested" as ShipmentDeliveryStatus,
    pickupConfirmationCode: "",
    deliveryNotes: "",
    trackingUrl: "",
  });

  async function loadShipments() {
    setLoading(true);
    try {
      const res = await fetch(
        `/api/admin/delivery?type=${typeFilter}&status=${statusFilter}`
      );
      const data = await res.json();
      if (data.success) {
        setShipments(data.shipments || []);
      }
    } catch (err) {
      console.error("Failed to load shipments:", err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadShipments();
  }, [typeFilter, statusFilter]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedShipment) return;

    try {
      const res = await fetch("/api/admin/delivery", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: selectedShipment.order_id,
          ...form,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update shipment");

      setSelectedShipment(null);
      await loadShipments();
    } catch (err: any) {
      alert(err.message);
    }
  }

  const filteredShipments = shipments.filter((s) => {
    const q = search.toLowerCase();
    return (
      (s.order_number && s.order_number.toLowerCase().includes(q)) ||
      (s.customer_name && s.customer_name.toLowerCase().includes(q)) ||
      (s.tracking_number && s.tracking_number.toLowerCase().includes(q)) ||
      (s.city && s.city.toLowerCase().includes(q))
    );
  });

  const courierCount = shipments.filter((s) => s.delivery_type === "courier").length;
  const pickupCount = shipments.filter((s) => s.delivery_type === "pickup").length;
  const inTransitCount = shipments.filter(
    (s) => s.delivery_status === "in_transit" || s.delivery_status === "out_for_delivery"
  ).length;
  const readyPickupCount = shipments.filter(
    (s) => s.delivery_status === "ready_for_pickup"
  ).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-content-primary tracking-tight">
            Delivery & Local Pickup Fulfillment Hub
          </h1>
          <p className="text-xs text-content-secondary mt-1">
            Blue Dart, Delhivery, DTDC courier manifests, tracking numbers & Bengaluru studio customer pickup verification.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => loadShipments()}
            className="p-2 rounded-xl border border-border text-content-secondary hover:text-content-primary hover:bg-slate-50"
            title="Refresh"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* KPI Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="bg-surface rounded-2xl border border-border p-4 shadow-soft">
          <span className="text-[11px] font-semibold text-content-secondary uppercase tracking-wider block flex items-center gap-1.5">
            <Truck className="w-3.5 h-3.5" />
            Courier Deliveries
          </span>
          <span className="text-2xl font-extrabold text-content-primary mt-1 block">
            {courierCount} Parcels
          </span>
        </div>

        <div className="bg-surface rounded-2xl border border-border p-4 shadow-soft">
          <span className="text-[11px] font-semibold text-content-secondary uppercase tracking-wider block flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-primary" />
            Studio Pickups
          </span>
          <span className="text-2xl font-extrabold text-content-primary mt-1 block">
            {pickupCount} Orders
          </span>
        </div>

        <div className="bg-surface rounded-2xl border border-blue-200 bg-blue-50/20 p-4 shadow-soft">
          <span className="text-[11px] font-semibold text-blue-800 uppercase tracking-wider block flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-blue-500 animate-ping" />
            In Transit
          </span>
          <span className="text-2xl font-extrabold text-blue-900 mt-1 block">
            {inTransitCount} Shipments
          </span>
        </div>

        <div className="bg-surface rounded-2xl border border-teal-200 bg-teal-50/20 p-4 shadow-soft">
          <span className="text-[11px] font-semibold text-teal-800 uppercase tracking-wider block">
            Awaiting Customer Pickup
          </span>
          <span className="text-2xl font-extrabold text-teal-900 mt-1 block">
            {readyPickupCount} Ready
          </span>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="bg-surface rounded-2xl border border-border p-4 shadow-soft flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-content-secondary absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search order #, customer, tracking AWB or city..."
            className="w-full pl-9 pr-4 py-2 rounded-xl border border-border bg-[#F8FAFC] text-xs focus:outline-none focus:border-primary focus:bg-white"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-border bg-[#F8FAFC] text-xs font-semibold text-content-primary focus:outline-none"
          >
            <option value="all">All Methods (Courier & Pickup)</option>
            <option value="courier">Courier Parcels</option>
            <option value="pickup">Studio Local Pickup</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-border bg-[#F8FAFC] text-xs font-semibold text-content-primary focus:outline-none"
          >
            <option value="all">All Delivery Statuses</option>
            <option value="manifested">Manifested (Created)</option>
            <option value="in_transit">In Transit</option>
            <option value="out_for_delivery">Out for Delivery</option>
            <option value="delivered">Delivered</option>
            <option value="ready_for_pickup">Ready for Pickup</option>
            <option value="picked_up">Picked Up</option>
          </select>
        </div>
      </div>

      {/* Shipments Table */}
      <div className="bg-surface rounded-2xl border border-border shadow-soft overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-border bg-[#F8FAFC] text-[11px] font-bold text-content-secondary uppercase tracking-wider">
                <th className="py-3 px-4">Order / Recipient</th>
                <th className="py-3 px-4">Fulfillment Mode</th>
                <th className="py-3 px-4">Courier Partner / AWB</th>
                <th className="py-3 px-4">Destination Address</th>
                <th className="py-3 px-4">Fulfillment Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-xs">
              {loading ? (
                <tr>
                  <td colSpan={6} className="text-center py-12 text-content-secondary">
                    Loading shipments and dispatches...
                  </td>
                </tr>
              ) : filteredShipments.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-12 text-content-secondary">
                    No shipments match the current filters.
                  </td>
                </tr>
              ) : (
                filteredShipments.map((s) => {
                  const statusConf = STATUS_CONFIG[s.delivery_status as ShipmentDeliveryStatus] || {
                    label: s.delivery_status || "Manifested",
                    badge: "bg-slate-100 text-slate-700 border-slate-300",
                  };

                  return (
                    <tr key={s.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="font-extrabold text-content-primary">{s.order_number}</div>
                        <div className="text-[11px] font-medium text-content-secondary">
                          {s.customer_name}
                        </div>
                        <div className="text-[10px] text-slate-500 mt-0.5">{s.customer_phone}</div>
                      </td>

                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                            s.delivery_type === "pickup"
                              ? "bg-purple-50 text-purple-700 border-purple-200"
                              : "bg-blue-50 text-blue-700 border-blue-200"
                          }`}
                        >
                          {s.delivery_type === "pickup" ? (
                            <>
                              <MapPin className="w-3 h-3" />
                              <span>Studio Pickup</span>
                            </>
                          ) : (
                            <>
                              <Truck className="w-3 h-3" />
                              <span>Courier Parcel</span>
                            </>
                          )}
                        </span>
                        {s.pickup_confirmation_code && (
                          <div className="text-[10px] font-mono text-purple-800 font-bold mt-1">
                            PIN: {s.pickup_confirmation_code}
                          </div>
                        )}
                      </td>

                      <td className="py-3.5 px-4">
                        {s.shipping_provider || s.courier_name ? (
                          <div>
                            <div className="font-bold text-content-primary">
                              {s.shipping_provider || s.courier_name}
                            </div>
                            {s.tracking_number ? (
                              <div className="text-[11px] font-mono font-semibold text-primary mt-0.5">
                                AWB: {s.tracking_number}
                              </div>
                            ) : (
                              <div className="text-[10px] text-slate-500 italic">
                                AWB Pending Dispatch
                              </div>
                            )}
                          </div>
                        ) : (
                          <span className="text-content-secondary italic text-[11px]">
                            {s.delivery_type === "pickup"
                              ? "Bengaluru Workshop"
                              : "Unassigned Courier"}
                          </span>
                        )}
                        {s.dispatch_date && (
                          <div className="text-[10px] text-content-secondary mt-0.5">
                            Dispatched: {new Date(s.dispatch_date).toLocaleDateString("en-IN")}
                          </div>
                        )}
                      </td>

                      <td className="py-3.5 px-4">
                        {s.delivery_type === "pickup" ? (
                          <div className="text-content-secondary text-[11px]">
                            <strong className="text-content-primary block">
                              VIFORGE 3D Workshop
                            </strong>
                            <span>Indiranagar, Bengaluru, KA 560038</span>
                          </div>
                        ) : s.address_line1 ? (
                          <div className="text-content-secondary text-[11px] max-w-xs truncate">
                            <span className="text-content-primary font-medium block">
                              {s.address_line1}
                            </span>
                            <span>
                              {s.city}, {s.state} {s.postal_code}
                            </span>
                          </div>
                        ) : (
                          <span className="text-content-secondary italic text-[11px]">
                            Standard Delivery Address
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-block px-2.5 py-1 rounded-full text-[11px] font-bold border ${statusConf.badge}`}
                        >
                          {statusConf.label}
                        </span>
                        {s.expected_delivery_date && (
                          <div className="text-[10px] text-content-secondary mt-1">
                            Est: {new Date(s.expected_delivery_date).toLocaleDateString("en-IN")}
                          </div>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <button
                          onClick={() => {
                            setSelectedShipment(s);
                            setForm({
                              shippingProvider:
                                s.shipping_provider || s.courier_name || "Delhivery Surface",
                              trackingNumber: s.tracking_number || "",
                              dispatchDate: s.dispatch_date || new Date().toISOString().slice(0, 10),
                              expectedDeliveryDate: s.expected_delivery_date || "",
                              deliveryStatus: (s.delivery_status || "manifested") as ShipmentDeliveryStatus,
                              pickupConfirmationCode:
                                s.pickup_confirmation_code ||
                                (s.delivery_type === "pickup"
                                  ? `PKP-${Math.floor(1000 + Math.random() * 9000)}`
                                  : ""),
                              deliveryNotes: s.delivery_notes || "",
                              trackingUrl: s.tracking_url || "",
                            });
                          }}
                          className="px-3 py-1.5 rounded-lg border border-border bg-slate-50 text-content-primary text-[11px] font-semibold hover:bg-slate-100 flex items-center gap-1.5 ml-auto"
                        >
                          <Edit2 className="w-3 h-3" />
                          <span>Dispatch</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ---------------------------------------------------- */}
      {/* MODAL: UPDATE SHIPMENT / COURIER / PICKUP DISPATCH */}
      {/* ---------------------------------------------------- */}
      {selectedShipment && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-surface rounded-2xl border border-border max-w-md w-full p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <h3 className="font-extrabold text-base text-content-primary">
                  {selectedShipment.delivery_type === "pickup"
                    ? "Manage Local Studio Pickup"
                    : "Assign Courier & Dispatch"}
                </h3>
                <p className="text-xs text-content-secondary">
                  Order {selectedShipment.order_number} • Customer: {selectedShipment.customer_name}
                </p>
              </div>
              <button onClick={() => setSelectedShipment(null)} className="text-content-secondary">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
              {selectedShipment.delivery_type === "courier" ? (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="font-bold text-content-primary block mb-1">
                        Courier Partner
                      </label>
                      <select
                        value={form.shippingProvider}
                        onChange={(e) => setForm({ ...form, shippingProvider: e.target.value })}
                        className="w-full p-2.5 rounded-xl border border-border bg-[#F8FAFC]"
                      >
                        <option value="Delhivery Surface">Delhivery Surface</option>
                        <option value="Delhivery Express">Delhivery Express Air</option>
                        <option value="Blue Dart Express">Blue Dart Express</option>
                        <option value="DTDC Plus">DTDC Plus</option>
                        <option value="India Post Speed Post">India Post Speed Post</option>
                        <option value="Porter Intra-City">Porter (Bengaluru Intra-City)</option>
                        <option value="Dunzo Local">Dunzo Local</option>
                      </select>
                    </div>

                    <div>
                      <label className="font-bold text-content-primary block mb-1">
                        Tracking AWB Number
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. 142098453210"
                        value={form.trackingNumber}
                        onChange={(e) => setForm({ ...form, trackingNumber: e.target.value })}
                        className="w-full p-2.5 rounded-xl border border-border bg-[#F8FAFC] font-mono"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="font-bold text-content-primary block mb-1">
                        Dispatch Date
                      </label>
                      <input
                        type="date"
                        value={form.dispatchDate}
                        onChange={(e) => setForm({ ...form, dispatchDate: e.target.value })}
                        className="w-full p-2.5 rounded-xl border border-border bg-[#F8FAFC]"
                      />
                    </div>

                    <div>
                      <label className="font-bold text-content-primary block mb-1">
                        Expected Delivery
                      </label>
                      <input
                        type="date"
                        value={form.expectedDeliveryDate}
                        onChange={(e) =>
                          setForm({ ...form, expectedDeliveryDate: e.target.value })
                        }
                        className="w-full p-2.5 rounded-xl border border-border bg-[#F8FAFC]"
                      />
                    </div>
                  </div>
                </>
              ) : (
                <div className="p-3 bg-purple-50 rounded-xl border border-purple-200 text-purple-900 text-xs space-y-2">
                  <span className="font-bold block">Local Workshop Pickup Instructions</span>
                  <p>Customer will collect in person at VIFORGE 3D Studio, Bengaluru.</p>
                  <div>
                    <label className="font-bold block mb-1">Customer Pickup Verification PIN</label>
                    <input
                      type="text"
                      value={form.pickupConfirmationCode}
                      onChange={(e) =>
                        setForm({ ...form, pickupConfirmationCode: e.target.value })
                      }
                      className="w-full p-2 rounded-lg border border-purple-300 bg-white font-mono font-bold"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="font-bold text-content-primary block mb-1">Delivery Status</label>
                <select
                  value={form.deliveryStatus}
                  onChange={(e) =>
                    setForm({ ...form, deliveryStatus: e.target.value as ShipmentDeliveryStatus })
                  }
                  className="w-full p-2.5 rounded-xl border border-border bg-[#F8FAFC] font-semibold"
                >
                  <option value="manifested">Manifested (Packed & Ready)</option>
                  <option value="in_transit">In Transit (Handed over to Courier)</option>
                  <option value="out_for_delivery">Out for Delivery</option>
                  <option value="delivered">Delivered (Successfully Received)</option>
                  <option value="ready_for_pickup">Ready for Customer Pickup</option>
                  <option value="picked_up">Picked Up by Customer</option>
                  <option value="failed_attempt">Delivery Attempt Failed</option>
                  <option value="returned">Returned to Sender</option>
                </select>
              </div>

              <div>
                <label className="font-bold text-content-primary block mb-1">
                  Delivery Notes / Package Reference
                </label>
                <textarea
                  rows={2}
                  value={form.deliveryNotes}
                  onChange={(e) => setForm({ ...form, deliveryNotes: e.target.value })}
                  placeholder="e.g. Fragile biodegradable bubble packaging; double boxed."
                  className="w-full p-2.5 rounded-xl border border-border bg-[#F8FAFC]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-border">
                <button
                  type="button"
                  onClick={() => setSelectedShipment(null)}
                  className="px-4 py-2 rounded-xl border border-border text-content-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-primary text-white font-bold"
                >
                  Update & Notify Customer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
