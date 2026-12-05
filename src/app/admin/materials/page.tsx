"use client";

import React, { useEffect, useState } from "react";
import { Material, MaterialPurchase } from "@/types/database";
import {
  Plus,
  Edit2,
  Trash2,
  Package,
  Layers,
  Scale,
  IndianRupee,
  AlertTriangle,
  History,
  X,
  CheckCircle2,
  RefreshCw,
  ShoppingCart,
  Check,
  Building,
  Tag,
} from "lucide-react";

export default function AdminMaterialsPage() {
  const [materials, setMaterials] = useState<Material[]>([]);
  const [purchases, setPurchases] = useState<MaterialPurchase[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"inventory" | "purchases">("inventory");
  const [message, setMessage] = useState<{ text: string; type: "success" | "error" } | null>(null);

  // Modals state
  const [isAddMaterialModal, setIsAddMaterialModal] = useState(false);
  const [isEditMaterialModal, setIsEditMaterialModal] = useState(false);
  const [editingMaterial, setEditingMaterial] = useState<Material | null>(null);
  const [isPurchaseModal, setIsPurchaseModal] = useState(false);
  const [selectedMaterialForPurchase, setSelectedMaterialForPurchase] = useState<Material | null>(null);

  // Form state for Material Add/Edit
  const [name, setName] = useState("");
  const [type, setType] = useState("PLA");
  const [brand, setBrand] = useState("Numakers");
  const [color, setColor] = useState("Polar White");
  const [purchasePrice, setPurchasePrice] = useState("799");
  const [spoolWeightGrams, setSpoolWeightGrams] = useState("1000");
  const [currentStock, setCurrentStock] = useState("1000");
  const [minThreshold, setMinThreshold] = useState("200");
  const [supplierName, setSupplierName] = useState("Numakers Polymers India");
  const [notes, setNotes] = useState("");

  // Purchase Spool form state
  const [purchaseSupplier, setPurchaseSupplier] = useState("");
  const [purchaseBrand, setPurchaseBrand] = useState("");
  const [purchaseCost, setPurchaseCost] = useState("");
  const [purchaseWeight, setPurchaseWeight] = useState("1000");
  const [invoiceNumber, setInvoiceNumber] = useState("");
  const [purchaseNotes, setPurchaseNotes] = useState("");

  const fetchData = async () => {
    setLoading(true);
    try {
      const [matRes, purRes] = await Promise.all([
        fetch("/api/materials?all=true"),
        fetch("/api/materials/purchases"),
      ]);
      const matJson = await matRes.json();
      const purJson = await purRes.json();

      if (matJson.materials) setMaterials(matJson.materials);
      if (purJson.purchases) setPurchases(purJson.purchases);
    } catch (err) {
      console.error("Fetch materials error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const openAddModal = () => {
    setName("");
    setType("PLA");
    setBrand("Numakers");
    setColor("Polar White");
    setPurchasePrice("799");
    setSpoolWeightGrams("1000");
    setCurrentStock("1000");
    setMinThreshold("200");
    setSupplierName("Numakers Polymers India");
    setNotes("");
    setIsAddMaterialModal(true);
  };

  const openEditModal = (m: Material) => {
    setEditingMaterial(m);
    setName(m.name);
    setType(m.type);
    setBrand(m.brand || "VIFORGE");
    setColor(m.color);
    setPurchasePrice(String(m.purchase_price));
    setSpoolWeightGrams(String(m.spool_weight_grams));
    setCurrentStock(String(m.current_stock_grams));
    setMinThreshold(String(m.min_stock_threshold_grams));
    setSupplierName(m.supplier_name || "");
    setNotes(m.notes || "");
    setIsEditMaterialModal(true);
  };

  const handleCreateMaterial = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/materials", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          type: type.trim(),
          brand: brand.trim(),
          color: color.trim(),
          purchase_price: Number(purchasePrice),
          spool_weight_grams: Number(spoolWeightGrams),
          current_stock_grams: Number(currentStock),
          min_stock_threshold_grams: Number(minThreshold),
          supplier_name: supplierName.trim(),
          notes: notes.trim(),
        }),
      });

      const json = await res.json();
      if (res.ok) {
        setMessage({ text: `Material "${name}" created successfully.`, type: "success" });
        setIsAddMaterialModal(false);
        fetchData();
      } else {
        setMessage({ text: json.error || "Failed to create material", type: "error" });
      }
    } catch (err: any) {
      setMessage({ text: err.message || "Network error", type: "error" });
    }
  };

  const handleUpdateMaterial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMaterial) return;

    try {
      const res = await fetch(`/api/materials/${editingMaterial.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          type: type.trim(),
          brand: brand.trim(),
          color: color.trim(),
          purchase_price: Number(purchasePrice),
          spool_weight_grams: Number(spoolWeightGrams),
          current_stock_grams: Number(currentStock),
          min_stock_threshold_grams: Number(minThreshold),
          supplier_name: supplierName.trim(),
          notes: notes.trim(),
        }),
      });

      const json = await res.json();
      if (res.ok) {
        setMessage({ text: `Material "${name}" updated successfully.`, type: "success" });
        setIsEditMaterialModal(false);
        fetchData();
      } else {
        setMessage({ text: json.error || "Failed to update material", type: "error" });
      }
    } catch (err: any) {
      setMessage({ text: err.message || "Network error", type: "error" });
    }
  };

  const handleDeactivate = async (m: Material) => {
    const confirmDeactivate = window.confirm(
      `Are you sure you want to deactivate "${m.name}"? It will be marked inactive without breaking past order or quotation records.`
    );
    if (!confirmDeactivate) return;

    try {
      const res = await fetch(`/api/materials/${m.id}`, { method: "DELETE" });
      if (res.ok) {
        setMessage({ text: `Material "${m.name}" marked inactive.`, type: "success" });
        fetchData();
      } else {
        setMessage({ text: "Failed to deactivate material", type: "error" });
      }
    } catch (err) {
      setMessage({ text: "Network error", type: "error" });
    }
  };

  const handleLogPurchase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMaterialForPurchase) return;

    try {
      const res = await fetch("/api/materials/purchases", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          material_id: selectedMaterialForPurchase.id,
          supplier_name: purchaseSupplier.trim(),
          brand: purchaseBrand.trim(),
          purchase_price: Number(purchaseCost),
          weight_grams: Number(purchaseWeight),
          invoice_number: invoiceNumber.trim(),
          notes: purchaseNotes.trim(),
        }),
      });

      const json = await res.json();
      if (res.ok) {
        setMessage({
          text: `Logged purchase for ${selectedMaterialForPurchase.name}. Stock incremented by ${purchaseWeight}g.`,
          type: "success",
        });
        setIsPurchaseModal(false);
        fetchData();
      } else {
        setMessage({ text: json.error || "Failed to record purchase", type: "error" });
      }
    } catch (err: any) {
      setMessage({ text: err.message || "Network error", type: "error" });
    }
  };

  // Summary Metrics
  const activeMaterials = materials.filter((m) => m.is_active);
  const totalStockGrams = activeMaterials.reduce((acc, m) => acc + Number(m.current_stock_grams || 0), 0);
  const lowStockCount = activeMaterials.filter(
    (m) => Number(m.current_stock_grams || 0) <= Number(m.min_stock_threshold_grams || 200)
  ).length;
  const totalAssetValue = activeMaterials.reduce(
    (acc, m) => acc + Number(m.current_stock_grams || 0) * Number(m.cost_per_gram || 0),
    0
  );

  const previewCostPerGram =
    Number(purchasePrice) > 0 && Number(spoolWeightGrams) > 0
      ? (Number(purchasePrice) / Number(spoolWeightGrams)).toFixed(4)
      : "0.0000";

  return (
    <div className="space-y-6">
      {/* Title & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-content-primary tracking-tight">
            Material Inventory & Spool Costing
          </h1>
          <p className="text-xs text-content-secondary mt-1">
            Track filament and resin stocks, record purchase invoices, and automatically compute cost per gram for production pricing.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={openAddModal}
            className="px-4 py-2.5 rounded-xl bg-primary text-white text-xs font-semibold hover:bg-primary-hover transition-colors shadow-soft flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Add New Material</span>
          </button>
        </div>
      </div>

      {message && (
        <div
          className={`p-3.5 rounded-xl text-xs font-semibold flex items-center justify-between ${
            message.type === "success"
              ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
              : "bg-rose-50 text-rose-800 border border-rose-200"
          }`}
        >
          <span>{message.text}</span>
          <button onClick={() => setMessage(null)} className="font-bold ml-2">
            ×
          </button>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-2xl bg-surface border border-border shadow-soft flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-content-secondary block">Total Active Polymer Stock</span>
            <span className="text-2xl font-extrabold text-content-primary mt-1 block">
              {(totalStockGrams / 1000).toFixed(2)} kg
            </span>
            <span className="text-[11px] text-content-secondary block mt-0.5">
              {totalStockGrams.toLocaleString("en-IN")} grams across {activeMaterials.length} spools
            </span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-accent-blue text-content-primary flex items-center justify-center">
            <Scale className="w-5 h-5" />
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-surface border border-border shadow-soft flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-content-secondary block">Material Inventory Asset Value</span>
            <span className="text-2xl font-extrabold text-content-primary mt-1 block">
              ₹{Math.round(totalAssetValue).toLocaleString("en-IN")}
            </span>
            <span className="text-[11px] text-content-secondary block mt-0.5">
              Derived from live spool purchase rates
            </span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-accent-mint text-emerald-800 flex items-center justify-center">
            <IndianRupee className="w-5 h-5 text-emerald-700" />
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-surface border border-border shadow-soft flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-content-secondary block">Low Stock Alerts</span>
            <span className="text-2xl font-extrabold text-content-primary mt-1 block">
              {lowStockCount} {lowStockCount === 1 ? "Material" : "Materials"}
            </span>
            <span className="text-[11px] text-content-secondary block mt-0.5">
              {lowStockCount > 0 ? "Spools below safety threshold" : "All polymers adequately stocked"}
            </span>
          </div>
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center ${
              lowStockCount > 0 ? "bg-amber-100 text-amber-800" : "bg-slate-100 text-content-secondary"
            }`}
          >
            <AlertTriangle className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-border pb-3">
        <button
          onClick={() => setActiveTab("inventory")}
          className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors flex items-center gap-2 ${
            activeTab === "inventory"
              ? "bg-primary text-white shadow-soft"
              : "text-content-secondary hover:text-content-primary hover:bg-slate-100"
          }`}
        >
          <Package className="w-4 h-4" />
          <span>Active Material Catalog ({materials.length})</span>
        </button>

        <button
          onClick={() => setActiveTab("purchases")}
          className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors flex items-center gap-2 ${
            activeTab === "purchases"
              ? "bg-primary text-white shadow-soft"
              : "text-content-secondary hover:text-content-primary hover:bg-slate-100"
          }`}
        >
          <History className="w-4 h-4" />
          <span>Purchase History & Invoices ({purchases.length})</span>
        </button>
      </div>

      {/* Tab 1: Materials Table */}
      {activeTab === "inventory" && (
        <div className="bg-surface rounded-2xl border border-border shadow-soft overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-border text-content-secondary font-bold uppercase tracking-wider text-[11px]">
                  <th className="py-3 px-4">Material & Brand</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Spool Purchase</th>
                  <th className="py-3 px-4">Cost / Gram</th>
                  <th className="py-3 px-4">Available Stock</th>
                  <th className="py-3 px-4">Supplier</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {materials.map((m) => {
                  const isLow = Number(m.current_stock_grams) <= Number(m.min_stock_threshold_grams);
                  const costPerGram = m.cost_per_gram || Number(m.purchase_price) / Number(m.spool_weight_grams);

                  return (
                    <tr
                      key={m.id}
                      className={`hover:bg-slate-50/70 transition-colors ${
                        !m.is_active ? "opacity-60 bg-slate-50/40" : ""
                      }`}
                    >
                      <td className="py-3.5 px-4">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-content-primary">{m.name}</span>
                            {!m.is_active && (
                              <span className="px-1.5 py-0.2 rounded bg-slate-200 text-slate-700 text-[9px] font-semibold">
                                Inactive
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 text-[11px] text-content-secondary mt-0.5">
                            <span className="font-medium text-slate-600">Brand: {m.brand || "VIFORGE"}</span>
                            <span>•</span>
                            <span>{m.color}</span>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <span className="px-2 py-0.5 rounded-md bg-accent-blue/50 text-content-primary font-semibold text-[11px]">
                          {m.type}
                        </span>
                      </td>

                      <td className="py-3.5 px-4">
                        <span className="font-semibold text-content-primary">
                          ₹{Number(m.purchase_price).toFixed(2)}
                        </span>
                        <span className="text-[11px] text-content-secondary block">
                          per {m.spool_weight_grams}g spool
                        </span>
                      </td>

                      <td className="py-3.5 px-4 font-mono font-bold text-primary">
                        ₹{Number(costPerGram).toFixed(4)} / g
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`font-semibold ${
                              isLow ? "text-rose-600 font-bold" : "text-content-primary"
                            }`}
                          >
                            {Number(m.current_stock_grams).toLocaleString("en-IN")}g
                          </span>
                          {isLow && (
                            <span className="px-1.5 py-0.5 rounded bg-rose-100 text-rose-800 text-[9px] font-bold">
                              LOW
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] text-content-secondary block">
                          Min threshold: {m.min_stock_threshold_grams}g
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-content-secondary">
                        {m.supplier_name || "—"}
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => {
                              setSelectedMaterialForPurchase(m);
                              setPurchaseSupplier(m.supplier_name || "");
                              setPurchaseBrand(m.brand || "VIFORGE");
                              setPurchaseCost(String(m.purchase_price));
                              setPurchaseWeight(String(m.spool_weight_grams));
                              setIsPurchaseModal(true);
                            }}
                            className="px-2.5 py-1.5 rounded-lg border border-border bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-content-primary transition-colors inline-flex items-center gap-1"
                            title="Record incoming spool batch"
                          >
                            <ShoppingCart className="w-3.5 h-3.5 text-primary" />
                            <span>Purchase</span>
                          </button>

                          <button
                            onClick={() => openEditModal(m)}
                            className="p-1.5 rounded-lg border border-border hover:bg-slate-100 text-content-secondary hover:text-content-primary transition-colors"
                            title="Edit material details"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>

                          {m.is_active && (
                            <button
                              onClick={() => handleDeactivate(m)}
                              className="p-1.5 rounded-lg border border-border hover:bg-rose-50 text-content-secondary hover:text-rose-600 transition-colors"
                              title="Deactivate material"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 2: Purchase History */}
      {activeTab === "purchases" && (
        <div className="bg-surface rounded-2xl border border-border shadow-soft overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-border text-content-secondary font-bold uppercase tracking-wider text-[11px]">
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Material & Brand</th>
                  <th className="py-3 px-4">Supplier</th>
                  <th className="py-3 px-4">Invoice #</th>
                  <th className="py-3 px-4">Weight Added</th>
                  <th className="py-3 px-4">Purchase Price</th>
                  <th className="py-3 px-4">Cost / Gram</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {purchases.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-content-secondary">
                      No purchase logs recorded yet. Use &ldquo;Purchase&rdquo; on any material to log incoming spools.
                    </td>
                  </tr>
                ) : (
                  purchases.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4 font-mono text-content-secondary">{p.purchase_date}</td>
                      <td className="py-3 px-4">
                        <span className="font-bold text-content-primary">{p.material?.name || "Material"}</span>
                        <span className="text-[10px] text-content-secondary block">
                          Brand: {p.brand || p.material?.brand || "VIFORGE"}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-content-primary">{p.supplier_name}</td>
                      <td className="py-3 px-4 font-mono text-content-secondary">{p.invoice_number || "—"}</td>
                      <td className="py-3 px-4 font-semibold text-emerald-700">+{p.weight_grams}g</td>
                      <td className="py-3 px-4 font-bold text-content-primary">
                        ₹{Number(p.purchase_price).toFixed(2)}
                      </td>
                      <td className="py-3 px-4 font-mono text-primary font-bold">
                        ₹{Number(p.cost_per_gram).toFixed(4)} / g
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal 1: Add New Material */}
      {isAddMaterialModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
          <div className="w-full max-w-lg bg-surface rounded-3xl border border-border shadow-2xl p-6 space-y-4 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <h3 className="text-base font-bold text-content-primary">Add New 3D Printing Material</h3>
              <button onClick={() => setIsAddMaterialModal(false)} className="text-content-secondary hover:text-content-primary">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateMaterial} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label className="text-xs font-semibold text-content-primary block mb-1">
                    Material Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. VIFORGE Tough PLA+"
                    className="w-full px-3.5 py-2 rounded-xl border border-border text-xs text-content-primary bg-background focus:outline-none focus:border-primary font-medium"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-content-primary block mb-1">
                    Polymer Type *
                  </label>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-border text-xs font-semibold text-content-primary bg-background focus:outline-none focus:border-primary"
                  >
                    <option value="PLA">PLA (Polylactic Acid)</option>
                    <option value="PLA+">PLA+ (Tough PLA)</option>
                    <option value="PETG">PETG (Glycol-modified)</option>
                    <option value="ABS">ABS (Engineering)</option>
                    <option value="TPU">TPU (Flexible 95A)</option>
                    <option value="Resin">UV Resin (8K Photopolymer)</option>
                    <option value="Silk PLA">Silk PLA (Lustre Finish)</option>
                    <option value="PVA">PVA (Water-Soluble Support)</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-semibold text-content-primary block mb-1">
                    Brand *
                  </label>
                  <input
                    type="text"
                    required
                    value={brand}
                    onChange={(e) => setBrand(e.target.value)}
                    placeholder="e.g. Numakers, eSUN, WOL3D"
                    className="w-full px-3.5 py-2 rounded-xl border border-border text-xs text-content-primary bg-background focus:outline-none focus:border-primary"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-content-primary block mb-1">
                    Filament Color *
                  </label>
                  <input
                    type="text"
                    required
                    value={color}
                    onChange={(e) => setColor(e.target.value)}
                    placeholder="e.g. Polar White, Matte Grey"
                    className="w-full px-3.5 py-2 rounded-xl border border-border text-xs text-content-primary bg-background focus:outline-none focus:border-primary"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-content-primary block mb-1">
                    Supplier Name
                  </label>
                  <input
                    type="text"
                    value={supplierName}
                    onChange={(e) => setSupplierName(e.target.value)}
                    placeholder="e.g. Numakers Polymers India"
                    className="w-full px-3.5 py-2 rounded-xl border border-border text-xs text-content-primary bg-background focus:outline-none focus:border-primary"
                  />
                </div>
              </div>

              {/* Price & Spool Size */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-semibold text-content-primary block mb-1">
                      Purchase Price in INR (₹) *
                    </label>
                    <input
                      type="number"
                      min="1"
                      step="0.01"
                      required
                      value={purchasePrice}
                      onChange={(e) => setPurchasePrice(e.target.value)}
                      className="w-full px-3 py-1.5 rounded-xl border border-border text-xs font-bold text-content-primary bg-background focus:outline-none focus:border-primary"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-semibold text-content-primary block mb-1">
                      Spool Weight (grams) *
                    </label>
                    <input
                      type="number"
                      min="1"
                      step="1"
                      required
                      value={spoolWeightGrams}
                      onChange={(e) => setSpoolWeightGrams(e.target.value)}
                      className="w-full px-3 py-1.5 rounded-xl border border-border text-xs font-bold text-content-primary bg-background focus:outline-none focus:border-primary"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1 border-t border-slate-200/80 text-xs">
                  <span className="text-content-secondary font-medium">Auto-Calculated Cost per Gram:</span>
                  <span className="font-mono font-extrabold text-primary text-sm">
                    ₹{previewCostPerGram} / gram
                  </span>
                </div>
              </div>

              {/* Initial Stock & Threshold */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-content-primary block mb-1">
                    Initial Stock (grams)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={currentStock}
                    onChange={(e) => setCurrentStock(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-border text-xs text-content-primary bg-background focus:outline-none focus:border-primary font-medium"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-content-primary block mb-1">
                    Low Stock Threshold (g)
                  </label>
                  <input
                    type="number"
                    min="10"
                    value={minThreshold}
                    onChange={(e) => setMinThreshold(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-border text-xs text-content-primary bg-background focus:outline-none focus:border-primary"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-content-primary block mb-1">
                  Notes / Technical Properties
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. Recommended nozzle temp 210°C, bed temp 60°C"
                  className="w-full px-3.5 py-1.5 rounded-xl border border-border text-xs text-content-primary bg-background focus:outline-none focus:border-primary"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddMaterialModal(false)}
                  className="px-4 py-2 rounded-xl border border-border text-xs font-semibold text-content-secondary hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-primary text-white text-xs font-semibold hover:bg-primary-hover shadow-soft flex items-center gap-1.5"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Create Material</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 2: Edit Material */}
      {isEditMaterialModal && editingMaterial && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
          <div className="w-full max-w-lg bg-surface rounded-3xl border border-border shadow-2xl p-6 space-y-4 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <h3 className="text-base font-bold text-content-primary">Edit Material: {editingMaterial.name}</h3>
              <button onClick={() => setIsEditMaterialModal(false)} className="text-content-secondary hover:text-content-primary">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUpdateMaterial} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label className="text-xs font-semibold text-content-primary block mb-1">
                    Material Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-border text-xs text-content-primary bg-background focus:outline-none focus:border-primary font-medium"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-content-primary block mb-1">
                    Polymer Type *
                  </label>
                  <input
                    type="text"
                    required
                    value={type}
                    onChange={(e) => setType(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-border text-xs text-content-primary bg-background focus:outline-none focus:border-primary font-medium"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-content-primary block mb-1">
                    Brand *
                  </label>
                  <input
                    type="text"
                    required
                    value={brand}
                    onChange={(e) => setBrand(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-border text-xs text-content-primary bg-background focus:outline-none focus:border-primary font-medium"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-content-primary block mb-1">
                    Filament Color *
                  </label>
                  <input
                    type="text"
                    required
                    value={color}
                    onChange={(e) => setColor(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-border text-xs text-content-primary bg-background focus:outline-none focus:border-primary font-medium"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-content-primary block mb-1">
                    Supplier Name
                  </label>
                  <input
                    type="text"
                    value={supplierName}
                    onChange={(e) => setSupplierName(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-border text-xs text-content-primary bg-background focus:outline-none focus:border-primary font-medium"
                  />
                </div>
              </div>

              {/* Price & Spool Size */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-semibold text-content-primary block mb-1">
                      Purchase Price in INR (₹) *
                    </label>
                    <input
                      type="number"
                      min="1"
                      step="0.01"
                      required
                      value={purchasePrice}
                      onChange={(e) => setPurchasePrice(e.target.value)}
                      className="w-full px-3 py-1.5 rounded-xl border border-border text-xs font-bold text-content-primary bg-background focus:outline-none focus:border-primary"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-semibold text-content-primary block mb-1">
                      Spool Weight (grams) *
                    </label>
                    <input
                      type="number"
                      min="1"
                      step="1"
                      required
                      value={spoolWeightGrams}
                      onChange={(e) => setSpoolWeightGrams(e.target.value)}
                      className="w-full px-3 py-1.5 rounded-xl border border-border text-xs font-bold text-content-primary bg-background focus:outline-none focus:border-primary"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1 border-t border-slate-200/80 text-xs">
                  <span className="text-content-secondary font-medium">Recomputed Cost per Gram:</span>
                  <span className="font-mono font-extrabold text-primary text-sm">
                    ₹{previewCostPerGram} / gram
                  </span>
                </div>
              </div>

              {/* Current Stock & Threshold */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-content-primary block mb-1">
                    Available Stock (grams)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={currentStock}
                    onChange={(e) => setCurrentStock(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-border text-xs text-content-primary bg-background focus:outline-none focus:border-primary font-medium"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-content-primary block mb-1">
                    Low Stock Threshold (g)
                  </label>
                  <input
                    type="number"
                    min="10"
                    value={minThreshold}
                    onChange={(e) => setMinThreshold(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-border text-xs text-content-primary bg-background focus:outline-none focus:border-primary"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-content-primary block mb-1">
                  Notes
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3.5 py-1.5 rounded-xl border border-border text-xs text-content-primary bg-background focus:outline-none focus:border-primary"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsEditMaterialModal(false)}
                  className="px-4 py-2 rounded-xl border border-border text-xs font-semibold text-content-secondary hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-primary text-white text-xs font-semibold hover:bg-primary-hover shadow-soft flex items-center gap-1.5"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Save Changes</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 3: Record Purchase */}
      {isPurchaseModal && selectedMaterialForPurchase && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs">
          <div className="w-full max-w-lg bg-surface rounded-3xl border border-border shadow-2xl p-6 space-y-4 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <div>
                <h3 className="text-base font-bold text-content-primary">Record Material Purchase Invoice</h3>
                <p className="text-xs text-content-secondary mt-0.5">
                  Adding new spool batch for <strong>{selectedMaterialForPurchase.name}</strong>
                </p>
              </div>
              <button onClick={() => setIsPurchaseModal(false)} className="text-content-secondary hover:text-content-primary">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleLogPurchase} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-content-primary block mb-1">
                    Supplier Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={purchaseSupplier}
                    onChange={(e) => setPurchaseSupplier(e.target.value)}
                    placeholder="e.g. Numakers Polymers"
                    className="w-full px-3.5 py-2 rounded-xl border border-border text-xs text-content-primary bg-background focus:outline-none focus:border-primary"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-content-primary block mb-1">
                    Brand
                  </label>
                  <input
                    type="text"
                    value={purchaseBrand}
                    onChange={(e) => setPurchaseBrand(e.target.value)}
                    placeholder="e.g. Numakers"
                    className="w-full px-3.5 py-2 rounded-xl border border-border text-xs text-content-primary bg-background focus:outline-none focus:border-primary"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-content-primary block mb-1">
                    Invoice / Order Number
                  </label>
                  <input
                    type="text"
                    value={invoiceNumber}
                    onChange={(e) => setInvoiceNumber(e.target.value)}
                    placeholder="e.g. INV-2026-4029"
                    className="w-full px-3.5 py-2 rounded-xl border border-border text-xs text-content-primary bg-background focus:outline-none focus:border-primary font-mono"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-content-primary block mb-1">
                    Spool Weight (grams) *
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={purchaseWeight}
                    onChange={(e) => setPurchaseWeight(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-border text-xs font-bold text-content-primary bg-background focus:outline-none focus:border-primary"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-content-primary block mb-1">
                  Total Purchase Amount in INR (₹) *
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2 text-xs font-bold text-content-secondary">₹</span>
                  <input
                    type="number"
                    min="1"
                    step="0.01"
                    required
                    value={purchaseCost}
                    onChange={(e) => setPurchaseCost(e.target.value)}
                    placeholder="799"
                    className="w-full pl-7 pr-3.5 py-2 rounded-xl border border-border text-xs font-bold text-content-primary bg-background focus:outline-none focus:border-primary"
                  />
                </div>
              </div>

              {/* Live Preview Projection */}
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs space-y-1.5">
                <div className="flex justify-between text-content-secondary">
                  <span>Batch Calculated Cost / Gram:</span>
                  <strong className="text-primary font-mono">
                    ₹
                    {Number(purchaseCost) > 0 && Number(purchaseWeight) > 0
                      ? (Number(purchaseCost) / Number(purchaseWeight)).toFixed(4)
                      : "0.0000"}{" "}
                    / g
                  </strong>
                </div>

                <div className="flex justify-between text-content-secondary">
                  <span>Current Inventory:</span>
                  <span className="font-semibold text-content-primary">
                    {Number(selectedMaterialForPurchase.current_stock_grams).toLocaleString("en-IN")} grams
                  </span>
                </div>

                <div className="flex justify-between text-emerald-800 font-bold border-t border-slate-200 pt-1">
                  <span>Projected Inventory Post-Purchase:</span>
                  <span>
                    {(
                      Number(selectedMaterialForPurchase.current_stock_grams) + Number(purchaseWeight || 0)
                    ).toLocaleString("en-IN")}{" "}
                    grams (+{purchaseWeight}g)
                  </span>
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-content-primary block mb-1">
                  Notes / Batch Lot #
                </label>
                <input
                  type="text"
                  value={purchaseNotes}
                  onChange={(e) => setPurchaseNotes(e.target.value)}
                  placeholder="e.g. Lot #2026B, sealed desiccated spool"
                  className="w-full px-3.5 py-1.5 rounded-xl border border-border text-xs text-content-primary bg-background focus:outline-none focus:border-primary"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsPurchaseModal(false)}
                  className="px-4 py-2 rounded-xl border border-border text-xs font-semibold text-content-secondary hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-primary text-white text-xs font-semibold hover:bg-primary-hover shadow-soft flex items-center gap-1.5"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Record & Increment Stock</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
