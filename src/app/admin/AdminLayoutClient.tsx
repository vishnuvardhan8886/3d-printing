"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BrandLogo } from "@/components/brand/BrandLogo";
import {
  LayoutDashboard,
  Box,
  Layers,
  Scale,
  FileQuestion,
  Receipt,
  ShoppingBag,
  CreditCard,
  Truck,
  Users,
  FileSpreadsheet,
  Settings,
  ArrowLeft,
  ExternalLink,
  TrendingUp,
  Cpu,
  Printer,
  Boxes,
  BarChart3,
  Tag,
  MessageSquare,
  LifeBuoy,
  ShieldCheck,
  Rocket,
} from "lucide-react";

export function AdminLayoutClient({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  // If on admin login page, render children cleanly without admin navigation
  if (pathname === "/admin/login" || pathname.startsWith("/admin/login/")) {
    return <>{children}</>;
  }

  const navigation = [
    { name: "Overview", href: "/admin", icon: LayoutDashboard },
    { name: "Launch Readiness", href: "/admin/launch-readiness", icon: Rocket },
    { name: "System Readiness", href: "/admin/system-health", icon: ShieldCheck },
    { name: "BI Analytics", href: "/admin/analytics", icon: BarChart3 },
    { name: "Product Sales", href: "/admin/analytics/products", icon: TrendingUp },
    { name: "Production Hub", href: "/admin/production", icon: Cpu },
    { name: "3D Printers", href: "/admin/printers", icon: Printer },
    { name: "Material Inventory", href: "/admin/inventory", icon: Boxes },
    { name: "Marketing & Coupons", href: "/admin/marketing", icon: Tag },
    { name: "Customer Reviews", href: "/admin/reviews", icon: MessageSquare },
    { name: "Support Tickets", href: "/admin/support", icon: LifeBuoy },
    { name: "Products", href: "/admin/products", icon: Box },
    { name: "Categories", href: "/admin/categories", icon: Layers },
    { name: "Materials & Spools", href: "/admin/materials", icon: Scale },
    { name: "Market Prices", href: "/admin/material-prices", icon: TrendingUp },
    { name: "Custom Requests", href: "/admin/requests", icon: FileQuestion },
    { name: "Quotations", href: "/admin/quotations", icon: Receipt },
    { name: "Orders", href: "/admin/orders", icon: ShoppingBag },
    { name: "Payments", href: "/admin/payments", icon: CreditCard },
    { name: "Delivery & Pickup", href: "/admin/delivery", icon: Truck },
    { name: "Customers", href: "/admin/customers", icon: Users },
    { name: "Reports (Excel & CSV)", href: "/admin/reports", icon: FileSpreadsheet },
    { name: "Settings", href: "/admin/settings", icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col md:flex-row text-content-primary">
      {/* Sidebar */}
      <aside className="w-full md:w-64 bg-surface border-r border-border shrink-0 flex flex-col justify-between">
        <div>
          {/* Brand & Mode */}
          <div className="p-6 border-b border-border flex items-center justify-between">
            <BrandLogo href="/admin" variant="admin" size="md" />
          </div>

          {/* Navigation Links */}
          <nav className="p-4 space-y-1">
            {navigation.map((item) => {
              const Icon = item.icon;
              const isActive =
                item.href === "/admin"
                  ? pathname === "/admin"
                  : pathname.startsWith(item.href);

              return (
                <Link
                  key={item.name}
                  href={item.href}
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
                    isActive
                      ? "bg-accent-blue text-content-primary"
                      : "text-content-secondary hover:text-content-primary hover:bg-slate-50"
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.name}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Storefront return link */}
        <div className="p-4 border-t border-border">
          <Link
            href="/"
            className="flex items-center justify-between p-2.5 rounded-xl border border-border text-xs font-semibold text-content-secondary hover:text-content-primary hover:bg-slate-50 transition-colors"
          >
            <span className="flex items-center gap-2">
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Storefront</span>
            </span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
        </div>
      </aside>

      {/* Main Admin Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-surface border-b border-border px-6 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-content-secondary uppercase tracking-wider">Management Console</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="px-2.5 py-1 rounded-full bg-accent-mint text-emerald-800 text-[11px] font-bold">
              Admin Session
            </span>
          </div>
        </header>

        <main className="flex-1 p-6 md:p-8 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
