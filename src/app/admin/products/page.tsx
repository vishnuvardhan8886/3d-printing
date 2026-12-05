"use client";

import React, { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import { Product, Category, ProductApprovalChecklist } from "@/types/database";
import {
  Plus,
  Search,
  Filter,
  Edit2,
  Copy,
  Trash2,
  Eye,
  EyeOff,
  Star,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Box,
  ArrowUpDown,
  ExternalLink,
  ShieldCheck,
  Sparkles,
  Layers,
  CheckSquare,
  Square,
  X,
  ChevronDown,
  ChevronUp,
  Tag,
  Clock,
  Ruler,
  Scale,
} from "lucide-react";

export default function AdminProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [search, setSearch] = useState("");
  const [selectedCat, setSelectedCat] = useState("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "published" | "draft">("all");
  const [sortBy, setSortBy] = useState<"date-desc" | "date-asc" | "name" | "price-asc" | "price-desc">("date-desc");
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<{ text: string; type: "success" | "error" } | null>(null);

  // Approval Modal State
  const [selectedProductForApproval, setSelectedProductForApproval] = useState<Product | null>(null);
  const [approvalChecklistForm, setApprovalChecklistForm] = useState<ProductApprovalChecklist | null>(null);
  const [savingApproval, setSavingApproval] = useState(false);
  const [showCostBreakdown, setShowCostBreakdown] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [prodRes, catRes] = await Promise.all([
        fetch("/api/products?admin=true"),
        fetch("/api/categories?all=true"),
      ]);
      const prodJson = await prodRes.json();
      const catJson = await catRes.json();

      if (prodJson.products) setProducts(prodJson.products);
      if (catJson.categories) setCategories(catJson.categories);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const openApprovalModal = (product: Product) => {
    setSelectedProductForApproval(product);
    setApprovalChecklistForm(
      product.approval_checklist || {
        details_confirmed: true,
        real_photos_uploaded: Boolean(product.is_published),
        material_available: true,
        cost_calculation_valid: true,
        selling_price_approved: Boolean(product.is_published),
        delivery_production_correct: true,
        approval_notes: "",
      }
    );
    setShowCostBreakdown(false);
  };

  const handleChecklistToggle = (key: keyof ProductApprovalChecklist) => {
    if (!approvalChecklistForm) return;
    setApprovalChecklistForm({
      ...approvalChecklistForm,
      [key]: !approvalChecklistForm[key],
    });
  };

  const handleSaveApproval = async (shouldPublish: boolean) => {
    if (!selectedProductForApproval || !approvalChecklistForm) return;

    const isAllConfirmed =
      Boolean(approvalChecklistForm.details_confirmed) &&
      Boolean(approvalChecklistForm.real_photos_uploaded) &&
      Boolean(approvalChecklistForm.material_available) &&
      Boolean(approvalChecklistForm.cost_calculation_valid) &&
      Boolean(approvalChecklistForm.selling_price_approved) &&
      Boolean(approvalChecklistForm.delivery_production_correct);

    if (shouldPublish && !isAllConfirmed) {
      setMessage({
        text: "Cannot publish: All 6 checklist items must be confirmed before publishing to the storefront.",
        type: "error",
      });
      return;
    }

    setSavingApproval(true);
    try {
      const payload: any = {
        approval_checklist: {
          ...approvalChecklistForm,
          approved_by: isAllConfirmed ? "Studio Owner (Admin)" : null,
          approved_at: isAllConfirmed ? new Date().toISOString() : null,
        },
        is_published: shouldPublish,
      };

      const res = await fetch(`/api/products/${selectedProductForApproval.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to update approval checklist");
      }

      setProducts((prev) =>
        prev.map((p) => (p.id === selectedProductForApproval.id ? data.product : p))
      );

      setMessage({
        text: shouldPublish
          ? `"${selectedProductForApproval.name}" approved and published to public storefront!`
          : `Checklist progress saved for "${selectedProductForApproval.name}".`,
        type: "success",
      });

      setSelectedProductForApproval(null);
    } catch (err: any) {
      setMessage({ text: err.message || "Failed to save checklist", type: "error" });
    } finally {
      setSavingApproval(false);
    }
  };

  const handleTogglePublish = async (product: Product) => {
    if (!product.is_published) {
      // Draft product must be approved through the checklist
      openApprovalModal(product);
      return;
    }

    // If already published, unpublish back to draft
    try {
      const res = await fetch(`/api/products/${product.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_published: false }),
      });

      if (res.ok) {
        setProducts((prev) =>
          prev.map((p) => (p.id === product.id ? { ...p, is_published: false } : p))
        );
        setMessage({
          text: `"${product.name}" reverted to Draft (hidden from storefront).`,
          type: "success",
        });
      }
    } catch (err) {
      setMessage({ text: "Failed to update product status", type: "error" });
    }
  };

  const handleDuplicate = async (product: Product) => {
    try {
      const res = await fetch(`/api/products/${product.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "duplicate" }),
      });

      if (res.ok) {
        setMessage({ text: `Duplicated "${product.name}" as draft`, type: "success" });
        fetchData();
      } else {
        setMessage({ text: "Failed to duplicate product", type: "error" });
      }
    } catch (err) {
      setMessage({ text: "Failed to duplicate product", type: "error" });
    }
  };

  const handleDelete = async (product: Product) => {
    const confirmDelete = window.confirm(
      `Are you sure you want to remove "${product.name}"? If it has historical orders, it will be safely archived without corrupting past order records.`
    );
    if (!confirmDelete) return;

    try {
      const res = await fetch(`/api/products/${product.id}`, {
        method: "DELETE",
      });
      const json = await res.json();

      if (res.ok) {
        setMessage({ text: json.message || "Product deleted successfully", type: "success" });
        setProducts((prev) => prev.filter((p) => p.id !== product.id));
      } else {
        setMessage({ text: json.error || "Failed to delete product", type: "error" });
      }
    } catch (err) {
      setMessage({ text: "Failed to delete product", type: "error" });
    }
  };

  const filteredAndSorted = useMemo(() => {
    let list = products.filter((p) => {
      // Search
      const q = search.toLowerCase();
      const matchesSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.slug.toLowerCase().includes(q) ||
        p.material?.toLowerCase().includes(q);

      // Category
      const matchesCat =
        selectedCat === "all" ||
        p.category_id === selectedCat ||
        p.category?.slug === selectedCat ||
        p.category?.id === selectedCat;

      // Status
      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "published" && p.is_published) ||
        (statusFilter === "draft" && !p.is_published);

      return matchesSearch && matchesCat && matchesStatus;
    });

    // Sort by name, price, date
    switch (sortBy) {
      case "price-asc":
        return list.sort((a, b) => Number(a.price) - Number(b.price));
      case "price-desc":
        return list.sort((a, b) => Number(b.price) - Number(a.price));
      case "name":
        return list.sort((a, b) => a.name.localeCompare(b.name));
      case "date-asc":
        return list.sort(
          (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
        );
      case "date-desc":
      default:
        return list.sort(
          (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        );
    }
  }, [products, search, selectedCat, statusFilter, sortBy]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-content-primary tracking-tight">
            Product Management
          </h1>
          <p className="text-xs text-content-secondary mt-1">
            Dynamic reusable template: add, edit, duplicate, and publish unlimited 3D printed catalog products without editing code.
          </p>
        </div>

        <Link
          href="/admin/products/new"
          className="px-4 py-2.5 rounded-xl bg-primary text-white text-xs font-semibold hover:bg-primary-hover transition-colors shadow-soft flex items-center justify-center gap-1.5 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Product</span>
        </Link>
      </div>

      {/* Message notification */}
      {message && (
        <div
          className={`p-3.5 rounded-xl text-xs font-medium flex items-center justify-between ${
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

      {/* Filters Toolbar */}
      <div className="p-4 rounded-2xl bg-surface border border-border shadow-soft space-y-3">
        {/* Top filter row: Search, Category, Sort */}
        <div className="flex flex-col md:flex-row items-center justify-between gap-3">
          {/* Search */}
          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 text-content-secondary absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, slug, material..."
              className="w-full pl-9 pr-4 py-2 rounded-xl bg-background border border-border text-xs text-content-primary focus:outline-none focus:border-primary font-medium"
            />
          </div>

          <div className="w-full md:w-auto flex flex-wrap items-center gap-2">
            {/* Category Filter */}
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-semibold text-content-secondary hidden sm:inline">Category:</span>
              <select
                value={selectedCat}
                onChange={(e) => setSelectedCat(e.target.value)}
                className="px-3 py-2 rounded-xl border border-border bg-background text-xs font-semibold text-content-primary focus:outline-none focus:border-primary"
              >
                <option value="all">All Categories ({products.length})</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Sort Selector */}
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-semibold text-content-secondary hidden sm:inline">Sort:</span>
              <select
                value={sortBy}
                onChange={(e: any) => setSortBy(e.target.value)}
                className="px-3 py-2 rounded-xl border border-border bg-background text-xs font-semibold text-content-primary focus:outline-none focus:border-primary cursor-pointer"
              >
                <option value="date-desc">Date: Newest First</option>
                <option value="date-asc">Date: Oldest First</option>
                <option value="name">Name: A to Z</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
              </select>
            </div>

            <button
              onClick={fetchData}
              className="p-2 rounded-xl border border-border bg-background text-content-secondary hover:text-content-primary"
              title="Refresh list"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            </button>
          </div>
        </div>

        {/* Bottom filter row: Status Pills (All, Published, Draft) */}
        <div className="pt-2 border-t border-border flex items-center justify-between text-xs">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setStatusFilter("all")}
              className={`px-3 py-1 rounded-lg font-semibold transition-colors ${
                statusFilter === "all"
                  ? "bg-slate-900 text-white shadow-xs"
                  : "bg-slate-100 text-content-secondary hover:text-content-primary"
              }`}
            >
              All ({products.length})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter("published")}
              className={`px-3 py-1 rounded-lg font-semibold transition-colors ${
                statusFilter === "published"
                  ? "bg-emerald-600 text-white shadow-xs"
                  : "bg-slate-100 text-content-secondary hover:text-content-primary"
              }`}
            >
              Published ({products.filter((p) => p.is_published).length})
            </button>
            <button
              type="button"
              onClick={() => setStatusFilter("draft")}
              className={`px-3 py-1 rounded-lg font-semibold transition-colors ${
                statusFilter === "draft"
                  ? "bg-amber-600 text-white shadow-xs"
                  : "bg-slate-100 text-content-secondary hover:text-content-primary"
              }`}
            >
              Drafts ({products.filter((p) => !p.is_published).length})
            </button>
          </div>

          <span className="text-content-secondary text-[11px]">
            Showing <strong className="text-content-primary">{filteredAndSorted.length}</strong> items
          </span>
        </div>
      </div>

      {/* Products Table */}
      <div className="bg-surface rounded-2xl border border-border shadow-soft overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-border text-content-secondary font-bold uppercase tracking-wider text-[11px]">
                <th className="py-3 px-4">Product</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Material</th>
                <th className="py-3 px-4">Price (INR)</th>
                <th className="py-3 px-4">Stock</th>
                <th className="py-3 px-4">Approval Checklist</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-content-secondary">
                    Loading products...
                  </td>
                </tr>
              ) : filteredAndSorted.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-content-secondary">
                    No products found matching filters.
                  </td>
                </tr>
              ) : (
                filteredAndSorted.map((prod) => {
                  const primaryImg =
                    prod.images?.find((i) => i.is_primary)?.image_url ||
                    prod.images?.[0]?.image_url ||
                    "https://images.unsplash.com/photo-1579783902614-a3fb3927b675?auto=format&fit=crop&w=800&q=80";

                  return (
                    <tr key={prod.id} className="hover:bg-slate-50/70 transition-colors">
                      {/* Product image & name */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl overflow-hidden bg-slate-100 border border-border shrink-0">
                            <img
                              src={primaryImg}
                              alt={prod.name}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div>
                            <div className="font-bold text-content-primary flex items-center gap-1.5">
                              <span>{prod.name}</span>
                              {prod.is_featured && (
                                <span title="Featured">
                                  <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
                                </span>
                              )}
                            </div>
                            <span className="text-[11px] text-content-secondary font-mono">
                              /products/{prod.slug}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Category */}
                      <td className="py-3.5 px-4 font-medium text-content-secondary">
                        {prod.category?.name || "General"}
                      </td>

                      {/* Material */}
                      <td className="py-3.5 px-4">
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-content-primary text-[11px] font-medium">
                          {prod.material}
                        </span>
                      </td>

                      {/* Price */}
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-content-primary">
                          ₹{Number(prod.price).toLocaleString("en-IN")}
                        </div>
                        {prod.discount_price && (
                          <div className="text-[10px] text-content-secondary line-through">
                            ₹{Number(prod.discount_price).toLocaleString("en-IN")}
                          </div>
                        )}
                      </td>

                      {/* Stock */}
                      <td className="py-3.5 px-4">
                        {prod.is_made_to_order ? (
                          <span className="px-2 py-0.5 rounded-full bg-accent-lavender text-purple-900 text-[10px] font-semibold">
                            Made to Order
                          </span>
                        ) : (
                          <span
                            className={`font-semibold text-xs ${
                              prod.stock_quantity < 5 ? "text-amber-600" : "text-emerald-700"
                            }`}
                          >
                            {prod.stock_quantity} in stock
                          </span>
                        )}
                      </td>

                      {/* Approval Checklist Readiness */}
                      <td className="py-3.5 px-4">
                        {(() => {
                          const chk = prod.approval_checklist;
                          const checksCount = chk
                            ? [
                                chk.details_confirmed,
                                chk.real_photos_uploaded,
                                chk.material_available,
                                chk.cost_calculation_valid,
                                chk.selling_price_approved,
                                chk.delivery_production_correct,
                              ].filter(Boolean).length
                            : prod.is_published
                            ? 6
                            : 4;

                          const isAll = checksCount === 6;

                          return (
                            <button
                              type="button"
                              onClick={() => openApprovalModal(prod)}
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border transition-colors cursor-pointer ${
                                isAll
                                  ? "bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100"
                                  : checksCount >= 4
                                  ? "bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100"
                                  : "bg-rose-50 text-rose-800 border-rose-200 hover:bg-rose-100"
                              }`}
                              title="Click to view 6-point launch approval checklist"
                            >
                              <ShieldCheck className="w-3 h-3 shrink-0" />
                              <span>{checksCount}/6 Verified</span>
                            </button>
                          );
                        })()}
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-4">
                        <button
                          type="button"
                          onClick={() => handleTogglePublish(prod)}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold transition-colors cursor-pointer ${
                            prod.is_published
                              ? "bg-accent-mint text-emerald-900 hover:bg-emerald-100"
                              : "bg-slate-100 text-content-secondary hover:bg-slate-200"
                          }`}
                          title="Click to toggle publish status"
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              prod.is_published ? "bg-emerald-600" : "bg-slate-400"
                            }`}
                          />
                          <span>{prod.is_published ? "Published" : "Draft"}</span>
                        </button>
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Live view button */}
                          <Link
                            href={`/products/${prod.slug}`}
                            target="_blank"
                            className="p-1.5 rounded-lg border border-border text-content-secondary hover:text-content-primary hover:bg-slate-100"
                            title="View on public storefront"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </Link>

                          {/* Edit button */}
                          <Link
                            href={`/admin/products/${prod.id}/edit`}
                            className="p-1.5 rounded-lg border border-border text-content-secondary hover:text-content-primary hover:bg-slate-100"
                            title="Edit product"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </Link>

                          {/* Duplicate button */}
                          <button
                            type="button"
                            onClick={() => handleDuplicate(prod)}
                            className="p-1.5 rounded-lg border border-border text-content-secondary hover:text-content-primary hover:bg-slate-100"
                            title="Duplicate product as draft"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>

                          {/* Safe delete button */}
                          <button
                            type="button"
                            onClick={() => handleDelete(prod)}
                            className="p-1.5 rounded-lg border border-border text-content-secondary hover:text-rose-600 hover:bg-rose-50"
                            title="Delete / archive product"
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

      {/* PRODUCT APPROVAL & LAUNCH REVIEW MODAL */}
      {selectedProductForApproval && approvalChecklistForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-surface rounded-3xl border border-border shadow-2xl max-w-4xl w-full max-h-[92vh] flex flex-col overflow-hidden">
            {/* Modal Header */}
            <div className="p-6 border-b border-border flex items-center justify-between bg-slate-50/50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-base font-extrabold text-content-primary">
                      Product Launch Approval Review
                    </h2>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        selectedProductForApproval.is_published
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {selectedProductForApproval.is_published ? "Published" : "Draft"}
                    </span>
                  </div>
                  <p className="text-xs text-content-secondary mt-0.5">
                    {selectedProductForApproval.name} • /products/{selectedProductForApproval.slug}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedProductForApproval(null)}
                className="p-2 rounded-xl text-content-secondary hover:text-content-primary hover:bg-slate-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body: 2 Columns */}
            <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 md:grid-cols-12 gap-6">
              {/* Left Column: Product Specifications & Cost Breakdown (6 cols) */}
              <div className="md:col-span-6 space-y-4">
                {/* Images Preview */}
                <div className="p-4 rounded-2xl bg-slate-50 border border-border space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-content-primary">Product Photographs</span>
                    <span className="text-[11px] text-content-secondary">
                      {selectedProductForApproval.images?.length || 1} view(s)
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    {(selectedProductForApproval.images || [
                      {
                        image_url:
                          "https://images.unsplash.com/photo-1579783902614-a3fb3927b675?auto=format&fit=crop&w=800&q=80",
                        image_type: "concept_illustration",
                        is_illustration: true,
                        alt_text: selectedProductForApproval.name,
                      },
                    ]).map((img, idx) => (
                      <div
                        key={idx}
                        className="relative aspect-square rounded-xl overflow-hidden border border-border bg-white"
                      >
                        <img
                          src={img.image_url}
                          alt={img.alt_text || selectedProductForApproval.name}
                          className="w-full h-full object-cover"
                        />
                        <span
                          className={`absolute bottom-1 left-1 px-1.5 py-0.5 rounded text-[8px] font-bold ${
                            img.image_type === "studio_photo" || !img.is_illustration
                              ? "bg-emerald-600 text-white"
                              : "bg-slate-900/80 text-white"
                          }`}
                        >
                          {img.image_type === "studio_photo" || !img.is_illustration
                            ? "Studio Photo"
                            : "Illustration"}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Technical Specifications */}
                <div className="p-4 rounded-2xl bg-slate-50 border border-border space-y-2.5 text-xs">
                  <span className="font-bold text-content-primary block">Physical Specifications</span>

                  <div className="grid grid-cols-2 gap-2 text-content-secondary">
                    <div>
                      <span className="text-[10px] uppercase font-semibold text-content-secondary/70 block">Dimensions</span>
                      <strong className="text-content-primary font-mono">
                        {selectedProductForApproval.length_mm && selectedProductForApproval.width_mm && selectedProductForApproval.height_mm
                          ? `${selectedProductForApproval.length_mm} × ${selectedProductForApproval.width_mm} × ${selectedProductForApproval.height_mm} mm`
                          : selectedProductForApproval.dimensions || "N/A"}
                      </strong>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-semibold text-content-secondary/70 block">Net Mass</span>
                      <strong className="text-content-primary font-mono">
                        {selectedProductForApproval.weight_grams ? `${selectedProductForApproval.weight_grams} g` : "110 g"}
                      </strong>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-semibold text-content-secondary/70 block">Material</span>
                      <strong className="text-content-primary">{selectedProductForApproval.material}</strong>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase font-semibold text-content-secondary/70 block">Print Duration</span>
                      <strong className="text-content-primary font-mono">
                        ~{selectedProductForApproval.estimated_print_time_hours || 3.5} hrs
                      </strong>
                    </div>
                  </div>

                  <div>
                    <span className="text-[10px] uppercase font-semibold text-content-secondary/70 block mb-1">Colorways</span>
                    <div className="flex flex-wrap gap-1">
                      {(selectedProductForApproval.colors || ["Alabaster White", "Slate Grey"]).map((c) => (
                        <span key={c} className="px-2 py-0.5 rounded bg-white border border-border text-[10px] font-medium">
                          {c}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* 13-Component Costing Breakdown Accordion */}
                <div className="p-4 rounded-2xl bg-slate-50 border border-border space-y-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-xs font-bold text-content-primary block">
                        Cost Model & Selling Price
                      </span>
                      <span className="text-[10px] text-content-secondary">
                        Suggested: ₹{selectedProductForApproval.suggested_price || Math.round(Number(selectedProductForApproval.price) * 0.95)} • Current: ₹{selectedProductForApproval.price}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowCostBreakdown(!showCostBreakdown)}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:underline"
                    >
                      <span>{showCostBreakdown ? "Hide Details" : "View 13-Point Model"}</span>
                      {showCostBreakdown ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    </button>
                  </div>

                  {showCostBreakdown && selectedProductForApproval.cost_profile && (
                    <div className="mt-3 pt-3 border-t border-border text-[11px] space-y-1 text-content-secondary font-mono">
                      <div className="flex justify-between">
                        <span>1. Material Cost ({selectedProductForApproval.cost_profile.effective_material_grams}g)</span>
                        <strong className="text-content-primary">₹{selectedProductForApproval.cost_profile.material_cost_snapshot}</strong>
                      </div>
                      <div className="flex justify-between">
                        <span>2. Wastage Allowance</span>
                        <strong className="text-content-primary">{selectedProductForApproval.cost_profile.wastage_percent}%</strong>
                      </div>
                      <div className="flex justify-between">
                        <span>3. Electricity Cost</span>
                        <strong className="text-content-primary">₹{selectedProductForApproval.cost_profile.electricity_cost}</strong>
                      </div>
                      <div className="flex justify-between">
                        <span>4. Machine Depreciation</span>
                        <strong className="text-content-primary">₹{selectedProductForApproval.cost_profile.machine_depreciation_cost}</strong>
                      </div>
                      <div className="flex justify-between">
                        <span>5. Maintenance Reserve</span>
                        <strong className="text-content-primary">₹{selectedProductForApproval.cost_profile.maintenance_cost}</strong>
                      </div>
                      <div className="flex justify-between">
                        <span>6. Technician Labour</span>
                        <strong className="text-content-primary">₹{selectedProductForApproval.cost_profile.labour_cost}</strong>
                      </div>
                      <div className="flex justify-between">
                        <span>7. Surface Finishing</span>
                        <strong className="text-content-primary">₹{selectedProductForApproval.cost_profile.finishing_cost}</strong>
                      </div>
                      <div className="flex justify-between">
                        <span>8. Packaging Box & Wrap</span>
                        <strong className="text-content-primary">₹{selectedProductForApproval.cost_profile.packaging_cost}</strong>
                      </div>
                      <div className="flex justify-between">
                        <span>9. Failed-Print Risk Buffer</span>
                        <strong className="text-content-primary">₹{selectedProductForApproval.cost_profile.failed_print_allowance}</strong>
                      </div>
                      <div className="flex justify-between">
                        <span>10. Design & Setup Prep</span>
                        <strong className="text-content-primary">₹{selectedProductForApproval.cost_profile.design_setup_cost}</strong>
                      </div>
                      <div className="flex justify-between">
                        <span>11. Delivery Handling Prep</span>
                        <strong className="text-content-primary">₹{selectedProductForApproval.cost_profile.delivery_handling_cost}</strong>
                      </div>
                      <div className="pt-1.5 border-t border-border flex justify-between font-bold text-content-primary">
                        <span>12. Total Production Cost</span>
                        <span>₹{selectedProductForApproval.cost_profile.total_production_cost}</span>
                      </div>
                      <div className="flex justify-between text-emerald-700 font-bold">
                        <span>13. Profit Markup ({selectedProductForApproval.cost_profile.profit_markup_percent}%)</span>
                        <span>Suggested ₹{selectedProductForApproval.cost_profile.suggested_price}</span>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Right Column: 6-Point Statutory Approval Checklist (6 cols) */}
              <div className="md:col-span-6 space-y-4">
                <div className="p-4 rounded-2xl bg-white border border-border shadow-xs space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-content-primary flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-primary" />
                      Statutory Approval Checklist
                    </h3>
                    <span className="text-[11px] font-bold font-mono px-2 py-0.5 rounded-full bg-slate-100 text-content-primary">
                      {[
                        approvalChecklistForm.details_confirmed,
                        approvalChecklistForm.real_photos_uploaded,
                        approvalChecklistForm.material_available,
                        approvalChecklistForm.cost_calculation_valid,
                        approvalChecklistForm.selling_price_approved,
                        approvalChecklistForm.delivery_production_correct,
                      ].filter(Boolean).length}{" "}
                      / 6 Confirmed
                    </span>
                  </div>

                  <p className="text-[11px] text-content-secondary leading-relaxed">
                    A product can only be published after the admin verifies and signs off on all six criteria:
                  </p>

                  <div className="space-y-2 pt-1">
                    {/* Item 1 */}
                    <button
                      type="button"
                      onClick={() => handleChecklistToggle("details_confirmed")}
                      className={`w-full p-2.5 rounded-xl border text-left flex items-start gap-2.5 transition-colors cursor-pointer ${
                        approvalChecklistForm.details_confirmed
                          ? "bg-emerald-50/70 border-emerald-300 text-emerald-950"
                          : "bg-slate-50 border-border text-content-secondary hover:bg-slate-100"
                      }`}
                    >
                      <div className="mt-0.5">
                        {approvalChecklistForm.details_confirmed ? (
                          <CheckSquare className="w-4 h-4 text-emerald-600" />
                        ) : (
                          <Square className="w-4 h-4 text-slate-400" />
                        )}
                      </div>
                      <div>
                        <strong className="text-xs block">1. Product Details Correct</strong>
                        <span className="text-[11px] text-content-secondary block">
                          Dimensions, weight, description, and care instructions verified.
                        </span>
                      </div>
                    </button>

                    {/* Item 2 */}
                    <button
                      type="button"
                      onClick={() => handleChecklistToggle("real_photos_uploaded")}
                      className={`w-full p-2.5 rounded-xl border text-left flex items-start gap-2.5 transition-colors cursor-pointer ${
                        approvalChecklistForm.real_photos_uploaded
                          ? "bg-emerald-50/70 border-emerald-300 text-emerald-950"
                          : "bg-slate-50 border-border text-content-secondary hover:bg-slate-100"
                      }`}
                    >
                      <div className="mt-0.5">
                        {approvalChecklistForm.real_photos_uploaded ? (
                          <CheckSquare className="w-4 h-4 text-emerald-600" />
                        ) : (
                          <Square className="w-4 h-4 text-slate-400" />
                        )}
                      </div>
                      <div>
                        <strong className="text-xs block">2. Real Photographs Uploaded</strong>
                        <span className="text-[11px] text-content-secondary block">
                          Physical manufactured samples photographed or clearly labelled as illustrations.
                        </span>
                      </div>
                    </button>

                    {/* Item 3 */}
                    <button
                      type="button"
                      onClick={() => handleChecklistToggle("material_available")}
                      className={`w-full p-2.5 rounded-xl border text-left flex items-start gap-2.5 transition-colors cursor-pointer ${
                        approvalChecklistForm.material_available
                          ? "bg-emerald-50/70 border-emerald-300 text-emerald-950"
                          : "bg-slate-50 border-border text-content-secondary hover:bg-slate-100"
                      }`}
                    >
                      <div className="mt-0.5">
                        {approvalChecklistForm.material_available ? (
                          <CheckSquare className="w-4 h-4 text-emerald-600" />
                        ) : (
                          <Square className="w-4 h-4 text-slate-400" />
                        )}
                      </div>
                      <div>
                        <strong className="text-xs block">3. Material In Stock</strong>
                        <span className="text-[11px] text-content-secondary block">
                          Filament spool inventory present in studio storage ({selectedProductForApproval.material}).
                        </span>
                      </div>
                    </button>

                    {/* Item 4 */}
                    <button
                      type="button"
                      onClick={() => handleChecklistToggle("cost_calculation_valid")}
                      className={`w-full p-2.5 rounded-xl border text-left flex items-start gap-2.5 transition-colors cursor-pointer ${
                        approvalChecklistForm.cost_calculation_valid
                          ? "bg-emerald-50/70 border-emerald-300 text-emerald-950"
                          : "bg-slate-50 border-border text-content-secondary hover:bg-slate-100"
                      }`}
                    >
                      <div className="mt-0.5">
                        {approvalChecklistForm.cost_calculation_valid ? (
                          <CheckSquare className="w-4 h-4 text-emerald-600" />
                        ) : (
                          <Square className="w-4 h-4 text-slate-400" />
                        )}
                      </div>
                      <div>
                        <strong className="text-xs block">4. Cost Calculation Valid</strong>
                        <span className="text-[11px] text-content-secondary block">
                          13-component cost model verified with current electricity and labor rates.
                        </span>
                      </div>
                    </button>

                    {/* Item 5 */}
                    <button
                      type="button"
                      onClick={() => handleChecklistToggle("selling_price_approved")}
                      className={`w-full p-2.5 rounded-xl border text-left flex items-start gap-2.5 transition-colors cursor-pointer ${
                        approvalChecklistForm.selling_price_approved
                          ? "bg-emerald-50/70 border-emerald-300 text-emerald-950"
                          : "bg-slate-50 border-border text-content-secondary hover:bg-slate-100"
                      }`}
                    >
                      <div className="mt-0.5">
                        {approvalChecklistForm.selling_price_approved ? (
                          <CheckSquare className="w-4 h-4 text-emerald-600" />
                        ) : (
                          <Square className="w-4 h-4 text-slate-400" />
                        )}
                      </div>
                      <div>
                        <strong className="text-xs block">5. Selling Price Approved</strong>
                        <span className="text-[11px] text-content-secondary block">
                          Final consumer price (₹{selectedProductForApproval.price}) approved by studio owner.
                        </span>
                      </div>
                    </button>

                    {/* Item 6 */}
                    <button
                      type="button"
                      onClick={() => handleChecklistToggle("delivery_production_correct")}
                      className={`w-full p-2.5 rounded-xl border text-left flex items-start gap-2.5 transition-colors cursor-pointer ${
                        approvalChecklistForm.delivery_production_correct
                          ? "bg-emerald-50/70 border-emerald-300 text-emerald-950"
                          : "bg-slate-50 border-border text-content-secondary hover:bg-slate-100"
                      }`}
                    >
                      <div className="mt-0.5">
                        {approvalChecklistForm.delivery_production_correct ? (
                          <CheckSquare className="w-4 h-4 text-emerald-600" />
                        ) : (
                          <Square className="w-4 h-4 text-slate-400" />
                        )}
                      </div>
                      <div>
                        <strong className="text-xs block">6. Delivery & Production Correct</strong>
                        <span className="text-[11px] text-content-secondary block">
                          Production lead time, courier parcel box, and studio pickup procedures verified.
                        </span>
                      </div>
                    </button>
                  </div>

                  {/* Notes Field */}
                  <div className="pt-2">
                    <label className="text-[11px] font-semibold text-content-primary block mb-1">
                      Approval Notes / Rationale (Private to Admin)
                    </label>
                    <textarea
                      rows={2}
                      value={approvalChecklistForm.approval_notes || ""}
                      onChange={(e) =>
                        setApprovalChecklistForm({
                          ...approvalChecklistForm,
                          approval_notes: e.target.value,
                        })
                      }
                      placeholder="Add administrative review notes..."
                      className="w-full px-3 py-1.5 rounded-xl border border-border text-xs text-content-primary bg-background focus:outline-none focus:border-primary"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 sm:p-6 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-50/70">
              <div className="text-xs text-content-secondary text-center sm:text-left">
                {selectedProductForApproval.is_published ? (
                  <span className="text-emerald-700 font-semibold flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" />
                    Currently active and published on customer storefront.
                  </span>
                ) : (
                  <span className="text-amber-700 font-semibold flex items-center gap-1.5">
                    <AlertCircle className="w-4 h-4" />
                    Private Draft — hidden from storefront and search engines.
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                {selectedProductForApproval.is_published && (
                  <button
                    type="button"
                    disabled={savingApproval}
                    onClick={() => handleSaveApproval(false)}
                    className="px-4 py-2 rounded-xl border border-rose-300 text-rose-700 hover:bg-rose-50 text-xs font-semibold transition-colors"
                  >
                    Revert to Draft
                  </button>
                )}

                <button
                  type="button"
                  disabled={savingApproval}
                  onClick={() => handleSaveApproval(false)}
                  className="px-4 py-2 rounded-xl border border-border bg-white text-content-primary hover:bg-slate-50 text-xs font-semibold transition-colors shadow-xs"
                >
                  Save Progress
                </button>

                <button
                  type="button"
                  disabled={
                    savingApproval ||
                    !(
                      approvalChecklistForm.details_confirmed &&
                      approvalChecklistForm.real_photos_uploaded &&
                      approvalChecklistForm.material_available &&
                      approvalChecklistForm.cost_calculation_valid &&
                      approvalChecklistForm.selling_price_approved &&
                      approvalChecklistForm.delivery_production_correct
                    )
                  }
                  onClick={() => handleSaveApproval(true)}
                  className="px-5 py-2 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-hover transition-colors shadow-soft flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
                  title={
                    approvalChecklistForm.details_confirmed &&
                    approvalChecklistForm.real_photos_uploaded &&
                    approvalChecklistForm.material_available &&
                    approvalChecklistForm.cost_calculation_valid &&
                    approvalChecklistForm.selling_price_approved &&
                    approvalChecklistForm.delivery_production_correct
                      ? "Publish approved product to live customer storefront"
                      : "Cannot publish: All 6 checklist items must be confirmed"
                  }
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>Approve & Publish</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
