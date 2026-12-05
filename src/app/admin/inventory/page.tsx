"use client";

import React, { useState, useEffect } from "react";
import {
  Boxes,
  Search,
  Filter,
  AlertTriangle,
  CheckCircle2,
  TrendingUp,
  MapPin,
  Scale,
  RefreshCw,
  Edit2,
  Plus,
  X,
  ExternalLink,
} from "lucide-react";
import Link from "next/link";

interface InventoryItem {
  id: string;
  name: string;
  type: string;
  brand?: string | null;
  color: string;
  density_g_cm3: number;
  purchase_price: number;
  spool_weight_grams: number;
  cost_per_gram: number;
  current_stock_grams: number;
  min_stock_threshold_grams: number;
  supplier_name?: string | null;
  storage_location: string;
  is_low_stock: boolean;
  market_reference_price_inr?: number | null;
  market_cost_per_gram?: number | null;
  market_supplier?: string | null;
}

export default function AdminInventoryPage() {
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState("all");
  const [lowStockOnly, setLowStockOnly] = useState(false);

  // Edit Modal
  const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null);
  const [editForm, setEditForm] = useState({
    currentStockGrams: 0,
    storageLocation: "",
    minStockThresholdGrams: 200,
    reason: "Routine Physical Stock Audit",
  });

  async function loadInventory() {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/inventory");
      const data = await res.json();
      if (data.success) {
        setInventory(data.inventory || []);
      }
    } catch (err) {
      console.error("Failed to fetch inventory:", err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadInventory();
  }, []);

  async function handleUpdateSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedItem) return;

    try {
      const res = await fetch("/api/admin/inventory", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: selectedItem.id,
          currentStockGrams: editForm.currentStockGrams,
          storageLocation: editForm.storageLocation,
          minStockThresholdGrams: editForm.minStockThresholdGrams,
          reason: editForm.reason,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update inventory");

      setSelectedItem(null);
      await loadInventory();
    } catch (err: any) {
      alert(err.message);
    }
  }

  const filteredItems = inventory.filter((item) => {
    const matchesSearch =
      item.name.toLowerCase().includes(search.toLowerCase()) ||
      item.type.toLowerCase().includes(search.toLowerCase()) ||
      item.color.toLowerCase().includes(search.toLowerCase()) ||
      (item.brand && item.brand.toLowerCase().includes(search.toLowerCase())) ||
      (item.storage_location && item.storage_location.toLowerCase().includes(search.toLowerCase()));

    const matchesType = filterType === "all" || item.type.toLowerCase() === filterType.toLowerCase();
    const matchesLowStock = !lowStockOnly || item.is_low_stock;

    return matchesSearch && matchesType && matchesLowStock;
  });

  const totalStockGrams = inventory.reduce((sum, item) => sum + item.current_stock_grams, 0);
  const lowStockCount = inventory.filter((item) => item.is_low_stock).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-content-primary tracking-tight">
            Material Inventory & Spool Tracking
          </h1>
          <p className="text-xs text-content-secondary mt-1">
            Real physical spool remaining weight, storage locations, low-stock alerts & actual purchase cost tracking.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Link
            href="/admin/materials"
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl border border-border bg-slate-50 text-content-primary text-xs font-semibold hover:bg-slate-100"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Record Spool Purchase</span>
          </Link>
          <button
            onClick={() => loadInventory()}
            className="p-2 rounded-xl border border-border text-content-secondary hover:text-content-primary hover:bg-slate-50"
            title="Refresh"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* KPI Overview */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="bg-surface rounded-2xl border border-border p-4 shadow-soft">
          <span className="text-[11px] font-semibold text-content-secondary uppercase tracking-wider block">
            Total Material Stock
          </span>
          <span className="text-2xl font-extrabold text-content-primary mt-1 block">
            {(totalStockGrams / 1000).toFixed(2)} kg
          </span>
        </div>

        <div className="bg-surface rounded-2xl border border-border p-4 shadow-soft">
          <span className="text-[11px] font-semibold text-content-secondary uppercase tracking-wider block">
            Active Spool Varieties
          </span>
          <span className="text-2xl font-extrabold text-content-primary mt-1 block">
            {inventory.length} Polymer Types
          </span>
        </div>

        <div
          className={`rounded-2xl border p-4 shadow-soft transition-colors ${
            lowStockCount > 0
              ? "bg-amber-50/50 border-amber-200 text-amber-900"
              : "bg-surface border-border text-content-primary"
          }`}
        >
          <span className="text-[11px] font-semibold uppercase tracking-wider block flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
            Low Stock Alerts
          </span>
          <span className="text-2xl font-extrabold mt-1 block">
            {lowStockCount} Spools
          </span>
        </div>

        <div className="bg-surface rounded-2xl border border-border p-4 shadow-soft">
          <span className="text-[11px] font-semibold text-content-secondary uppercase tracking-wider block flex items-center gap-1.5">
            <TrendingUp className="w-3.5 h-3.5 text-primary" />
            Daily Market Tracking
          </span>
          <Link
            href="/admin/material-prices"
            className="text-xs font-bold text-primary hover:underline mt-2 inline-flex items-center gap-1"
          >
            <span>Live Indian Suppliers</span>
            <ExternalLink className="w-3 h-3" />
          </Link>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div className="bg-surface rounded-2xl border border-border p-4 shadow-soft flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-content-secondary absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search material, color, location or supplier..."
            className="w-full pl-9 pr-4 py-2 rounded-xl border border-border bg-[#F8FAFC] text-xs focus:outline-none focus:border-primary focus:bg-white"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="px-3 py-2 rounded-xl border border-border bg-[#F8FAFC] text-xs font-semibold text-content-primary focus:outline-none"
          >
            <option value="all">All Polymer Types</option>
            <option value="pla">PLA</option>
            <option value="pla+">PLA+</option>
            <option value="petg">PETG</option>
            <option value="abs">ABS</option>
            <option value="tpu">TPU</option>
            <option value="resin">Resin</option>
          </select>

          <button
            type="button"
            onClick={() => setLowStockOnly(!lowStockOnly)}
            className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-colors ${
              lowStockOnly
                ? "bg-amber-50 text-amber-800 border-amber-300"
                : "bg-[#F8FAFC] text-content-secondary border-border hover:text-content-primary"
            }`}
          >
            Low Stock Only ({lowStockCount})
          </button>
        </div>
      </div>

      {/* Inventory Table */}
      <div className="bg-surface rounded-2xl border border-border shadow-soft overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-border bg-[#F8FAFC] text-[11px] font-bold text-content-secondary uppercase tracking-wider">
                <th className="py-3 px-4">Material / Brand</th>
                <th className="py-3 px-4">Remaining Stock (Weighed)</th>
                <th className="py-3 px-4">Storage Location</th>
                <th className="py-3 px-4">Actual Purchase Cost</th>
                <th className="py-3 px-4">Market Reference Rate</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-xs">
              {loading ? (
                <tr>
                  <td colSpan={6} className="text-center py-12 text-content-secondary">
                    Loading material inventory...
                  </td>
                </tr>
              ) : filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-12 text-content-secondary">
                    No material spools match the current search filters.
                  </td>
                </tr>
              ) : (
                filteredItems.map((item) => {
                  const percentLeft = Math.round(
                    (item.current_stock_grams / item.spool_weight_grams) * 100
                  );

                  return (
                    <tr key={item.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="font-extrabold text-content-primary">{item.name}</div>
                        <div className="text-[11px] text-content-secondary mt-0.5">
                          {item.type} • {item.color} • Brand: {item.brand || "Standard"}
                        </div>
                        {item.supplier_name && (
                          <div className="text-[10px] text-slate-500 mt-0.5">
                            Supplier: {item.supplier_name}
                          </div>
                        )}
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2">
                          <span className="font-extrabold text-content-primary text-sm">
                            {item.current_stock_grams}g
                          </span>
                          <span className="text-[11px] text-content-secondary">
                            / {item.spool_weight_grams}g
                          </span>
                        </div>

                        {/* Progress Bar */}
                        <div className="w-36 h-1.5 bg-slate-100 rounded-full overflow-hidden mt-1.5">
                          <div
                            className={`h-full rounded-full ${
                              item.is_low_stock ? "bg-amber-500" : "bg-emerald-500"
                            }`}
                            style={{ width: `${Math.min(100, Math.max(5, percentLeft))}%` }}
                          />
                        </div>

                        {item.is_low_stock && (
                          <div className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full mt-1.5 border border-amber-200">
                            <AlertTriangle className="w-3 h-3" />
                            <span>Low Stock (&lt; {item.min_stock_threshold_grams}g)</span>
                          </div>
                        )}
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="inline-flex items-center gap-1.5 text-content-primary font-medium">
                          <MapPin className="w-3.5 h-3.5 text-primary" />
                          <span>{item.storage_location}</span>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="font-bold text-content-primary">
                          ₹{item.purchase_price} / spool
                        </div>
                        <div className="text-[11px] text-content-secondary">
                          ₹{item.cost_per_gram.toFixed(3)}/g actual
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        {item.market_reference_price_inr ? (
                          <div>
                            <div className="font-bold text-content-primary">
                              ₹{item.market_reference_price_inr}
                            </div>
                            <div className="text-[11px] text-content-secondary">
                              ₹{item.market_cost_per_gram?.toFixed(3)}/g (
                              {item.market_supplier || "Market"})
                            </div>
                          </div>
                        ) : (
                          <span className="text-content-secondary italic text-[11px]">
                            Internal Purchase Only
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <button
                          onClick={() => {
                            setSelectedItem(item);
                            setEditForm({
                              currentStockGrams: item.current_stock_grams,
                              storageLocation: item.storage_location,
                              minStockThresholdGrams: item.min_stock_threshold_grams,
                              reason: "Scale Calibration / Manual Adjustment",
                            });
                          }}
                          className="px-3 py-1.5 rounded-lg border border-border bg-slate-50 text-content-primary text-[11px] font-semibold hover:bg-slate-100 flex items-center gap-1.5 ml-auto"
                        >
                          <Edit2 className="w-3 h-3" />
                          <span>Adjust</span>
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
      {/* MODAL: ADJUST INVENTORY & STORAGE LOCATION */}
      {/* ---------------------------------------------------- */}
      {selectedItem && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-surface rounded-2xl border border-border max-w-md w-full p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <h3 className="font-extrabold text-base text-content-primary">
                  Adjust Spool Inventory & Location
                </h3>
                <p className="text-xs text-content-secondary">{selectedItem.name}</p>
              </div>
              <button onClick={() => setSelectedItem(null)} className="text-content-secondary">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUpdateSubmit} className="space-y-3.5 text-xs">
              <div>
                <label className="font-bold text-content-primary block mb-1">
                  Remaining Net Filament (Grams)
                </label>
                <input
                  type="number"
                  step="0.1"
                  required
                  value={editForm.currentStockGrams}
                  onChange={(e) =>
                    setEditForm({ ...editForm, currentStockGrams: Number(e.target.value) })
                  }
                  className="w-full p-2.5 rounded-xl border border-border bg-[#F8FAFC]"
                />
              </div>

              <div>
                <label className="font-bold text-content-primary block mb-1">
                  Storage Location (Bin / Rack / Drybox)
                </label>
                <input
                  type="text"
                  required
                  value={editForm.storageLocation}
                  onChange={(e) =>
                    setEditForm({ ...editForm, storageLocation: e.target.value })
                  }
                  placeholder="e.g. Drybox #2 (Dehumidified)"
                  className="w-full p-2.5 rounded-xl border border-border bg-[#F8FAFC]"
                />
              </div>

              <div>
                <label className="font-bold text-content-primary block mb-1">
                  Low-Stock Threshold Alert (Grams)
                </label>
                <input
                  type="number"
                  required
                  value={editForm.minStockThresholdGrams}
                  onChange={(e) =>
                    setEditForm({ ...editForm, minStockThresholdGrams: Number(e.target.value) })
                  }
                  className="w-full p-2.5 rounded-xl border border-border bg-[#F8FAFC]"
                />
              </div>

              <div>
                <label className="font-bold text-content-primary block mb-1">
                  Reason for Adjustment
                </label>
                <input
                  type="text"
                  required
                  value={editForm.reason}
                  onChange={(e) => setEditForm({ ...editForm, reason: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-border bg-[#F8FAFC]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-border">
                <button
                  type="button"
                  onClick={() => setSelectedItem(null)}
                  className="px-4 py-2 rounded-xl border border-border text-content-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-primary text-white font-bold"
                >
                  Save Stock Adjustment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

