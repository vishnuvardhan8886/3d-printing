"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  TrendingUp,
  Box,
  Layers,
  ArrowUpDown,
  Search,
  AlertTriangle,
  CheckCircle2,
  Package,
  RotateCcw,
  Sparkles,
  ArrowLeft,
  Download,
} from "lucide-react";

export default function ProductSalesAnalyticsPage() {
  const [metrics, setMetrics] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [categoryFilter, setCategoryFilter] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<"revenue" | "units" | "profit">("revenue");

  useEffect(() => {
    fetchMetrics();
  }, [categoryFilter]);

  const fetchMetrics = async () => {
    try {
      setLoading(true);
      setError(null);
      const url = categoryFilter
        ? `/api/admin/analytics/products?category=${encodeURIComponent(categoryFilter)}`
        : "/api/admin/analytics/products";

      const res = await fetch(url);
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to load product analytics");
      }
      setMetrics(data.metrics || []);
    } catch (err: any) {
      setError(err.message || "Failed to load metrics");
    } finally {
      setLoading(false);
    }
  };

  const filteredMetrics = metrics
    .filter((m) => {
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        return (
          m.product_name.toLowerCase().includes(q) ||
          m.category.toLowerCase().includes(q) ||
          m.slug.toLowerCase().includes(q)
        );
      }
      return true;
    })
    .sort((a, b) => {
      if (sortBy === "units") return b.units_sold - a.units_sold;
      if (sortBy === "profit") return b.estimated_profit - a.estimated_profit;
      return b.revenue - a.revenue;
    });

  const topSellers = [...metrics].sort((a, b) => b.units_sold - a.units_sold).slice(0, 3);
  const lowStockProducts = metrics.filter((m) => m.needs_restocking);

  return (
    <div className="space-y-8 max-w-7xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-6">
        <div>
          <div className="flex items-center gap-2">
            <Link
              href="/admin/analytics"
              className="text-xs font-semibold text-[#788397] hover:text-primary transition-colors flex items-center gap-1"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Overview</span>
            </Link>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-content-primary tracking-tight mt-1">
            Product Sales & Profit Velocity
          </h1>
          <p className="text-xs text-content-secondary mt-1">
            Analyze bestseller velocity, return rates, product margins, and stock replenishment triggers.
          </p>
        </div>

        <Link
          href="/admin/reports"
          className="px-3.5 py-2 rounded-xl bg-surface border border-border hover:bg-slate-50 text-xs font-bold text-content-primary shadow-soft flex items-center gap-2 self-start sm:self-auto"
        >
          <Download className="w-3.5 h-3.5 text-primary" />
          <span>Export Product Sales</span>
        </Link>
      </div>

      {/* Top Highlights */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Top 3 Bestsellers */}
        <div className="p-5 rounded-3xl bg-surface border border-border shadow-soft space-y-3">
          <div className="flex items-center gap-2 text-primary font-bold text-xs uppercase tracking-wider">
            <Sparkles className="w-4 h-4" />
            Top Velocity Bestsellers
          </div>
          <div className="space-y-2">
            {topSellers.map((ts, idx) => (
              <div key={ts.product_id} className="flex justify-between items-center text-xs">
                <span className="truncate max-w-[180px] font-semibold text-content-primary">
                  {idx + 1}. {ts.product_name}
                </span>
                <span className="font-mono font-bold text-primary">{ts.units_sold} sold</span>
              </div>
            ))}
          </div>
        </div>

        {/* Low Stock Replenishment Warning */}
        <div className="p-5 rounded-3xl bg-surface border border-border shadow-soft space-y-3">
          <div className="flex items-center gap-2 text-amber-600 font-bold text-xs uppercase tracking-wider">
            <AlertTriangle className="w-4 h-4" />
            Restock Alerts ({lowStockProducts.length})
          </div>
          {lowStockProducts.length === 0 ? (
            <p className="text-xs text-emerald-700 font-medium">All catalog models comfortably stocked.</p>
          ) : (
            <div className="space-y-1.5 text-xs">
              {lowStockProducts.slice(0, 3).map((lp) => (
                <div key={lp.product_id} className="flex justify-between items-center">
                  <span className="truncate max-w-[180px] text-content-secondary">{lp.product_name}</span>
                  <span className="font-mono text-rose-600 font-bold">{lp.current_stock} left</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Total Catalog Revenue */}
        <div className="p-5 rounded-3xl bg-surface border border-border shadow-soft space-y-3">
          <div className="flex items-center gap-2 text-emerald-600 font-bold text-xs uppercase tracking-wider">
            <TrendingUp className="w-4 h-4" />
            Catalog Profit Potential
          </div>
          <div className="space-y-1">
            <span className="text-2xl font-mono font-extrabold text-content-primary">
              ₹{metrics.reduce((sum, m) => sum + m.revenue, 0).toLocaleString("en-IN")}
            </span>
            <p className="text-[11px] text-content-secondary">
              Estimated Total Profit: ₹
              {metrics.reduce((sum, m) => sum + m.estimated_profit, 0).toLocaleString("en-IN")}
            </p>
          </div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-content-secondary absolute left-3.5 top-3" />
          <input
            type="text"
            placeholder="Search by product name, slug, or category..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 rounded-2xl bg-surface border border-border text-xs focus:outline-none focus:border-primary shadow-soft"
          />
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="px-4 py-2.5 rounded-2xl bg-surface border border-border text-xs focus:outline-none focus:border-primary shadow-soft"
        >
          <option value="">All Product Categories</option>
          <option value="Home Decor">Home Decor</option>
          <option value="Desk Accessories">Desk Accessories</option>
          <option value="Everyday Products">Everyday Products</option>
          <option value="Miniatures & Gifts">Miniatures & Gifts</option>
        </select>

        <div className="inline-flex rounded-2xl bg-surface border border-border p-1 text-xs font-semibold shadow-soft">
          {(["revenue", "units", "profit"] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSortBy(s)}
              className={`px-3 py-1.5 rounded-xl capitalize transition-all ${
                sortBy === s ? "bg-primary text-white shadow-soft" : "text-content-secondary hover:text-content-primary"
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {/* Products Table */}
      {loading ? (
        <div className="py-20 text-center space-y-3">
          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs text-content-secondary">Loading product metrics...</p>
        </div>
      ) : filteredMetrics.length === 0 ? (
        <div className="p-12 text-center bg-surface border border-border rounded-3xl space-y-2">
          <p className="text-xs font-bold text-content-primary">No products found matching criteria</p>
        </div>
      ) : (
        <div className="rounded-3xl bg-surface border border-border overflow-hidden shadow-soft">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FAFBFD] border-b border-border text-[#788397] font-bold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3.5 px-4">Product Name</th>
                  <th className="py-3.5 px-4">Category</th>
                  <th className="py-3.5 px-4 text-center">Units Sold</th>
                  <th className="py-3.5 px-4 text-right">Revenue (INR)</th>
                  <th className="py-3.5 px-4 text-right">Estimated Profit</th>
                  <th className="py-3.5 px-4 text-center">Stock Level</th>
                  <th className="py-3.5 px-4 text-center">Restock Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredMetrics.map((item) => (
                  <tr key={item.product_id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-3.5 px-4">
                      <Link
                        href={`/products/${item.slug}`}
                        className="font-bold text-content-primary hover:text-primary transition-colors block"
                      >
                        {item.product_name}
                      </Link>
                      <span className="font-mono text-[10px] text-content-secondary">{item.slug}</span>
                    </td>
                    <td className="py-3.5 px-4 text-content-secondary">{item.category}</td>
                    <td className="py-3.5 px-4 text-center font-mono font-bold text-content-primary">
                      {item.units_sold}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-bold text-content-primary">
                      ₹{item.revenue.toLocaleString("en-IN")}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-bold text-emerald-600">
                      ₹{item.estimated_profit.toLocaleString("en-IN")}
                    </td>
                    <td className="py-3.5 px-4 text-center font-mono">
                      <span
                        className={`font-bold ${
                          item.current_stock <= 0
                            ? "text-rose-600"
                            : item.needs_restocking
                            ? "text-amber-600"
                            : "text-content-primary"
                        }`}
                      >
                        {item.current_stock}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      {item.needs_restocking ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                          <AlertTriangle className="w-3 h-3" />
                          Restock Needed
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <CheckCircle2 className="w-3 h-3" />
                          Healthy Stock
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

