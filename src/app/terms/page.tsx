import React from "react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { getBusinessSettings } from "@/lib/settingsStore";
import { FileText, AlertCircle } from "lucide-react";
import { Metadata } from "next";
import { BRAND_CONFIG } from "@/config/brand";

export const metadata: Metadata = {
  title: `Terms of Service — ${BRAND_CONFIG.name}`,
  description: `Official terms and conditions governing purchases, CAD model submissions, and services on ${BRAND_CONFIG.name}.`,
};

export default async function TermsPage() {
  const settings = await getBusinessSettings();

  return (
    <div className="min-h-screen flex flex-col bg-background text-content-primary">
      <Navbar />

      <main className="flex-1 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-8">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-accent-blue/50 text-primary text-xs font-semibold mb-3 border border-border">
            <FileText className="w-3.5 h-3.5" />
            <span>Legal Disclosures & Agreements</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-content-primary tracking-tight">
            Terms of Service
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
              {settings.legal_disclaimer || `These terms reflect the operational guidelines of ${BRAND_CONFIG.name} and are held in draft status pending final legal counsel review by the business owner.`}
            </p>
          </div>
        </div>

        {/* Content Card */}
        <div className="p-8 sm:p-10 rounded-3xl bg-surface border border-border shadow-soft space-y-6 text-xs text-content-secondary leading-relaxed">
          <div className="whitespace-pre-line font-sans text-sm text-content-primary space-y-4">
            {settings.terms_conditions}
          </div>

          <div className="pt-6 border-t border-border space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-content-primary">
              Studio Entity Information
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <div>
                <strong>Brand Name:</strong> {settings.business_name || BRAND_CONFIG.name}
              </div>
              <div>
                <strong>Legal Entity:</strong> {settings.legal_business_name || BRAND_CONFIG.legalNameDraft}
              </div>
              <div>
                <strong>Studio Address:</strong> {settings.studio_address || `${BRAND_CONFIG.studio.line1}, ${BRAND_CONFIG.studio.city}`}
              </div>
              <div>
                <strong>Support Contact:</strong> {settings.support_email || BRAND_CONFIG.supportEmail}
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
