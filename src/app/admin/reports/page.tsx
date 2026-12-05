"use client";

import React, { useState } from "react";
import {
  FileSpreadsheet,
  Download,
  Box,
  Users,
  FileQuestion,
  Receipt,
  ShoppingBag,
  CreditCard,
  TrendingUp,
  Scale,
  Cpu,
  AlertTriangle,
  Star,
  DollarSign,
  Calendar,
  FileText,
} from "lucide-react";

export default function AdminReportsPage() {
  const [downloading, setDownloading] = useState<string | null>(null);
  // TODO: migrate xlsx → exceljs (GHSA-4r6h-8v6p-xvw6)
  const [format, setFormat] = useState<"xlsx" | "csv">("xlsx");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const reports = [
    {
      id: "sales",
      title: "Consolidated Sales Report",
      description: "Order numbers, customer names, subtotals, applied coupons, delivery fees, and amounts paid.",
      icon: DollarSign,
    },
    {
      id: "orders",
      title: "Order Pipeline & Lifecycle",
      description: "Complete order status progression, delivery modes, couriers, and balance receivables.",
      icon: ShoppingBag,
    },
    {
      id: "payments",
      title: "Captured Payments Ledger",
      description: "Razorpay transaction IDs, captured amounts in INR, advance deposits, and settlement status.",
      icon: CreditCard,
    },
    {
      id: "refunds",
      title: "Refunds & Cancellations",
      description: "Cancelled orders, processed refund amounts, cancellation reasons, and timestamps.",
      icon: TrendingUp,
    },
    {
      id: "expenses",
      title: "Operating Expenses Ledger",
      description: "Actual material consumption, fleet electricity, printer maintenance parts, and packaging costs.",
      icon: Scale,
    },
    {
      id: "profit_loss",
      title: "Profit & Loss Statement (P&L)",
      description: "Realized revenues, total expenses, gross margin, net operating profit, and profit margin %.",
      icon: TrendingUp,
    },
    {
      id: "products",
      title: "Products & Performance Report",
      description: "Retail prices, estimated production costs, stock availability, and categories.",
      icon: Box,
    },
    {
      id: "inventory",
      title: "Physical Spool Inventory",
      description: "Remaining stock in grams, purchase costs, storage locations, and low-stock thresholds.",
      icon: Scale,
    },
    {
      id: "purchases",
      title: "Material Purchases History",
      description: "Recorded filament purchases, supplier names, purchase prices, and batch cost per gram.",
      icon: ShoppingBag,
    },
    {
      id: "production",
      title: "3D Print Production Jobs",
      description: "Job cards, assigned printers, confirmed slicer estimates, actual scale weights, and print hours.",
      icon: Cpu,
    },
    {
      id: "scrap_failures",
      title: "Failed Prints & Scrap Audits",
      description: "Logged print failures, wasted grams, failure causes, and technician remarks.",
      icon: AlertTriangle,
    },
    {
      id: "reviews",
      title: "Customer Reviews & Ratings",
      description: "Verified purchase reviews, 1-5 star ratings, customer feedback, and admin responses.",
      icon: Star,
    },
  ];

  const handleDownload = async (reportId: string) => {
    try {
      setDownloading(reportId);
      let url = `/api/admin/reports?type=${reportId}&format=${format}`;
      if (startDate) url += `&startDate=${encodeURIComponent(startDate)}`;
      if (endDate) url += `&endDate=${encodeURIComponent(endDate)}`;

      const response = await fetch(url);
      if (!response.ok) {
        throw new Error("Failed to generate report");
      }

      const blob = await response.blob();
      const downloadUrl = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = downloadUrl;
      link.download = `viforge-${reportId}-${new Date().toISOString().slice(0, 10)}.${format}`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(downloadUrl);
    } catch (err: any) {
      alert(err.message || "Download failed");
    } finally {
      setDownloading(null);
    }
  };

  return (
    <div className="space-y-8 max-w-7xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-6">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-primary uppercase tracking-wider bg-primary/10 px-2.5 py-0.5 rounded-md">
              Data Exports & Auditing
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-content-primary tracking-tight mt-1">
            Downloadable Business & Financial Reports
          </h1>
          <p className="text-xs text-content-secondary mt-1">
            Generate audit-ready spreadsheets in Microsoft Excel (.xlsx) or CSV format with INR currency formatting and customer privacy masking.
          </p>
        </div>

        {/* Format Selector */}
        <div className="flex items-center gap-2 bg-surface border border-border p-1 rounded-2xl shadow-soft">
          <button
            type="button"
            onClick={() => setFormat("xlsx")}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
              format === "xlsx"
                ? "bg-primary text-white shadow-soft"
                : "text-content-secondary hover:text-content-primary"
            }`}
          >
            Excel (.xlsx)
          </button>
          <button
            type="button"
            onClick={() => setFormat("csv")}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
              format === "csv"
                ? "bg-primary text-white shadow-soft"
                : "text-content-secondary hover:text-content-primary"
            }`}
          >
            CSV (.csv)
          </button>
        </div>
      </div>

      {/* Date Range Filter Bar */}
      <div className="p-4 rounded-2xl bg-surface border border-border shadow-soft flex flex-col sm:flex-row items-center gap-4 text-xs">
        <div className="flex items-center gap-2 text-content-secondary font-semibold shrink-0">
          <Calendar className="w-4 h-4 text-primary" />
          <span>Optional Date Filter:</span>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="px-3 py-1.5 rounded-xl bg-background border border-border text-xs focus:outline-none focus:border-primary"
            placeholder="From"
          />
          <span className="text-content-secondary">to</span>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="px-3 py-1.5 rounded-xl bg-background border border-border text-xs focus:outline-none focus:border-primary"
            placeholder="To"
          />
        </div>

        {(startDate || endDate) && (
          <button
            type="button"
            onClick={() => {
              setStartDate("");
              setEndDate("");
            }}
            className="text-xs text-rose-500 hover:underline font-semibold"
          >
            Clear dates
          </button>
        )}
      </div>

      {/* Reports Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {reports.map((report) => {
          const Icon = report.icon;
          const isDownloading = downloading === report.id;

          return (
            <div
              key={report.id}
              className="p-6 rounded-3xl bg-surface border border-border shadow-soft hover:shadow-soft-md transition-all flex flex-col justify-between space-y-4"
            >
              <div className="space-y-3">
                <div className="w-10 h-10 rounded-2xl bg-[#E5EEFA] text-primary flex items-center justify-center">
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-content-primary">{report.title}</h3>
                  <p className="text-xs text-content-secondary mt-1 leading-relaxed">
                    {report.description}
                  </p>
                </div>
              </div>

              <div className="pt-3 border-t border-border flex items-center justify-between">
                <span className="text-[10px] font-mono font-bold uppercase text-content-secondary">
                  Format: {format.toUpperCase()}
                </span>
                <button
                  type="button"
                  onClick={() => handleDownload(report.id)}
                  disabled={isDownloading}
                  className="px-4 py-2 rounded-xl bg-primary text-white font-bold text-xs shadow-soft hover:bg-primary-hover disabled:opacity-50 transition-all flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{isDownloading ? "Generating..." : `Download`}</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
