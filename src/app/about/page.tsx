import React from "react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Sparkles, Layers, ShieldCheck, Cpu, CheckCircle2, ArrowRight } from "lucide-react";
import Link from "next/link";
import { Metadata } from "next";
import { BRAND_CONFIG } from "@/config/brand";

export const metadata: Metadata = {
  title: `About Us — ${BRAND_CONFIG.name}`,
  description: `Learn about ${BRAND_CONFIG.name}'s craft, sustainable materials, precision 3D printing technology, and studio standards.`,
};

export default function AboutPage() {
  return (
    <div className="min-h-screen flex flex-col bg-background text-content-primary">
      <Navbar />

      <main className="flex-1 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-12">
        {/* Header */}
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-accent-blue/50 text-primary text-xs font-semibold border border-border">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Modern Additive Manufacturing</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-content-primary tracking-tight">
            Crafting the Physical from the Digital
          </h1>
          <p className="text-sm text-content-secondary leading-relaxed">
            {BRAND_CONFIG.name} is a design-forward 3D printing studio based in Bengaluru, India. We blend digital computational geometry with high-grade engineering polymers to build tactile, beautiful, and purposeful objects for modern living.
          </p>
        </div>

        {/* Feature Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-6 rounded-3xl bg-surface border border-border shadow-soft space-y-3">
            <div className="w-10 h-10 rounded-2xl bg-accent-mint text-emerald-800 flex items-center justify-center font-bold">
              <Layers className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-content-primary">Precision Layer Slicing</h3>
            <p className="text-xs text-content-secondary leading-relaxed">
              Every design is oriented, sliced, and tuned to minimize visible layer seams and eliminate structural weak points. We calibrate nozzle extrusion down to 0.12mm layer resolutions.
            </p>
          </div>

          <div className="p-6 rounded-3xl bg-surface border border-border shadow-soft space-y-3">
            <div className="w-10 h-10 rounded-2xl bg-accent-blue text-primary flex items-center justify-center font-bold">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-content-primary">Industrial Polymers</h3>
            <p className="text-xs text-content-secondary leading-relaxed">
              We print exclusively using high-consistency filaments: biodegradable Eco PLA for architectural items, impact-resistant PETG for functional brackets, and engineering resins for high-detail miniatures.
            </p>
          </div>

          <div className="p-6 rounded-3xl bg-surface border border-border shadow-soft space-y-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-50 text-amber-700 flex items-center justify-center font-bold">
              <Cpu className="w-5 h-5" />
            </div>
            <h3 className="text-base font-bold text-content-primary">Calibrated Studio Fleet</h3>
            <p className="text-xs text-content-secondary leading-relaxed">
              Our studio operates high-speed direct-drive and enclosed printers equipped with direct input shaping, resonance compensation, and automatic bed leveling for sub-millimeter repeatable accuracy.
            </p>
          </div>
        </div>

        {/* Studio Values */}
        <div className="p-8 sm:p-10 rounded-3xl bg-surface border border-border shadow-soft space-y-6">
          <h2 className="text-xl sm:text-2xl font-bold text-content-primary">
            Our Studio Standards & Promise
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <strong className="block text-content-primary mb-0.5">8-Point Quality Inspection</strong>
                <span className="text-content-secondary">Every print passes a rigorous inspection covering dimensional accuracy, layer adhesion, clean support removal, and weight verification.</span>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <strong className="block text-content-primary mb-0.5">100% CAD Confidentiality</strong>
                <span className="text-content-secondary">Custom CAD files submitted for printing remain your exclusive intellectual property and are never shared or published.</span>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <strong className="block text-content-primary mb-0.5">Two-Stage Honest Pricing</strong>
                <span className="text-content-secondary">Transparent 50% advance to reserve machine time and material, with the final 50% collected only after your print passes inspection.</span>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <strong className="block text-content-primary mb-0.5">Insured Pan-India Logistics</strong>
                <span className="text-content-secondary">Carefully cushioned in anti-static bubble wrap and desiccant packs, with live AWB tracking and local Bengaluru studio collection options.</span>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-border flex flex-wrap items-center justify-between gap-4">
            <p className="text-xs text-content-secondary">
              Looking to bring your custom 3D model to life?
            </p>
            <Link
              href="/custom-print"
              className="px-5 py-2.5 rounded-xl bg-primary text-white text-xs font-semibold hover:bg-primary-hover transition-colors flex items-center gap-2 shadow-soft"
            >
              <span>Get an Instant Quote</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
