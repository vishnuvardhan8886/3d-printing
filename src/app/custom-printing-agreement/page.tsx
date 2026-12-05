import React from "react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { getBusinessSettings } from "@/lib/settingsStore";
import { Layers, AlertCircle } from "lucide-react";
import { Metadata } from "next";
import { BRAND_CONFIG } from "@/config/brand";

export const metadata: Metadata = {
  title: `Custom 3D Printing Agreement — ${BRAND_CONFIG.name}`,
  description: "Manufacturing standards, engineering tolerances, cosmetic finishes, and two-stage payment terms for on-demand 3D printing.",
};

export default async function CustomPrintingAgreementPage() {
  const settings = await getBusinessSettings();

  return (
    <div className="min-h-screen flex flex-col bg-background text-content-primary">
      <Navbar />

      <main className="flex-1 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-8">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-accent-blue/50 text-primary text-xs font-semibold mb-3 border border-border">
            <Layers className="w-3.5 h-3.5" />
            <span>Additive Manufacturing Specifications</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-content-primary tracking-tight">
            Custom 3D Printing Service Agreement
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
              {settings.legal_disclaimer || `These additive manufacturing specifications reflect the operational guidelines of ${BRAND_CONFIG.name} and are held in draft status pending final legal counsel review by the business owner.`}
            </p>
          </div>
        </div>

        {/* Content Card */}
        <div className="p-8 sm:p-10 rounded-3xl bg-surface border border-border shadow-soft space-y-6 text-xs text-content-secondary leading-relaxed">
          <div className="whitespace-pre-line font-sans text-sm text-content-primary space-y-4">
            {settings.custom_printing_agreement}
          </div>

          <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 pt-4">
            <h4 className="text-xs font-bold text-content-primary uppercase tracking-wider">
              Summary of Customer Rights & Responsibilities
            </h4>
            <ul className="list-disc list-inside space-y-1 text-xs">
              <li>You retain 100% intellectual property ownership of your submitted digital geometry.</li>
              <li>Bounding box dimensions shown in our online 3D viewer are geometric estimations; final slicing accounts for wall thickness and orientation.</li>
              <li>A 50% advance deposit secures dedicated spool allocation and locks your print in the machine queue.</li>
              <li>The 50% balance payment is due only after the print passes all 8 points of our physical quality inspection.</li>
            </ul>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
