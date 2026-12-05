"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { DashboardStats } from "@/types/database";
import {
  Box,
  FileQuestion,
  Receipt,
  ShoppingBag,
  Clock,
  IndianRupee,
  TrendingUp,
  Plus,
  ArrowRight,
  RefreshCw,
} from "lucide-react";

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<DashboardStats>({
    totalProducts: 8,
    newCustomRequests: 0,
    pendingQuotations: 0,
    activeOrders: 0,
    pendingAdvancePayments: 0,
    remainingBalances: 0,
    totalRevenue: 0,
  });
  const [loading, setLoading] = useState(true);

  const fetchStats = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/stats");
      const json = await res.json();
      if (json.stats) {
        setStats(json.stats);
      }
    } catch (err) {
      console.warn("Could not fetch stats, using default", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  const cards = [
    {
      label: "Total Products",
      value: stats.totalProducts,
      icon: Box,
      href: "/admin/products",
      bg: "bg-accent-blue",
      color: "text-content-primary",
      desc: "Live in store catalog",
    },
    {
      label: "New Custom Requests",
      value: stats.newCustomRequests,
      icon: FileQuestion,
      href: "/admin/requests",
      bg: "bg-accent-lavender",
      color: "text-purple-700",
      desc: "Awaiting review & CAD check",
    },
    {
      label: "Pending Quotations",
      value: stats.pendingQuotations,
      icon: Receipt,
      href: "/admin/quotations",
      bg: "bg-amber-100",
      color: "text-amber-800",
      desc: "Drafts or sent to customers",
    },
    {
      label: "Active Production Orders",
      value: stats.activeOrders,
      icon: ShoppingBag,
      href: "/admin/orders",
      bg: "bg-accent-mint",
      color: "text-emerald-800",
      desc: "In printing, QC or packing",
    },
    {
      label: "Pending Advance Payments",
      value: stats.pendingAdvancePayments,
      icon: Clock,
      href: "/admin/orders?status=awaiting_advance",
      bg: "bg-rose-100",
      color: "text-rose-800",
      desc: "Waiting for 50% Razorpay deposit",
    },
    {
      label: "Remaining Balances Due",
      value: `₹${stats.remainingBalances.toLocaleString("en-IN")}`,
      icon: IndianRupee,
      href: "/admin/payments",
      bg: "bg-slate-100",
      color: "text-content-primary",
      desc: "Due before final courier dispatch",
    },
    {
      label: "Total Revenue Captured",
      value: `₹${stats.totalRevenue.toLocaleString("en-IN")}`,
      icon: TrendingUp,
      href: "/admin/payments",
      bg: "bg-emerald-100",
      color: "text-emerald-800",
      desc: "Verified through Razorpay gateway",
    },
  ];

  return (
    <div className="space-y-8">
      {/* Title & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-content-primary tracking-tight">
            Dashboard Overview
          </h1>
          <p className="text-xs text-content-secondary mt-1">
            Real-time business performance, order pipelines, and pending quotation queues.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={fetchStats}
            className="p-2 rounded-xl border border-border bg-surface text-content-secondary hover:text-content-primary transition-colors text-xs flex items-center gap-1.5 shadow-soft"
            title="Refresh data"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>

          <Link
            href="/admin/products/new"
            className="px-4 py-2 rounded-xl bg-primary text-white text-xs font-semibold hover:bg-primary-hover transition-colors shadow-soft flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add New Product</span>
          </Link>
        </div>
      </div>

      {/* 7 KPI Metric Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
        {cards.map((card, idx) => {
          const Icon = card.icon;
          return (
            <Link
              key={idx}
              href={card.href}
              className="p-5 rounded-2xl bg-surface border border-border shadow-soft hover:shadow-soft-md transition-all duration-200 flex flex-col justify-between group"
            >
              <div className="flex items-start justify-between mb-4">
                <span className="text-xs font-semibold text-content-secondary">{card.label}</span>
                <div className={`p-2 rounded-xl ${card.bg} ${card.color}`}>
                  <Icon className="w-4 h-4" />
                </div>
              </div>

              <div>
                <span className="text-2xl font-extrabold text-content-primary tracking-tight block">
                  {card.value}
                </span>
                <span className="text-[11px] text-content-secondary block mt-1">
                  {card.desc}
                </span>
              </div>

              <div className="pt-3 mt-4 border-t border-border flex items-center justify-between text-[11px] text-content-secondary group-hover:text-primary transition-colors">
                <span className="font-medium">View details</span>
                <ArrowRight className="w-3 h-3 group-hover:translate-x-1 transition-transform" />
              </div>
            </Link>
          );
        })}
      </div>

      {/* Quick Access Workflow Hub */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Quotation & Custom Orders Action Box */}
        <div className="p-6 rounded-3xl bg-surface border border-border shadow-soft space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-content-primary">Custom Fabrication Pipeline</h3>
            <span className="text-xs text-content-secondary">3D Printing Workflow</span>
          </div>

          <p className="text-xs text-content-secondary leading-relaxed">
            When customers submit 3D models or sketches at <code className="bg-slate-100 px-1 py-0.5 rounded">/custom-print</code>, they appear in Custom Requests. You can inspect the CAD mesh, calculate slicer material weight & machine run hours, and issue a formal quotation.
          </p>

          <div className="grid grid-cols-2 gap-3 pt-2">
            <Link
              href="/admin/requests"
              className="p-3 rounded-xl bg-background border border-border hover:border-primary/50 text-xs font-semibold text-content-primary transition-colors flex items-center justify-between"
            >
              <span>Incoming Requests</span>
              <ArrowRight className="w-3.5 h-3.5 text-content-secondary" />
            </Link>
            <Link
              href="/admin/quotations"
              className="p-3 rounded-xl bg-background border border-border hover:border-primary/50 text-xs font-semibold text-content-primary transition-colors flex items-center justify-between"
            >
              <span>Manage Quotes</span>
              <ArrowRight className="w-3.5 h-3.5 text-content-secondary" />
            </Link>
          </div>
        </div>

        {/* Product Catalog & Reports Box */}
        <div className="p-6 rounded-3xl bg-surface border border-border shadow-soft space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-content-primary">Store & Financial Reports</h3>
            <span className="text-xs text-content-secondary">PostgreSQL & Excel</span>
          </div>

          <p className="text-xs text-content-secondary leading-relaxed">
            Manage your ready-made product inventory without touching source code. Generate on-demand Excel spreadsheets for product inventory, customer ledgers, order records, and Razorpay payment history.
          </p>

          <div className="grid grid-cols-2 gap-3 pt-2">
            <Link
              href="/admin/products"
              className="p-3 rounded-xl bg-background border border-border hover:border-primary/50 text-xs font-semibold text-content-primary transition-colors flex items-center justify-between"
            >
              <span>Catalog Management</span>
              <ArrowRight className="w-3.5 h-3.5 text-content-secondary" />
            </Link>
            <Link
              href="/admin/reports"
              className="p-3 rounded-xl bg-background border border-border hover:border-primary/50 text-xs font-semibold text-content-primary transition-colors flex items-center justify-between"
            >
              <span>Export Excel Reports</span>
              <ArrowRight className="w-3.5 h-3.5 text-content-secondary" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

