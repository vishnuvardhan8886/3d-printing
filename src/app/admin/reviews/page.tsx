"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  Star,
  MessageSquare,
  Award,
  CheckCircle2,
  XCircle,
  EyeOff,
  Search,
  MessageCircle,
  X,
  Send,
  Sparkles,
} from "lucide-react";

export default function AdminReviewsPage() {
  const [reviews, setReviews] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  // Response modal
  const [respondingTo, setRespondingTo] = useState<any | null>(null);
  const [adminResponseText, setAdminResponseText] = useState("");
  const [submittingResponse, setSubmittingResponse] = useState(false);

  const fetchReviews = async () => {
    try {
      setLoading(true);
      const url = statusFilter
        ? `/api/admin/reviews?status=${encodeURIComponent(statusFilter)}`
        : "/api/admin/reviews";

      const res = await fetch(url);
      const data = await res.json();
      if (data.success) {
        setReviews(data.reviews || []);
      }
    } catch (err) {
      console.error("Failed to load reviews:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReviews();
  }, [statusFilter]);

  const handleModerate = async (reviewId: string, status: string, adminResponse?: string) => {
    try {
      const res = await fetch(`/api/admin/reviews/${reviewId}/moderate`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, adminResponse }),
      });
      const data = await res.json();
      if (data.success) {
        setReviews((prev) => prev.map((r) => (r.id === reviewId ? data.review : r)));
        if (respondingTo?.id === reviewId) {
          setRespondingTo(null);
          setAdminResponseText("");
        }
      }
    } catch (err) {
      console.error("Failed to moderate review:", err);
    }
  };

  const handleSendResponse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!respondingTo || !adminResponseText.trim()) return;

    try {
      setSubmittingResponse(true);
      await handleModerate(respondingTo.id, respondingTo.status, adminResponseText.trim());
    } finally {
      setSubmittingResponse(false);
    }
  };

  const filteredReviews = reviews.filter((r) => {
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return (
        r.product_id.toLowerCase().includes(q) ||
        r.customer_name.toLowerCase().includes(q) ||
        r.title.toLowerCase().includes(q) ||
        r.comment.toLowerCase().includes(q) ||
        (r.order_id && r.order_id.toLowerCase().includes(q))
      );
    }
    return true;
  });

  return (
    <div className="space-y-8 max-w-7xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-6">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-primary uppercase tracking-wider bg-primary/10 px-2.5 py-0.5 rounded-md">
              Social Proof & Moderation
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-content-primary tracking-tight mt-1">
            Customer Reviews & Ratings Moderation
          </h1>
          <p className="text-xs text-content-secondary mt-1">
            Manage verified-purchase customer reviews, moderate spam, and reply with public studio comments.
          </p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-content-secondary absolute left-3.5 top-3" />
          <input
            type="text"
            placeholder="Search by product, customer, title, or order reference..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 rounded-2xl bg-surface border border-border text-xs focus:outline-none focus:border-primary shadow-soft"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-4 py-2.5 rounded-2xl bg-surface border border-border text-xs focus:outline-none focus:border-primary shadow-soft"
        >
          <option value="">All Review Statuses</option>
          <option value="approved">Approved</option>
          <option value="pending">Pending</option>
          <option value="hidden">Hidden</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>

      {/* Reviews Table */}
      {loading ? (
        <div className="py-24 text-center space-y-3">
          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs text-content-secondary">Loading customer reviews...</p>
        </div>
      ) : filteredReviews.length === 0 ? (
        <div className="p-12 text-center bg-surface border border-border rounded-3xl space-y-2">
          <MessageSquare className="w-10 h-10 text-primary mx-auto opacity-50" />
          <h3 className="text-sm font-bold text-content-primary">No reviews found</h3>
          <p className="text-xs text-content-secondary">No customer reviews match your active filter.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredReviews.map((r) => (
            <div
              key={r.id}
              className="p-6 rounded-3xl bg-surface border border-border shadow-soft space-y-4 transition-all hover:shadow-soft-md"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border pb-3">
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-1 text-amber-500">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        className={`w-4 h-4 ${s <= r.rating ? "fill-amber-500" : "text-slate-200"}`}
                      />
                    ))}
                  </div>

                  <span className="font-bold text-xs text-content-primary">{r.title}</span>

                  {r.is_verified_purchase && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                      <Award className="w-3 h-3" />
                      Verified Purchase
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                      r.status === "approved"
                        ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                        : r.status === "rejected"
                        ? "bg-rose-50 text-rose-700 border border-rose-200"
                        : "bg-slate-100 text-[#788397]"
                    }`}
                  >
                    {r.status}
                  </span>
                  <span className="text-[11px] text-content-secondary">
                    {new Date(r.created_at).toLocaleDateString()}
                  </span>
                </div>
              </div>

              {/* Review Body */}
              <div className="space-y-2">
                <p className="text-xs text-content-secondary leading-relaxed">{r.comment}</p>
                <div className="flex items-center gap-3 text-[11px] text-content-secondary">
                  <span>Customer: <strong className="text-content-primary">{r.customer_name}</strong></span>
                  <span>•</span>
                  <span>Order: <strong className="font-mono text-content-primary">{r.order_id}</strong></span>
                  <span>•</span>
                  <span>Product: <strong className="font-mono text-primary">{r.product_id}</strong></span>
                </div>
              </div>

              {/* Admin Response Card */}
              {r.admin_response && (
                <div className="p-3.5 rounded-2xl bg-[#E5EEFA]/60 border border-border text-xs space-y-1">
                  <span className="text-[10px] font-bold text-primary uppercase tracking-wider block">
                    Public Studio Response
                  </span>
                  <p className="text-content-primary italic">"{r.admin_response}"</p>
                </div>
              )}

              {/* Moderation Actions */}
              <div className="pt-2 border-t border-border flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setRespondingTo(r);
                      setAdminResponseText(r.admin_response || "");
                    }}
                    className="px-3 py-1.5 rounded-xl bg-background border border-border hover:bg-slate-100 font-bold text-content-primary flex items-center gap-1.5 transition-colors"
                  >
                    <MessageCircle className="w-3.5 h-3.5 text-primary" />
                    <span>{r.admin_response ? "Edit Response" : "Reply to Customer"}</span>
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  {r.status !== "approved" && (
                    <button
                      type="button"
                      onClick={() => handleModerate(r.id, "approved")}
                      className="px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-bold flex items-center gap-1"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Approve</span>
                    </button>
                  )}

                  {r.status !== "hidden" && (
                    <button
                      type="button"
                      onClick={() => handleModerate(r.id, "hidden")}
                      className="px-3 py-1.5 rounded-xl bg-slate-100 text-[#788397] hover:bg-slate-200 font-bold flex items-center gap-1"
                    >
                      <EyeOff className="w-3.5 h-3.5" />
                      <span>Hide</span>
                    </button>
                  )}

                  {r.status !== "rejected" && (
                    <button
                      type="button"
                      onClick={() => handleModerate(r.id, "rejected")}
                      className="px-3 py-1.5 rounded-xl bg-rose-50 text-rose-700 hover:bg-rose-100 font-bold flex items-center gap-1"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      <span>Reject</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Admin Response Modal */}
      {respondingTo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-3xl bg-surface border border-border p-6 shadow-soft-xl space-y-4">
            <div className="flex justify-between items-center border-b border-border pb-3">
              <h3 className="text-base font-bold text-content-primary">Respond to Review</h3>
              <button
                type="button"
                onClick={() => setRespondingTo(null)}
                className="text-content-secondary hover:text-content-primary p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 rounded-2xl bg-background border border-border text-xs text-content-secondary space-y-1">
              <p className="font-bold text-content-primary">{respondingTo.customer_name}: "{respondingTo.title}"</p>
              <p className="line-clamp-2 italic">{respondingTo.comment}</p>
            </div>

            <form onSubmit={handleSendResponse} className="space-y-4 text-xs">
              <div className="space-y-1">
                <label className="font-semibold text-content-primary">Official Studio Response *</label>
                <textarea
                  rows={4}
                  required
                  placeholder="Thank the customer or address their print feedback..."
                  value={adminResponseText}
                  onChange={(e) => setAdminResponseText(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-background border border-border text-xs focus:outline-none focus:border-primary"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setRespondingTo(null)}
                  className="px-4 py-2 rounded-xl bg-slate-100 text-content-primary font-semibold text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingResponse || !adminResponseText.trim()}
                  className="px-5 py-2 rounded-xl bg-primary text-white font-bold text-xs shadow-soft hover:bg-primary-hover disabled:opacity-50"
                >
                  {submittingResponse ? "Saving..." : "Publish Response"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

