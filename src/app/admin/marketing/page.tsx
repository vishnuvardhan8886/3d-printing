"use client";

import React, { useState, useEffect } from "react";
import {
  Tag,
  Plus,
  Calendar,
  Percent,
  CheckCircle2,
  XCircle,
  Copy,
  Check,
  Trash2,
  AlertCircle,
  Sparkles,
  Layers,
  X,
} from "lucide-react";

export default function MarketingAdminPage() {
  const [coupons, setCoupons] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  // Form State
  const [code, setCode] = useState("");
  const [discountType, setDiscountType] = useState<"percentage" | "fixed">("percentage");
  const [discountValue, setDiscountValue] = useState(10);
  const [minOrderAmount, setMinOrderAmount] = useState(499);
  const [maxDiscountAmount, setMaxDiscountAmount] = useState<number | "">(200);
  const [startDate, setStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [expiryDate, setExpiryDate] = useState(
    new Date(Date.now() + 60 * 24 * 3600 * 1000).toISOString().slice(0, 10)
  );
  const [totalUsageLimit, setTotalUsageLimit] = useState<number | "">(500);
  const [perCustomerLimit, setPerCustomerLimit] = useState<number | "">(1);
  const [appliesToCustomQuotes, setAppliesToCustomQuotes] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const fetchCoupons = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/admin/coupons");
      const data = await res.json();
      if (data.success) {
        setCoupons(data.coupons || []);
      }
    } catch (err) {
      console.error("Failed to load coupons:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCoupons();
  }, []);

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!code.trim()) {
      setFormError("Coupon code is required.");
      return;
    }

    try {
      setSubmitting(true);
      const res = await fetch("/api/admin/coupons", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: code.trim().toUpperCase(),
          discountType,
          discountValue: Number(discountValue),
          minOrderAmount: Number(minOrderAmount) || 0,
          maxDiscountAmount: maxDiscountAmount === "" ? null : Number(maxDiscountAmount),
          startDate: new Date(startDate).toISOString(),
          expiryDate: new Date(expiryDate).toISOString(),
          totalUsageLimit: totalUsageLimit === "" ? null : Number(totalUsageLimit),
          perCustomerLimit: perCustomerLimit === "" ? null : Number(perCustomerLimit),
          appliesToCustomQuotes,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to create coupon.");
      }

      setCoupons((prev) => [data.coupon, ...prev]);
      setShowModal(false);
      // Reset form
      setCode("");
      setDiscountValue(10);
    } catch (err: any) {
      setFormError(err.message || "Failed to create coupon");
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (coupon: any) => {
    try {
      const nextState = !coupon.is_active;
      const res = await fetch(`/api/admin/coupons/${coupon.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_active: nextState }),
      });
      const data = await res.json();
      if (data.success) {
        setCoupons((prev) => prev.map((c) => (c.id === coupon.id ? data.coupon : c)));
      }
    } catch (err) {
      console.error("Failed to toggle coupon:", err);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this coupon?")) return;
    try {
      const res = await fetch(`/api/admin/coupons/${id}`, { method: "DELETE" });
      if (res.ok) {
        setCoupons((prev) => prev.filter((c) => c.id !== id));
      }
    } catch (err) {
      console.error("Failed to delete coupon:", err);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedCode(text);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  return (
    <div className="space-y-8 max-w-7xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-6">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-primary uppercase tracking-wider bg-primary/10 px-2.5 py-0.5 rounded-md">
              Promotions & Marketing
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-content-primary tracking-tight mt-1">
            Discount Coupons & Promo Campaigns
          </h1>
          <p className="text-xs text-content-secondary mt-1">
            Create percentage or flat rate discount vouchers, restrict by order threshold, and track real-time redemptions.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowModal(true)}
          className="px-4 py-2.5 rounded-2xl bg-primary hover:bg-primary-hover text-white text-xs font-bold shadow-soft transition-all flex items-center gap-2 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Create Coupon</span>
        </button>
      </div>

      {/* Coupons Table */}
      {loading ? (
        <div className="py-24 text-center space-y-3">
          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs text-content-secondary">Loading promotional coupons...</p>
        </div>
      ) : coupons.length === 0 ? (
        <div className="p-12 text-center bg-surface border border-border rounded-3xl space-y-3">
          <Tag className="w-10 h-10 text-primary mx-auto opacity-50" />
          <h3 className="text-sm font-bold text-content-primary">No promo coupons created</h3>
          <p className="text-xs text-content-secondary">
            Launch your first seasonal marketing campaign or new customer welcome voucher.
          </p>
        </div>
      ) : (
        <div className="rounded-3xl bg-surface border border-border overflow-hidden shadow-soft">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FAFBFD] border-b border-border text-[#788397] font-bold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3.5 px-4">Coupon Code</th>
                  <th className="py-3.5 px-4">Discount</th>
                  <th className="py-3.5 px-4">Min Spend</th>
                  <th className="py-3.5 px-4">Validity Window</th>
                  <th className="py-3.5 px-4 text-center">Redemptions</th>
                  <th className="py-3.5 px-4 text-center">Custom Quotes</th>
                  <th className="py-3.5 px-4 text-center">Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {coupons.map((c) => {
                  const isExpired = new Date(c.expiry_date) < new Date();

                  return (
                    <tr key={c.id} className="hover:bg-slate-50 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-xs bg-slate-100 text-content-primary px-2.5 py-1 rounded-lg border border-border">
                            {c.code}
                          </span>
                          <button
                            type="button"
                            onClick={() => copyToClipboard(c.code)}
                            className="text-content-secondary hover:text-primary transition-colors p-1"
                            title="Copy Code"
                          >
                            {copiedCode === c.code ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 font-semibold text-content-primary">
                        {c.discount_type === "percentage" ? (
                          <span>
                            {c.discount_value}% off
                            {c.max_discount_amount && (
                              <span className="text-[10px] text-content-secondary ml-1">
                                (Max ₹{c.max_discount_amount})
                              </span>
                            )}
                          </span>
                        ) : (
                          <span>Flat ₹{c.discount_value} off</span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 font-mono text-content-secondary">
                        {c.min_order_amount > 0 ? `₹${c.min_order_amount}` : "None"}
                      </td>

                      <td className="py-3.5 px-4 text-content-secondary text-[11px]">
                        <div>{new Date(c.start_date).toLocaleDateString()}</div>
                        <div className={isExpired ? "text-rose-600 font-bold" : ""}>
                          to {new Date(c.expiry_date).toLocaleDateString()}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-center font-mono font-bold">
                        <span className="text-content-primary">{c.used_count}</span>
                        {c.total_usage_limit && (
                          <span className="text-content-secondary font-normal text-[10px]">
                            {" "}/ {c.total_usage_limit}
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-center">
                        {c.applies_to_custom_quotes ? (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-50 text-purple-700">
                            Allowed
                          </span>
                        ) : (
                          <span className="text-[10px] text-content-secondary">Storefront Only</span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-center">
                        {isExpired ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                            Expired
                          </span>
                        ) : c.is_active ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            Active
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-[#788397]">
                            Inactive
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => handleToggleActive(c)}
                            className="text-[11px] font-semibold text-primary hover:underline"
                          >
                            {c.is_active ? "Pause" : "Activate"}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(c.id)}
                            className="text-rose-500 hover:text-rose-700 p-1"
                            title="Delete"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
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

      {/* Create Coupon Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-3xl bg-surface border border-border p-6 shadow-soft-xl space-y-5">
            <div className="flex justify-between items-center border-b border-border pb-3">
              <div className="flex items-center gap-2">
                <Tag className="w-4 h-4 text-primary" />
                <h3 className="text-base font-bold text-content-primary">Create Promotional Coupon</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="text-content-secondary hover:text-content-primary p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateCoupon} className="space-y-4 text-xs">
              {formError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-medium">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-semibold text-content-primary">Coupon Code *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. MONSOON20"
                    value={code}
                    onChange={(e) => setCode(e.target.value.toUpperCase())}
                    className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs uppercase font-mono font-bold focus:outline-none focus:border-primary"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-content-primary">Discount Type</label>
                  <select
                    value={discountType}
                    onChange={(e) => setDiscountType(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs focus:outline-none focus:border-primary"
                  >
                    <option value="percentage">Percentage (%)</option>
                    <option value="fixed">Fixed Amount (₹)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-semibold text-content-primary">
                    {discountType === "percentage" ? "Percentage Value (%)" : "Flat Amount (₹)"} *
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={discountValue}
                    onChange={(e) => setDiscountValue(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs focus:outline-none focus:border-primary font-mono"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-content-primary">Max Discount Cap (₹)</label>
                  <input
                    type="number"
                    placeholder="Optional cap (e.g. 200)"
                    value={maxDiscountAmount}
                    onChange={(e) =>
                      setMaxDiscountAmount(e.target.value === "" ? "" : Number(e.target.value))
                    }
                    className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs focus:outline-none focus:border-primary font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-semibold text-content-primary">Minimum Order Amount (₹)</label>
                  <input
                    type="number"
                    min={0}
                    value={minOrderAmount}
                    onChange={(e) => setMinOrderAmount(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs focus:outline-none focus:border-primary font-mono"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-content-primary">Per-Customer Limit</label>
                  <input
                    type="number"
                    min={1}
                    value={perCustomerLimit}
                    onChange={(e) =>
                      setPerCustomerLimit(e.target.value === "" ? "" : Number(e.target.value))
                    }
                    className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs focus:outline-none focus:border-primary font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-semibold text-content-primary">Campaign Start Date</label>
                  <input
                    type="date"
                    required
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs focus:outline-none focus:border-primary"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-content-primary">Expiry Date</label>
                  <input
                    type="date"
                    required
                    value={expiryDate}
                    onChange={(e) => setExpiryDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-background border border-border text-xs focus:outline-none focus:border-primary"
                  />
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-background border border-border flex items-center justify-between">
                <div>
                  <span className="font-bold text-content-primary block">Custom Quotation Discounting</span>
                  <span className="text-[10px] text-content-secondary">
                    Allow coupon on custom 3D printing engineering quotes
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={appliesToCustomQuotes}
                  onChange={(e) => setAppliesToCustomQuotes(e.target.checked)}
                  className="w-4 h-4 rounded text-primary focus:ring-primary"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 text-content-primary font-semibold text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 rounded-xl bg-primary text-white font-bold text-xs shadow-soft hover:bg-primary-hover disabled:opacity-50"
                >
                  {submitting ? "Creating..." : "Save Coupon"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

