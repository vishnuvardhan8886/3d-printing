"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  CreditCard,
  Search,
  Filter,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  RotateCcw,
  ExternalLink,
  FileText,
  IndianRupee,
  Clock,
  ShieldCheck,
} from "lucide-react";

export default function AdminPaymentsPage() {
  const [payments, setPayments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedStatus, setSelectedStatus] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    fetchPayments();
  }, [selectedStatus]);

  const fetchPayments = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (selectedStatus !== "all") params.set("status", selectedStatus);

      const res = await fetch(`/api/payments?${params.toString()}`);
      const data = await res.json();
      if (res.ok && data.success) {
        setPayments(data.payments || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "captured":
        return "bg-[#DDF3E7] text-[#1e5631]";
      case "refunded":
        return "bg-amber-100 text-amber-800";
      case "failed":
        return "bg-rose-100 text-rose-800";
      default:
        return "bg-slate-100 text-slate-800";
    }
  };

  const filteredPayments = payments.filter((p) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      p.payment_number?.toLowerCase().includes(q) ||
      p.order_number?.toLowerCase().includes(q) ||
      p.customer_name?.toLowerCase().includes(q) ||
      p.customer_email?.toLowerCase().includes(q) ||
      p.razorpay_payment_id?.toLowerCase().includes(q)
    );
  });

  const totalCaptured = payments
    .filter((p) => p.status === "captured")
    .reduce((sum, p) => sum + Number(p.amount || 0), 0);

  const totalRefunded = payments
    .filter((p) => p.status === "refunded")
    .reduce((sum, p) => sum + Number(p.amount ?? 0), 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-accent-blue text-primary uppercase tracking-wider">
              Financial Audit
            </span>
            <span className="text-xs text-content-secondary">
              Razorpay Standard Gateway
            </span>
          </div>
          <h1 className="text-2xl font-extrabold text-content-primary tracking-tight mt-1">
            Razorpay Payments & Transactions
          </h1>
          <p className="text-xs text-content-secondary mt-1">
            Real-time ledger of advance deposits, balance collections, full checkout payments, and refund transactions.
          </p>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-surface rounded-2xl border border-border p-5 shadow-soft">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-content-secondary uppercase tracking-wider">
              Total Captured Revenue
            </span>
            <div className="w-8 h-8 rounded-xl bg-[#DDF3E7] text-[#1e5631] flex items-center justify-center">
              <IndianRupee className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-extrabold text-content-primary mt-2 font-mono">
            ₹{totalCaptured.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
          </div>
          <span className="text-[10px] text-content-secondary mt-1 block">
            {payments.filter((p) => p.status === "captured").length} verified transactions
          </span>
        </div>

        <div className="bg-surface rounded-2xl border border-border p-5 shadow-soft">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-content-secondary uppercase tracking-wider">
              Advance Deposits Held
            </span>
            <div className="w-8 h-8 rounded-xl bg-accent-blue/30 text-primary flex items-center justify-center">
              <CreditCard className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-extrabold text-content-primary mt-2 font-mono">
            ₹
            {payments
              .filter((p) => p.payment_type === "advance" && p.status === "captured")
              .reduce((sum, p) => sum + Number(p.amount || 0), 0)
              .toLocaleString("en-IN", { minimumFractionDigits: 2 })}
          </div>
          <span className="text-[10px] text-content-secondary mt-1 block">
            Custom print fabrication advances
          </span>
        </div>

        <div className="bg-surface rounded-2xl border border-border p-5 shadow-soft">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-content-secondary uppercase tracking-wider">
              Total Refunds
            </span>
            <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center">
              <RotateCcw className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-extrabold text-amber-800 mt-2 font-mono">
            ₹{totalRefunded.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
          </div>
          <span className="text-[10px] text-content-secondary mt-1 block">
            {payments.filter((p) => p.status === "refunded").length} processed refunds
          </span>
        </div>
      </div>

      {/* Filter and Search */}
      <div className="bg-surface rounded-2xl border border-border p-4 shadow-soft flex flex-col md:flex-row items-center justify-between gap-3 text-xs">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-content-secondary" />
          <input
            type="text"
            placeholder="Search payment #, order #, customer..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-border bg-[#FAFBFD] focus:outline-none focus:border-primary"
          />
        </div>

        <div className="flex items-center gap-2">
          <Filter className="w-3.5 h-3.5 text-content-secondary" />
          <span className="text-content-secondary">Status:</span>
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="px-2.5 py-1.5 rounded-xl border border-border bg-[#FAFBFD] font-medium"
          >
            <option value="all">All Payments</option>
            <option value="captured">Captured</option>
            <option value="pending">Pending</option>
            <option value="failed">Failed</option>
            <option value="refunded">Refunded</option>
          </select>
        </div>
      </div>

      {/* Payments Table */}
      <div className="bg-surface rounded-2xl border border-border shadow-soft overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-border bg-[#FAFBFD] text-content-secondary font-semibold">
                <th className="py-3 px-4">Payment #</th>
                <th className="py-3 px-4">Order Reference</th>
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4 text-center">Type</th>
                <th className="py-3 px-4 text-right">Amount (₹)</th>
                <th className="py-3 px-4">Razorpay Reference</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-right">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-content-secondary">
                    Loading payments...
                  </td>
                </tr>
              ) : filteredPayments.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-content-secondary">
                    No payment records found.
                  </td>
                </tr>
              ) : (
                filteredPayments.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50 transition-colors">
                    {/* Payment # */}
                    <td className="py-3 px-4 font-mono font-bold text-content-primary">
                      {p.payment_number}
                    </td>

                    {/* Order Reference */}
                    <td className="py-3 px-4">
                      <Link
                        href={`/admin/orders`}
                        className="font-bold text-primary hover:underline font-mono"
                      >
                        {p.order_number}
                      </Link>
                      <span className="text-[10px] text-content-secondary block capitalize">
                        {p.order_type}
                      </span>
                    </td>

                    {/* Customer */}
                    <td className="py-3 px-4">
                      <span className="font-bold text-content-primary block">{p.customer_name}</span>
                      <span className="text-[10px] text-content-secondary">{p.customer_email}</span>
                    </td>

                    {/* Type */}
                    <td className="py-3 px-4 text-center">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-slate-100 text-content-secondary">
                        {p.payment_type}
                      </span>
                    </td>

                    {/* Amount */}
                    <td className="py-3 px-4 text-right font-mono font-bold text-content-primary text-[13px]">
                      ₹{p.amount.toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                    </td>

                    {/* Razorpay Ref */}
                    <td className="py-3 px-4 font-mono text-[11px] text-content-secondary">
                      {p.razorpay_payment_id ? (
                        <div>
                          <span className="text-content-primary font-semibold">{p.razorpay_payment_id}</span>
                          {p.razorpay_order_id && (
                            <span className="text-[10px] text-content-secondary block">
                              Order: {p.razorpay_order_id}
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="italic text-slate-400">Direct / Offline</span>
                      )}
                    </td>

                    {/* Status */}
                    <td className="py-3 px-4 text-center">
                      <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${getStatusBadge(p.status)}`}>
                        {p.status}
                      </span>
                    </td>

                    {/* Date */}
                    <td className="py-3 px-4 text-right text-content-secondary text-[11px]">
                      {new Date(p.created_at).toLocaleDateString([], { month: "short", day: "numeric" })}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
