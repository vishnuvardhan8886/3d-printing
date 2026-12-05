"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  TrendingUp,
  DollarSign,
  Calendar,
  Layers,
  ShoppingBag,
  CreditCard,
  ArrowUpRight,
  ArrowDownRight,
  Download,
  AlertTriangle,
  RotateCcw,
  Scale,
  Sparkles,
  PieChart,
  BarChart3,
  RefreshCw,
} from "lucide-react";

export default function BusinessAnalyticsPage() {
  const [range, setRange] = useState<"7d" | "30d" | "90d" | "1y" | "all">("30d");
  const [loading, setLoading] = useState(true);
  const [analytics, setAnalytics] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const fetchAnalytics = async (selectedRange: string) => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetch(`/api/admin/analytics?range=${selectedRange}`);
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to load business intelligence");
      }
      setAnalytics(data.analytics);
    } catch (err: any) {
      setError(err.message || "Failed to fetch analytics");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics(range);
  }, [range]);

  return (
    <div className="space-y-8 max-w-7xl">
      {/* Header with Date Filter & Export */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-6">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-primary uppercase tracking-wider bg-primary/10 px-2.5 py-0.5 rounded-md">
              Executive BI Dashboard
            </span>
            <span className="text-xs text-content-secondary">• INR Financials</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-content-primary tracking-tight mt-1">
            Business Intelligence & Revenue Analytics
          </h1>
          <p className="text-xs text-content-secondary mt-1">
            Realized profits, actual material consumption costs, order breakdowns, and fleet operational expenses.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/* Time range selector */}
          <div className="inline-flex rounded-xl bg-background border border-border p-1 text-xs font-bold">
            {(["7d", "30d", "90d", "1y", "all"] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRange(r)}
                className={`px-3 py-1.5 rounded-lg transition-all ${
                  range === r
                    ? "bg-primary text-white shadow-soft"
                    : "text-content-secondary hover:text-content-primary"
                }`}
              >
                {r.toUpperCase()}
              </button>
            ))}
          </div>

          <Link
            href="/admin/reports"
            className="px-3.5 py-2 rounded-xl bg-surface border border-border hover:bg-slate-50 text-xs font-bold text-content-primary shadow-soft flex items-center gap-2"
          >
            <Download className="w-3.5 h-3.5 text-primary" />
            <span>Export Reports</span>
          </Link>
        </div>
      </div>

      {loading ? (
        <div className="py-24 text-center space-y-3">
          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs text-content-secondary">Aggregating real financial ledgers and material consumption...</p>
        </div>
      ) : error ? (
        <div className="p-6 rounded-3xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
          {error}
        </div>
      ) : analytics ? (
        <div className="space-y-8">
          {/* Top KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Total Revenue */}
            <div className="p-5 rounded-3xl bg-surface border border-border shadow-soft space-y-2">
              <div className="flex items-center justify-between text-[#788397]">
                <span className="text-xs font-semibold">Realized Revenue</span>
                <div className="w-8 h-8 rounded-xl bg-[#E5EEFA] text-primary flex items-center justify-center">
                  <DollarSign className="w-4 h-4" />
                </div>
              </div>
              <div className="space-y-0.5">
                <span className="text-2xl font-mono font-extrabold text-content-primary">
                  ₹{analytics.revenue.total_revenue.toLocaleString("en-IN")}
                </span>
                <p className="text-[11px] text-content-secondary">
                  Ready-made: ₹{analytics.revenue.ready_made_revenue.toLocaleString("en-IN")} • Custom: ₹
                  {analytics.revenue.custom_printing_revenue.toLocaleString("en-IN")}
                </p>
              </div>
            </div>

            {/* Operating Expenses */}
            <div className="p-5 rounded-3xl bg-surface border border-border shadow-soft space-y-2">
              <div className="flex items-center justify-between text-[#788397]">
                <span className="text-xs font-semibold">Total Operating Costs</span>
                <div className="w-8 h-8 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
                  <Scale className="w-4 h-4" />
                </div>
              </div>
              <div className="space-y-0.5">
                <span className="text-2xl font-mono font-extrabold text-rose-600">
                  ₹{analytics.expenses.total_expenses.toLocaleString("en-IN")}
                </span>
                <p className="text-[11px] text-content-secondary">
                  Material used: ₹{analytics.expenses.actual_material_consumption_cost} • Power: ₹
                  {analytics.expenses.electricity_expenses}
                </p>
              </div>
            </div>

            {/* Realized Operating Profit */}
            <div className="p-5 rounded-3xl bg-surface border border-border shadow-soft space-y-2">
              <div className="flex items-center justify-between text-[#788397]">
                <span className="text-xs font-semibold">Realized Net Profit</span>
                <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <TrendingUp className="w-4 h-4" />
                </div>
              </div>
              <div className="space-y-0.5">
                <span className="text-2xl font-mono font-extrabold text-emerald-600">
                  ₹{analytics.profit.realized_profit.toLocaleString("en-IN")}
                </span>
                <p className="text-[11px] text-emerald-700 font-semibold">
                  Net Margin: {analytics.profit.profit_margin_percent}% (Gross: ₹
                  {analytics.profit.gross_profit.toLocaleString("en-IN")})
                </p>
              </div>
            </div>

            {/* Average Order Value & Receivables */}
            <div className="p-5 rounded-3xl bg-surface border border-border shadow-soft space-y-2">
              <div className="flex items-center justify-between text-[#788397]">
                <span className="text-xs font-semibold">Average Order Value (AOV)</span>
                <div className="w-8 h-8 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
                  <ShoppingBag className="w-4 h-4" />
                </div>
              </div>
              <div className="space-y-0.5">
                <span className="text-2xl font-mono font-extrabold text-content-primary">
                  ₹{analytics.revenue.average_order_value.toLocaleString("en-IN")}
                </span>
                <p className="text-[11px] text-amber-700 font-medium">
                  Outstanding Receivables: ₹
                  {analytics.revenue.outstanding_customer_balances.toLocaleString("en-IN")}
                </p>
              </div>
            </div>
          </div>

          {/* Revenue Breakdown by Order Type & Realized vs Estimated */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Profit Realization Analysis */}
            <div className="p-6 rounded-3xl bg-surface border border-border shadow-soft space-y-4">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-primary" />
                <h3 className="text-sm font-bold text-content-primary">Realized vs Estimated Profit</h3>
              </div>
              <p className="text-xs text-content-secondary leading-relaxed">
                Estimated profit projects quotation targets. Realized profit reflects actual recorded payments minus confirmed scale weights and logged printer maintenance.
              </p>

              <div className="space-y-3 pt-2">
                <div className="p-3.5 rounded-2xl bg-background border border-border flex justify-between items-center text-xs">
                  <div>
                    <span className="text-content-secondary font-medium block">Realized Net Profit</span>
                    <span className="font-bold text-emerald-600 font-mono text-base">
                      ₹{analytics.profit.realized_profit.toLocaleString("en-IN")}
                    </span>
                  </div>
                  <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                    Realized
                  </span>
                </div>

                <div className="p-3.5 rounded-2xl bg-background border border-border flex justify-between items-center text-xs">
                  <div>
                    <span className="text-content-secondary font-medium block">Estimated Quoted Profit</span>
                    <span className="font-bold text-content-primary font-mono text-base">
                      ₹{analytics.profit.estimated_profit.toLocaleString("en-IN")}
                    </span>
                  </div>
                  <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-slate-100 text-[#788397]">
                    Projected
                  </span>
                </div>

                <div className="flex justify-between items-center text-xs text-content-secondary pt-1">
                  <span>Processed Customer Refunds</span>
                  <span className="font-mono font-bold text-rose-600">
                    -₹{analytics.revenue.refund_totals.toLocaleString("en-IN")}
                  </span>
                </div>
              </div>
            </div>

            {/* Expenses Breakdown */}
            <div className="p-6 rounded-3xl bg-surface border border-border shadow-soft space-y-4">
              <div className="flex items-center gap-2">
                <Scale className="w-4 h-4 text-rose-600" />
                <h3 className="text-sm font-bold text-content-primary">Operating Expenses Breakdown</h3>
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex justify-between p-2 rounded-xl bg-background border border-border">
                  <span className="text-content-secondary">Actual Material Consumed</span>
                  <span className="font-mono font-bold text-content-primary">
                    ₹{analytics.expenses.actual_material_consumption_cost.toLocaleString("en-IN")}
                  </span>
                </div>
                <div className="flex justify-between p-2 rounded-xl bg-background border border-border">
                  <span className="text-content-secondary">Electricity & Power (Fleet)</span>
                  <span className="font-mono font-bold text-content-primary">
                    ₹{analytics.expenses.electricity_expenses.toLocaleString("en-IN")}
                  </span>
                </div>
                <div className="flex justify-between p-2 rounded-xl bg-background border border-border">
                  <span className="text-content-secondary">Printer Maintenance & Servicing</span>
                  <span className="font-mono font-bold text-content-primary">
                    ₹{analytics.expenses.printer_maintenance.toLocaleString("en-IN")}
                  </span>
                </div>
                <div className="flex justify-between p-2 rounded-xl bg-background border border-border">
                  <span className="text-content-secondary">Technical Labour & Slicing</span>
                  <span className="font-mono font-bold text-content-primary">
                    ₹{analytics.expenses.labour_expenses.toLocaleString("en-IN")}
                  </span>
                </div>
                <div className="flex justify-between p-2 rounded-xl bg-background border border-border">
                  <span className="text-content-secondary">Packaging & Eco-Inserts</span>
                  <span className="font-mono font-bold text-content-primary">
                    ₹{analytics.expenses.packaging_expenses.toLocaleString("en-IN")}
                  </span>
                </div>
                <div className="flex justify-between p-2 rounded-xl bg-background border border-border">
                  <span className="text-content-secondary">Courier Logistics</span>
                  <span className="font-mono font-bold text-content-primary">
                    ₹{analytics.expenses.delivery_expenses.toLocaleString("en-IN")}
                  </span>
                </div>
              </div>
            </div>

            {/* Ready-Made vs Custom Split */}
            <div className="p-6 rounded-3xl bg-surface border border-border shadow-soft space-y-4">
              <div className="flex items-center gap-2">
                <PieChart className="w-4 h-4 text-primary" />
                <h3 className="text-sm font-bold text-content-primary">Revenue Streams Distribution</h3>
              </div>

              <div className="space-y-4 pt-2">
                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <span className="font-semibold text-content-primary">Ready-Made Storefront Catalog</span>
                    <span className="font-mono font-bold">
                      ₹{analytics.revenue.ready_made_revenue.toLocaleString("en-IN")}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full bg-primary rounded-full"
                      style={{
                        width: `${
                          analytics.revenue.total_revenue > 0
                            ? (analytics.revenue.ready_made_revenue / analytics.revenue.total_revenue) * 100
                            : 50
                        }%`,
                      }}
                    />
                  </div>
                </div>

                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <span className="font-semibold text-content-primary">Custom 3D Printing Requests</span>
                    <span className="font-mono font-bold">
                      ₹{analytics.revenue.custom_printing_revenue.toLocaleString("en-IN")}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full bg-purple-500 rounded-full"
                      style={{
                        width: `${
                          analytics.revenue.total_revenue > 0
                            ? (analytics.revenue.custom_printing_revenue / analytics.revenue.total_revenue) * 100
                            : 50
                        }%`,
                      }}
                    />
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-background border border-border space-y-1.5 text-xs">
                  <span className="text-content-secondary font-medium">Advance Payments Captured</span>
                  <p className="font-mono font-bold text-sm text-content-primary">
                    ₹{analytics.revenue.advance_payments_received.toLocaleString("en-IN")}
                  </p>
                  <p className="text-[10px] text-content-secondary">
                    Initial 50% deposits held for scheduled print jobs.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Category Performance & Order Frequency Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Category Performance */}
            <div className="p-6 rounded-3xl bg-surface border border-border shadow-soft space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-primary" />
                  <h3 className="text-sm font-bold text-content-primary">Sales by Product Category</h3>
                </div>
                <Link
                  href="/admin/analytics/products"
                  className="text-xs font-semibold text-primary hover:text-primary-hover flex items-center gap-1"
                >
                  <span>Product Sales View</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              <div className="space-y-3 pt-2">
                {analytics.charts.category_performance?.map((cat: any) => (
                  <div key={cat.category} className="space-y-1.5 text-xs">
                    <div className="flex justify-between">
                      <span className="font-semibold text-content-primary">{cat.category}</span>
                      <span className="font-mono font-bold">
                        ₹{cat.revenue.toLocaleString("en-IN")} ({cat.units} units)
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full bg-emerald-500 rounded-full"
                        style={{
                          width: `${Math.min(100, Math.max(15, (cat.revenue / (analytics.revenue.total_revenue || 1)) * 100))}%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Monthly Order Volume */}
            <div className="p-6 rounded-3xl bg-surface border border-border shadow-soft space-y-4">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-primary" />
                <h3 className="text-sm font-bold text-content-primary">Monthly Order Volume Trend</h3>
              </div>

              <div className="grid grid-cols-6 gap-2 pt-4">
                {analytics.charts.monthly_order_count?.map((m: any) => (
                  <div key={m.month} className="text-center space-y-2">
                    <div className="h-32 bg-slate-50 rounded-2xl flex items-end justify-center p-2 border border-border">
                      <div
                        className="w-full bg-primary rounded-xl transition-all"
                        style={{ height: `${Math.min(100, Math.max(20, m.orders * 15))}%` }}
                      />
                    </div>
                    <span className="text-[10px] font-mono font-bold text-content-primary block">
                      {m.orders} ord
                    </span>
                    <span className="text-[9px] text-content-secondary uppercase block">{m.month}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

