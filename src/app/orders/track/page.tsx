"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Package, Search, ArrowRight, ShieldCheck, Truck, Sparkles } from "lucide-react";

export default function OrderTrackLookupPage() {
  const [orderQuery, setOrderQuery] = useState("");
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const handleTrack = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = orderQuery.trim();
    if (!clean) {
      setError("Please enter your Order Number (e.g. FR-ORD-00101) or AWB Tracking Number.");
      return;
    }
    setError(null);
    router.push(`/orders/track/${encodeURIComponent(clean)}`);
  };

  return (
    <div className="min-h-screen flex flex-col bg-background text-content-primary">
      <Navbar />

      <main className="flex-1 max-w-3xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-12 sm:py-20 space-y-10">
        <div className="text-center space-y-3">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-accent-blue/50 text-primary text-xs font-semibold border border-border">
            <Truck className="w-3.5 h-3.5" />
            <span>Real-Time Production & Dispatch Tracking</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-content-primary tracking-tight">
            Track Your 3D Print Order
          </h1>
          <p className="text-sm text-content-secondary max-w-md mx-auto leading-relaxed">
            Enter your Order Number or courier AWB tracking code to view your live manufacturing stage, quality inspection clearance, and delivery updates.
          </p>
        </div>

        {/* Lookup Box */}
        <div className="p-8 sm:p-10 rounded-3xl bg-surface border border-border shadow-soft space-y-6">
          <form onSubmit={handleTrack} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-content-primary uppercase tracking-wider block">
                Order Number or AWB Consignment Code
              </label>
              <div className="relative">
                <input
                  type="text"
                  required
                  value={orderQuery}
                  onChange={(e) => {
                    setOrderQuery(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="e.g. FR-ORD-00101 or BLU9821381290"
                  className="w-full px-4 py-3.5 pl-11 rounded-2xl bg-background border border-border font-mono font-semibold text-sm focus:outline-none focus:border-primary shadow-xs transition-colors"
                />
                <Search className="w-5 h-5 text-content-secondary absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            {error && (
              <p className="text-xs font-semibold text-rose-600 animate-in fade-in">
                {error}
              </p>
            )}

            <button
              type="submit"
              className="w-full py-3.5 rounded-2xl bg-primary hover:bg-primary-hover text-white text-xs font-bold shadow-soft transition-all flex items-center justify-center gap-2"
            >
              <span>Track Live Status</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="pt-6 border-t border-border grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs text-content-secondary">
            <div>
              <strong className="block text-content-primary mb-0.5">Ready-Made Prints</strong>
              <span>Check packaging status and courier dispatch tracking.</span>
            </div>
            <div>
              <strong className="block text-content-primary mb-0.5">Custom Print Jobs</strong>
              <span>Track G-code slicing, bed printing, and 8-point QC stages.</span>
            </div>
            <div>
              <strong className="block text-content-primary mb-0.5">Studio Collection</strong>
              <span>Retrieve your 6-digit pickup PIN for Bengaluru studio release.</span>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}

