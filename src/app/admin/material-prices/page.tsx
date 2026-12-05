"use client";

import React, { useState, useEffect } from "react";
import {
  TrendingUp,
  RefreshCw,
  Plus,
  ExternalLink,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  HelpCircle,
  Star,
  Edit2,
  Trash2,
  History,
  Search,
  Filter,
  Check,
  X,
  Clock,
  ArrowUpRight,
  ArrowDownRight,
  ShieldCheck,
  Building2,
  Layers,
  Sparkles,
} from "lucide-react";
import { MarketMaterialPrice, MarketPriceHistoryEntry, MarketPriceStatus } from "@/types/database";

export default function AdminMaterialPricesPage() {
  const [prices, setPrices] = useState<MarketMaterialPrice[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedType, setSelectedType] = useState("all");
  const [selectedStatus, setSelectedStatus] = useState("all");
  const [approvedOnly, setApprovedOnly] = useState(false);

  // Modals state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isCorrectModalOpen, setIsCorrectModalOpen] = useState(false);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [activeItem, setActiveItem] = useState<MarketMaterialPrice | null>(null);
  const [historyList, setHistoryList] = useState<MarketPriceHistoryEntry[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  // Correction form
  const [correctPriceValue, setCorrectPriceValue] = useState("");
  const [correctWeightValue, setCorrectWeightValue] = useState("1000");
  const [correctDeliveryValue, setCorrectDeliveryValue] = useState("0");
  const [correctNotes, setCorrectNotes] = useState("");
  const [correctSubmitting, setCorrectSubmitting] = useState(false);

  // Add form
  const [addMaterialType, setAddMaterialType] = useState("PLA");
  const [addMaterialName, setAddMaterialName] = useState("");
  const [addMaterialBrand, setAddMaterialBrand] = useState("");
  const [addSupplierName, setAddSupplierName] = useState("");
  const [addProductUrl, setProductUrl] = useState("");
  const [addSpoolWeight, setAddSpoolWeight] = useState("1000");
  const [addListedPrice, setAddListedPrice] = useState("");
  const [addDeliveryCharge, setAddDeliveryCharge] = useState("0");
  const [addIsPreferred, setAddIsPreferred] = useState(false);
  const [addAutoApprove, setAddAutoApprove] = useState(true);
  const [addSubmitting, setAddSubmitting] = useState(false);

  const [notification, setNotification] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const showNotification = (type: "success" | "error", message: string) => {
    setNotification({ type, message });
    setTimeout(() => setNotification(null), 4000);
  };

  const fetchPrices = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (selectedType !== "all") params.set("material_type", selectedType);
      if (selectedStatus !== "all") params.set("status", selectedStatus);
      if (approvedOnly) params.set("approved_only", "true");
      if (searchQuery) params.set("search", searchQuery);

      const res = await fetch(`/api/materials/market-prices?${params.toString()}`);
      const data = await res.json();
      if (data.success) {
        setPrices(data.market_prices);
        setStats(data.stats);
      } else {
        showNotification("error", data.error || "Failed to load market prices");
      }
    } catch (err: any) {
      showNotification("error", err.message || "Network error loading prices");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPrices();
  }, [selectedType, selectedStatus, approvedOnly]);

  const handleRefreshPrices = async () => {
    try {
      setRefreshing(true);
      const res = await fetch("/api/materials/market-prices/refresh", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const data = await res.json();
      if (data.success) {
        showNotification("success", data.message || "Market prices refreshed successfully");
        await fetchPrices();
      } else {
        showNotification("error", data.error || "Failed to refresh prices");
      }
    } catch (err: any) {
      showNotification("error", err.message || "Failed to trigger market price research");
    } finally {
      setRefreshing(false);
    }
  };

  const handleApprove = async (item: MarketMaterialPrice) => {
    try {
      const res = await fetch(`/api/materials/market-prices/${item.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "approve", approved_by: "Admin" }),
      });
      const data = await res.json();
      if (data.success) {
        showNotification("success", `Approved ${item.material_name} rate at ₹${item.cost_per_gram}/g for quotations`);
        await fetchPrices();
      } else {
        showNotification("error", data.error || "Approval failed");
      }
    } catch (err: any) {
      showNotification("error", err.message);
    }
  };

  const handleReject = async (item: MarketMaterialPrice) => {
    const reason = window.prompt("Enter rejection reason or guidance for correction:", "Price inconsistent with current supplier invoice");
    if (!reason) return;

    try {
      const res = await fetch(`/api/materials/market-prices/${item.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reject", reason, rejected_by: "Admin" }),
      });
      const data = await res.json();
      if (data.success) {
        showNotification("success", `Marked ${item.material_name} for review`);
        await fetchPrices();
      } else {
        showNotification("error", data.error || "Rejection failed");
      }
    } catch (err: any) {
      showNotification("error", err.message);
    }
  };

  const handleSetPreferred = async (item: MarketMaterialPrice) => {
    try {
      const res = await fetch(`/api/materials/market-prices/${item.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "set_preferred" }),
      });
      const data = await res.json();
      if (data.success) {
        showNotification("success", `Set ${item.supplier_name} as preferred supplier for ${item.material_type}`);
        await fetchPrices();
      } else {
        showNotification("error", data.error || "Failed to set preferred supplier");
      }
    } catch (err: any) {
      showNotification("error", err.message);
    }
  };

  const handleDelete = async (item: MarketMaterialPrice) => {
    if (!window.confirm(`Are you sure you want to stop tracking ${item.material_name} from ${item.supplier_name}?`)) {
      return;
    }

    try {
      const res = await fetch(`/api/materials/market-prices/${item.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (data.success) {
        showNotification("success", `Removed ${item.material_name} from market tracking`);
        await fetchPrices();
      } else {
        showNotification("error", data.error || "Delete failed");
      }
    } catch (err: any) {
      showNotification("error", err.message);
    }
  };

  const openCorrectModal = (item: MarketMaterialPrice) => {
    setActiveItem(item);
    setCorrectPriceValue(item.listed_price_inr.toString());
    setCorrectWeightValue(item.spool_weight_grams.toString());
    setCorrectDeliveryValue(item.delivery_charge_inr.toString());
    setCorrectNotes("");
    setIsCorrectModalOpen(true);
  };

  const handleCorrectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeItem) return;

    try {
      setCorrectSubmitting(true);
      const res = await fetch(`/api/materials/market-prices/${activeItem.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "correct_price",
          listed_price_inr: parseFloat(correctPriceValue),
          spool_weight_grams: parseFloat(correctWeightValue),
          delivery_charge_inr: parseFloat(correctDeliveryValue),
          notes: correctNotes || `Manual price correction to ₹${correctPriceValue}`,
          corrected_by: "Admin",
        }),
      });
      const data = await res.json();
      if (data.success) {
        showNotification("success", `Price corrected for ${activeItem.material_name}`);
        setIsCorrectModalOpen(false);
        await fetchPrices();
      } else {
        showNotification("error", data.error || "Correction failed");
      }
    } catch (err: any) {
      showNotification("error", err.message);
    } finally {
      setCorrectSubmitting(false);
    }
  };

  const openHistoryModal = async (item: MarketMaterialPrice) => {
    setActiveItem(item);
    setIsHistoryModalOpen(true);
    setHistoryLoading(true);
    try {
      const res = await fetch(`/api/materials/market-prices/${item.id}/history`);
      const data = await res.json();
      if (data.success) {
        setHistoryList(data.history || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setHistoryLoading(false);
    }
  };

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setAddSubmitting(true);
      const res = await fetch("/api/materials/market-prices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          material_type: addMaterialType,
          material_name: addMaterialName,
          material_brand: addMaterialBrand || addSupplierName,
          supplier_name: addSupplierName,
          product_url: addProductUrl,
          spool_weight_grams: parseFloat(addSpoolWeight) || 1000,
          listed_price_inr: parseFloat(addListedPrice),
          delivery_charge_inr: parseFloat(addDeliveryCharge) || 0,
          is_preferred: addIsPreferred,
          is_approved: addAutoApprove,
        }),
      });
      const data = await res.json();
      if (data.success) {
        showNotification("success", `Added ${addMaterialName} to tracked suppliers`);
        setIsAddModalOpen(false);
        // Reset form
        setAddMaterialName("");
        setAddMaterialBrand("");
        setAddSupplierName("");
        setProductUrl("");
        setAddListedPrice("");
        await fetchPrices();
      } else {
        showNotification("error", data.error || "Failed to add tracked supplier");
      }
    } catch (err: any) {
      showNotification("error", err.message);
    } finally {
      setAddSubmitting(false);
    }
  };

  const filteredPrices = prices.filter((m) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      m.material_name.toLowerCase().includes(q) ||
      m.material_brand.toLowerCase().includes(q) ||
      m.supplier_name.toLowerCase().includes(q) ||
      m.material_type.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {notification && (
        <div
          className={`fixed top-4 right-4 z-50 px-4 py-3 rounded-xl shadow-lg border flex items-center gap-2.5 text-xs font-semibold animate-in fade-in slide-in-from-top-2 ${
            notification.type === "success"
              ? "bg-[#DDF3E7] text-[#1e5631] border-[#c0e6d0]"
              : "bg-red-50 text-red-800 border-red-200"
          }`}
        >
          {notification.type === "success" ? (
            <CheckCircle2 className="w-4 h-4 text-[#1e5631]" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-red-600" />
          )}
          <span>{notification.message}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-accent-blue text-primary uppercase tracking-wider">
              Market Intelligence
            </span>
            <span className="text-xs text-content-secondary flex items-center gap-1">
              <Clock className="w-3 h-3" />
              Daily Schedule: 05:30 IST (00:00 UTC)
            </span>
          </div>
          <h1 className="text-2xl font-extrabold text-content-primary tracking-tight mt-1">
            Material Market Price Tracking & Dynamic Quotations
          </h1>
          <p className="text-xs text-content-secondary mt-1 max-w-3xl">
            Continuous daily online research of Indian filament and resin suppliers (Numakers, WOL3D, Robu.in, eSUN India). Approved rates dynamically feed customer quotations while preserving actual purchase inventory accounting.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            onClick={handleRefreshPrices}
            disabled={refreshing}
            className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-border bg-surface hover:bg-slate-50 text-content-primary text-xs font-semibold shadow-soft transition-colors disabled:opacity-60"
            title="Trigger immediate online price verification across suppliers"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-primary ${refreshing ? "animate-spin" : ""}`} />
            <span>{refreshing ? "Checking Suppliers..." : "Refresh Prices"}</span>
          </button>

          <button
            onClick={() => setIsAddModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-semibold shadow-soft transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Add Tracked Supplier</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-surface rounded-2xl border border-border p-4 shadow-soft">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-content-secondary uppercase tracking-wider">
                Tracked Items
              </span>
              <div className="w-7 h-7 rounded-lg bg-accent-blue text-primary flex items-center justify-center">
                <Layers className="w-3.5 h-3.5" />
              </div>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-extrabold text-content-primary">
                {stats.totalTracked}
              </span>
              <span className="text-xs text-content-secondary">
                across {stats.polymersCount} polymers
              </span>
            </div>
            <p className="text-[10px] text-content-secondary mt-1">
              {stats.approvedCount} rates approved for quotations
            </p>
          </div>

          <div className="bg-surface rounded-2xl border border-border p-4 shadow-soft">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-content-secondary uppercase tracking-wider">
                Indian Suppliers
              </span>
              <div className="w-7 h-7 rounded-lg bg-[#EEEAF8] text-[#5b4582] flex items-center justify-center">
                <Building2 className="w-3.5 h-3.5" />
              </div>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl font-extrabold text-content-primary">
                {stats.activeSuppliersCount}
              </span>
              <span className="text-xs text-content-secondary">verified sources</span>
            </div>
            <p className="text-[10px] text-content-secondary mt-1">
              Prioritized in INR (₹) with zero markup leaks
            </p>
          </div>

          <div className="bg-surface rounded-2xl border border-border p-4 shadow-soft">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-content-secondary uppercase tracking-wider">
                Last Research Run
              </span>
              <div className="w-7 h-7 rounded-lg bg-[#DDF3E7] text-[#1e5631] flex items-center justify-center">
                <CheckCircle2 className="w-3.5 h-3.5" />
              </div>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-sm font-bold text-content-primary">
                {stats.latestCheckTimestamp
                  ? new Date(stats.latestCheckTimestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) +
                    ", " +
                    new Date(stats.latestCheckTimestamp).toLocaleDateString([], { month: "short", day: "numeric" })
                  : "Just now"}
              </span>
            </div>
            <p className="text-[10px] text-content-secondary mt-1">
              Next scheduled run: {new Date(stats.nextScheduledRun).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
            </p>
          </div>

          <div className="bg-surface rounded-2xl border border-border p-4 shadow-soft">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-content-secondary uppercase tracking-wider">
                Health Status
              </span>
              <div className="w-7 h-7 rounded-lg bg-[#FAF0E6] text-[#8a5b29] flex items-center justify-center">
                <ShieldCheck className="w-3.5 h-3.5" />
              </div>
            </div>
            <div className="mt-2 flex items-center gap-2">
              <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold bg-[#DDF3E7] text-[#1e5631]">
                {stats.currentCount} Current
              </span>
              {stats.staleCount > 0 && (
                <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold bg-amber-100 text-amber-800">
                  {stats.staleCount} Stale
                </span>
              )}
              {stats.unavailableCount > 0 && (
                <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-bold bg-red-100 text-red-800">
                  {stats.unavailableCount} Unavail.
                </span>
              )}
            </div>
            <p className="text-[10px] text-content-secondary mt-1">
              Stale rule: &gt;7 days without check
            </p>
          </div>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="bg-surface rounded-2xl border border-border p-4 shadow-soft flex flex-col md:flex-row items-center justify-between gap-3">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-content-secondary" />
          <input
            type="text"
            placeholder="Search material, brand, supplier..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-border bg-[#FAFBFD] text-xs text-content-primary focus:outline-none focus:border-primary transition-colors"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          {/* Material Type Filter */}
          <div className="flex items-center gap-1.5 text-xs text-content-secondary">
            <Filter className="w-3.5 h-3.5" />
            <span>Polymer:</span>
            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              className="px-2.5 py-1.5 rounded-xl border border-border bg-[#FAFBFD] text-xs font-medium text-content-primary focus:outline-none focus:border-primary"
            >
              <option value="all">All Polymers</option>
              <option value="PLA">PLA</option>
              <option value="PETG">PETG</option>
              <option value="ABS">ABS</option>
              <option value="ASA">ASA</option>
              <option value="TPU">TPU</option>
              <option value="Nylon">Nylon</option>
              <option value="Resin">Resin</option>
            </select>
          </div>

          {/* Status Filter */}
          <div className="flex items-center gap-1.5 text-xs text-content-secondary ml-2">
            <span>Status:</span>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="px-2.5 py-1.5 rounded-xl border border-border bg-[#FAFBFD] text-xs font-medium text-content-primary focus:outline-none focus:border-primary"
            >
              <option value="all">All Statuses</option>
              <option value="current">Current</option>
              <option value="stale">Stale (&gt;7d)</option>
              <option value="needs_review">Needs Review</option>
              <option value="unavailable">Unavailable</option>
            </select>
          </div>

          {/* Approved Toggle */}
          <label className="flex items-center gap-1.5 text-xs text-content-secondary cursor-pointer ml-2">
            <input
              type="checkbox"
              checked={approvedOnly}
              onChange={(e) => setApprovedOnly(e.target.checked)}
              className="rounded border-border text-primary focus:ring-0"
            />
            <span>Approved Only</span>
          </label>
        </div>
      </div>

      {/* Main Table */}
      <div className="bg-surface rounded-2xl border border-border shadow-soft overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-border bg-[#FAFBFD] text-content-secondary font-semibold">
                <th className="py-3 px-4">Material & Brand</th>
                <th className="py-3 px-4">Supplier & Source</th>
                <th className="py-3 px-4 text-center">Spool (g)</th>
                <th className="py-3 px-4 text-right">Listed Price</th>
                <th className="py-3 px-4 text-right">Cost / Gram</th>
                <th className="py-3 px-4 text-center">Change %</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-center">Quotation Role</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-content-secondary">
                    <div className="flex items-center justify-center gap-2">
                      <RefreshCw className="w-4 h-4 animate-spin text-primary" />
                      <span>Loading market prices...</span>
                    </div>
                  </td>
                </tr>
              ) : filteredPrices.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-content-secondary">
                    No tracked materials match the selected filters.
                  </td>
                </tr>
              ) : (
                filteredPrices.map((item) => {
                  const isStale = item.status === "stale";
                  const isUnavailable = item.status === "unavailable";
                  const isReview = item.status === "needs_review";

                  return (
                    <tr
                      key={item.id}
                      className={`hover:bg-slate-50/70 transition-colors ${
                        item.is_preferred ? "bg-accent-blue/15" : ""
                      }`}
                    >
                      {/* Material & Brand */}
                      <td className="py-3 px-4">
                        <div className="flex items-start gap-2">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                              item.material_type === "PLA"
                                ? "bg-sky-100 text-sky-800"
                                : item.material_type === "PETG"
                                ? "bg-emerald-100 text-emerald-800"
                                : item.material_type === "ABS"
                                ? "bg-amber-100 text-amber-800"
                                : item.material_type === "TPU"
                                ? "bg-purple-100 text-purple-800"
                                : item.material_type === "Nylon"
                                ? "bg-indigo-100 text-indigo-800"
                                : item.material_type === "Resin"
                                ? "bg-rose-100 text-rose-800"
                                : "bg-slate-100 text-slate-800"
                            }`}
                          >
                            {item.material_type}
                          </span>
                          <div>
                            <span className="font-bold text-content-primary block leading-tight">
                              {item.material_name}
                            </span>
                            <span className="text-[11px] text-content-secondary">
                              Brand: {item.material_brand}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Supplier & Link */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-1.5">
                          <span className="font-medium text-content-primary">
                            {item.supplier_name}
                          </span>
                          <a
                            href={item.product_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-primary hover:text-primary-hover transition-colors"
                            title="Verify original supplier product listing"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        </div>
                        <span className="text-[10px] text-content-secondary block">
                          Checked: {new Date(item.last_checked_at).toLocaleDateString([], { month: "short", day: "numeric" })}
                        </span>
                      </td>

                      {/* Spool Weight */}
                      <td className="py-3 px-4 text-center font-mono">
                        {item.spool_weight_grams}g
                      </td>

                      {/* Listed Price & Delivery */}
                      <td className="py-3 px-4 text-right">
                        <div className="font-bold text-content-primary">
                          ₹{item.listed_price_inr.toLocaleString("en-IN")}
                        </div>
                        <div className="text-[10px] text-content-secondary">
                          {item.delivery_charge_inr > 0
                            ? `+₹${item.delivery_charge_inr} delivery`
                            : "Free delivery"}
                        </div>
                      </td>

                      {/* Cost per Gram */}
                      <td className="py-3 px-4 text-right">
                        <span className="font-extrabold text-content-primary font-mono text-[13px]">
                          ₹{item.cost_per_gram.toFixed(3)}
                        </span>
                        <span className="text-[10px] text-content-secondary block">/ gram</span>
                      </td>

                      {/* Price Change % */}
                      <td className="py-3 px-4 text-center">
                        {item.price_change_percent < 0 ? (
                          <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded text-[10px] font-bold bg-[#DDF3E7] text-[#1e5631]">
                            <ArrowDownRight className="w-3 h-3" />
                            {Math.abs(item.price_change_percent).toFixed(1)}%
                          </span>
                        ) : item.price_change_percent > 0 ? (
                          <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded text-[10px] font-bold bg-rose-100 text-rose-800">
                            <ArrowUpRight className="w-3 h-3" />
                            +{item.price_change_percent.toFixed(1)}%
                          </span>
                        ) : (
                          <span className="text-[11px] text-content-secondary font-mono">0.0%</span>
                        )}
                      </td>

                      {/* Status */}
                      <td className="py-3 px-4 text-center">
                        {isUnavailable ? (
                          <span
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-100 text-red-800"
                            title={item.last_error || "Supplier source unavailable"}
                          >
                            <XCircle className="w-3 h-3" />
                            Unavailable
                          </span>
                        ) : isStale ? (
                          <span
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800"
                            title="Price is older than 7 days without refresh"
                          >
                            <AlertTriangle className="w-3 h-3" />
                            Stale (&gt;7d)
                          </span>
                        ) : isReview ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-100 text-purple-800">
                            <HelpCircle className="w-3 h-3" />
                            Needs Review
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#DDF3E7] text-[#1e5631]">
                            <CheckCircle2 className="w-3 h-3" />
                            Current
                          </span>
                        )}
                      </td>

                      {/* Quotation Role */}
                      <td className="py-3 px-4 text-center">
                        <div className="flex flex-col items-center gap-1">
                          {item.is_preferred && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-100 text-amber-800 border border-amber-300">
                              <Star className="w-3 h-3 fill-amber-500 text-amber-600" />
                              Preferred
                            </span>
                          )}
                          {item.is_approved ? (
                            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#1e5631]">
                              <Check className="w-3 h-3" />
                              Approved (₹{item.approved_cost_per_gram || item.cost_per_gram}/g)
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-content-secondary">
                              Pending Approval
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Actions */}
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Approve / Reject */}
                          {!item.is_approved ? (
                            <button
                              onClick={() => handleApprove(item)}
                              className="p-1.5 rounded-lg border border-border bg-surface hover:bg-[#DDF3E7] text-[#1e5631] transition-colors"
                              title="Approve price for quotation costing"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                          ) : (
                            <button
                              onClick={() => handleReject(item)}
                              className="p-1.5 rounded-lg border border-border bg-surface hover:bg-rose-50 text-rose-600 transition-colors"
                              title="Flag price for review / reject"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {/* Set Preferred */}
                          {!item.is_preferred && (
                            <button
                              onClick={() => handleSetPreferred(item)}
                              className="p-1.5 rounded-lg border border-border bg-surface hover:bg-amber-50 text-amber-600 transition-colors"
                              title="Set as preferred benchmark supplier for this polymer"
                            >
                              <Star className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {/* Correct Price */}
                          <button
                            onClick={() => openCorrectModal(item)}
                            className="p-1.5 rounded-lg border border-border bg-surface hover:bg-slate-100 text-content-primary transition-colors"
                            title="Manually correct inaccurate price"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>

                          {/* View History */}
                          <button
                            onClick={() => openHistoryModal(item)}
                            className="p-1.5 rounded-lg border border-border bg-surface hover:bg-slate-100 text-content-secondary hover:text-content-primary transition-colors"
                            title="View chronological price audit history"
                          >
                            <History className="w-3.5 h-3.5" />
                          </button>

                          {/* Delete */}
                          <button
                            onClick={() => handleDelete(item)}
                            className="p-1.5 rounded-lg border border-border bg-surface hover:bg-red-50 text-red-500 transition-colors"
                            title="Delete tracked supplier"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL: MANUAL PRICE CORRECTION */}
      {isCorrectModalOpen && activeItem && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-surface rounded-2xl border border-border shadow-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <div>
                <h3 className="text-base font-bold text-content-primary">Correct Material Market Price</h3>
                <p className="text-xs text-content-secondary">
                  {activeItem.material_name} ({activeItem.supplier_name})
                </p>
              </div>
              <button
                onClick={() => setIsCorrectModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-content-secondary"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCorrectSubmit} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-content-primary mb-1">
                  Listed Price in INR (₹)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  value={correctPriceValue}
                  onChange={(e) => setCorrectPriceValue(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-border bg-[#FAFBFD] focus:outline-none focus:border-primary text-sm font-semibold"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-content-primary mb-1">
                    Spool Weight (grams)
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={correctWeightValue}
                    onChange={(e) => setCorrectWeightValue(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-border bg-[#FAFBFD] focus:outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-content-primary mb-1">
                    Delivery Charge (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={correctDeliveryValue}
                    onChange={(e) => setCorrectDeliveryValue(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-border bg-[#FAFBFD] focus:outline-none focus:border-primary"
                  />
                </div>
              </div>

              {/* Calculated Cost Per Gram preview */}
              <div className="p-3 rounded-xl bg-accent-blue/20 border border-accent-blue flex items-center justify-between">
                <span className="font-semibold text-primary">New Cost Per Gram:</span>
                <span className="font-extrabold font-mono text-sm text-primary">
                  ₹
                  {parseFloat(correctPriceValue) && parseFloat(correctWeightValue)
                    ? (parseFloat(correctPriceValue) / parseFloat(correctWeightValue)).toFixed(3)
                    : "0.000"}
                  /g
                </span>
              </div>

              <div>
                <label className="block font-semibold text-content-primary mb-1">
                  Correction Note / Reason
                </label>
                <textarea
                  rows={2}
                  placeholder="e.g. Supplier promo code applied, or web scraper grabbed bundle price"
                  value={correctNotes}
                  onChange={(e) => setCorrectNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-border bg-[#FAFBFD] focus:outline-none focus:border-primary"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
                <button
                  type="button"
                  onClick={() => setIsCorrectModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-border text-content-secondary hover:bg-slate-50 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={correctSubmitting}
                  className="px-4 py-2 rounded-xl bg-primary text-white font-semibold hover:bg-primary-hover disabled:opacity-60"
                >
                  {correctSubmitting ? "Saving..." : "Save Correction"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: ADD TRACKED SUPPLIER */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-surface rounded-2xl border border-border shadow-2xl max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <div>
                <h3 className="text-base font-bold text-content-primary">Add Tracked Material / Supplier</h3>
                <p className="text-xs text-content-secondary">
                  Monitor an Indian 3D printing supplier or add custom polymer benchmarks
                </p>
              </div>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-content-secondary"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddSubmit} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-content-primary mb-1">
                    Polymer Type
                  </label>
                  <select
                    value={addMaterialType}
                    onChange={(e) => setAddMaterialType(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-border bg-[#FAFBFD] focus:outline-none focus:border-primary font-medium"
                  >
                    <option value="PLA">PLA</option>
                    <option value="PETG">PETG</option>
                    <option value="ABS">ABS</option>
                    <option value="ASA">ASA</option>
                    <option value="TPU">TPU</option>
                    <option value="Nylon">Nylon</option>
                    <option value="Resin">Resin</option>
                    <option value="PC">Polycarbonate (PC)</option>
                    <option value="Carbon Fiber">Carbon Fiber Filled</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-content-primary mb-1">
                    Brand Name
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Numakers, WOL3D, eSUN"
                    value={addMaterialBrand}
                    onChange={(e) => setAddMaterialBrand(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-border bg-[#FAFBFD] focus:outline-none focus:border-primary"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-content-primary mb-1">
                  Material Name / Label
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Numakers Ultra-Matte PLA"
                  value={addMaterialName}
                  onChange={(e) => setAddMaterialName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-border bg-[#FAFBFD] focus:outline-none focus:border-primary"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-content-primary mb-1">
                    Supplier Name
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Numakers Polymers India"
                    value={addSupplierName}
                    onChange={(e) => setAddSupplierName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-border bg-[#FAFBFD] focus:outline-none focus:border-primary"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-content-primary mb-1">
                    Spool Weight (grams)
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={addSpoolWeight}
                    onChange={(e) => setAddSpoolWeight(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-border bg-[#FAFBFD] focus:outline-none focus:border-primary font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-content-primary mb-1">
                  Product URL (Verified Storefront Link)
                </label>
                <input
                  type="url"
                  required
                  placeholder="https://..."
                  value={addProductUrl}
                  onChange={(e) => setProductUrl(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-border bg-[#FAFBFD] focus:outline-none focus:border-primary"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-content-primary mb-1">
                    Listed Price (₹ INR)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    placeholder="799"
                    value={addListedPrice}
                    onChange={(e) => setAddListedPrice(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-border bg-[#FAFBFD] focus:outline-none focus:border-primary font-bold"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-content-primary mb-1">
                    Delivery Charge (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    placeholder="0"
                    value={addDeliveryCharge}
                    onChange={(e) => setAddDeliveryCharge(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-border bg-[#FAFBFD] focus:outline-none focus:border-primary"
                  />
                </div>
              </div>

              <div className="space-y-2 pt-1">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={addIsPreferred}
                    onChange={(e) => setAddIsPreferred(e.target.checked)}
                    className="rounded border-border text-primary focus:ring-0"
                  />
                  <span className="font-semibold text-content-primary">
                    Set as preferred supplier for {addMaterialType} quotations
                  </span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={addAutoApprove}
                    onChange={(e) => setAddAutoApprove(e.target.checked)}
                    className="rounded border-border text-primary focus:ring-0"
                  />
                  <span className="font-semibold text-content-primary">
                    Approve immediately for dynamic quotation calculations
                  </span>
                </label>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-border">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-border text-content-secondary hover:bg-slate-50 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={addSubmitting}
                  className="px-4 py-2 rounded-xl bg-primary text-white font-semibold hover:bg-primary-hover disabled:opacity-60"
                >
                  {addSubmitting ? "Adding..." : "Add Supplier"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: AUDIT PRICE HISTORY LOG */}
      {isHistoryModalOpen && activeItem && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-surface rounded-2xl border border-border shadow-2xl max-w-xl w-full p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <div>
                <h3 className="text-base font-bold text-content-primary">Historical Price Log</h3>
                <p className="text-xs text-content-secondary">
                  {activeItem.material_name} · {activeItem.supplier_name}
                </p>
              </div>
              <button
                onClick={() => setIsHistoryModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-content-secondary"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {historyLoading ? (
              <div className="py-8 text-center text-xs text-content-secondary">
                <RefreshCw className="w-4 h-4 animate-spin text-primary mx-auto mb-2" />
                Loading price history...
              </div>
            ) : historyList.length === 0 ? (
              <div className="py-8 text-center text-xs text-content-secondary">
                No history entries recorded yet for this item.
              </div>
            ) : (
              <div className="max-h-80 overflow-y-auto space-y-2.5 pr-1">
                {historyList.map((entry) => (
                  <div
                    key={entry.id}
                    className="p-3 rounded-xl border border-border bg-[#FAFBFD] space-y-1 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-content-primary">
                        ₹{entry.listed_price_inr.toLocaleString("en-IN")}{" "}
                        <span className="text-[11px] font-normal text-content-secondary font-mono">
                          (₹{entry.cost_per_gram.toFixed(3)}/g)
                        </span>
                      </span>
                      <span className="text-[10px] text-content-secondary">
                        {new Date(entry.created_at).toLocaleString([], {
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          entry.change_type === "approved"
                            ? "bg-[#DDF3E7] text-[#1e5631]"
                            : entry.change_type === "admin_correction"
                            ? "bg-purple-100 text-purple-800"
                            : entry.change_type === "rejected"
                            ? "bg-rose-100 text-rose-800"
                            : "bg-sky-100 text-sky-800"
                        }`}
                      >
                        {entry.change_type.replace("_", " ").toUpperCase()}
                      </span>
                      {entry.price_change_percent !== 0 && (
                        <span className="text-[10px] text-content-secondary font-mono">
                          Change: {entry.price_change_percent > 0 ? "+" : ""}
                          {entry.price_change_percent.toFixed(1)}%
                        </span>
                      )}
                      <span className="text-[10px] text-content-secondary">
                        By: {entry.recorded_by || "System"}
                      </span>
                    </div>

                    {entry.notes && (
                      <p className="text-[11px] text-content-secondary italic pt-0.5">
                        "{entry.notes}"
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}

            <div className="flex justify-end pt-2 border-t border-border">
              <button
                onClick={() => setIsHistoryModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-primary text-white text-xs font-semibold hover:bg-primary-hover"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

