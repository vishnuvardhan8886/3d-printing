import React from "react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { getBusinessSettings } from "@/lib/settingsStore";
import { Truck, AlertCircle } from "lucide-react";
import { Metadata } from "next";
import { BRAND_CONFIG } from "@/config/brand";

export const metadata: Metadata = {
  title: `Shipping & Delivery Policy — ${BRAND_CONFIG.name}`,
  description: `Packaging standards, transit times, courier partners, and local studio pickup terms for ${BRAND_CONFIG.name}.`,
};

export default async function ShippingPolicyPage() {
  const settings = await getBusinessSettings();

  return (
    <div className="min-h-screen flex flex-col bg-background text-content-primary">
      <Navbar />

      <main className="flex-1 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-8">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-accent-blue/50 text-primary text-xs font-semibold mb-3 border border-border">
            <Truck className="w-3.5 h-3.5" />
            <span>Pan-India Logistics & Studio Collection</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-content-primary tracking-tight">
            Shipping & Delivery Policy
          </h1>
          <p className="text-xs text-content-secondary mt-1">
            Last updated: {new Date(settings.updated_at).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata" })}
          </p>
        </div>

        {/* Draft Disclaimer Notice */}
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-3">
          <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <strong>Operational Review Notice:</strong>
            <p className="text-[11px] leading-relaxed">
              {settings.legal_disclaimer || `These shipping and delivery terms reflect the operational guidelines of ${BRAND_CONFIG.name} and are held in draft status pending final legal counsel review by the business owner.`}
            </p>
          </div>
        </div>

        {/* Content Card */}
        <div className="p-8 sm:p-10 rounded-3xl bg-surface border border-border shadow-soft space-y-6 text-xs text-content-secondary leading-relaxed">
          <div className="whitespace-pre-line font-sans text-sm text-content-primary space-y-4">
            {settings.shipping_policy}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-6 border-t border-border">
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1">
              <strong className="block text-content-primary text-xs">Standard Flat Shipping</strong>
              <p className="text-xs">₹{settings.flat_shipping_fee} flat fee across India on all orders below ₹{settings.free_shipping_threshold}.</p>
            </div>
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200/80 space-y-1">
              <strong className="block text-emerald-900 text-xs">Complimentary Free Shipping</strong>
              <p className="text-xs text-emerald-800">All orders of ₹{settings.free_shipping_threshold} or more qualify for automated free courier delivery.</p>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
