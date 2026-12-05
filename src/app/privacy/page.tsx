import React from "react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { getBusinessSettings } from "@/lib/settingsStore";
import { Lock, AlertCircle } from "lucide-react";
import { Metadata } from "next";
import { BRAND_CONFIG } from "@/config/brand";

export const metadata: Metadata = {
  title: `Privacy & CAD Confidentiality — ${BRAND_CONFIG.name}`,
  description: `How ${BRAND_CONFIG.name} protects customer CAD files, personal contact information, and billing records.`,
};

export default async function PrivacyPage() {
  const settings = await getBusinessSettings();

  return (
    <div className="min-h-screen flex flex-col bg-background text-content-primary">
      <Navbar />

      <main className="flex-1 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-8">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-accent-blue/50 text-primary text-xs font-semibold mb-3 border border-border">
            <Lock className="w-3.5 h-3.5" />
            <span>Data Protection & IP Integrity</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-content-primary tracking-tight">
            Privacy & CAD Confidentiality Policy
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
              {settings.legal_disclaimer || `These privacy disclosures reflect the data handling standards of ${BRAND_CONFIG.name} and are held in draft status pending final legal counsel review by the business owner.`}
            </p>
          </div>
        </div>

        {/* Content Card */}
        <div className="p-8 sm:p-10 rounded-3xl bg-surface border border-border shadow-soft space-y-6 text-xs text-content-secondary leading-relaxed">
          <div className="whitespace-pre-line font-sans text-sm text-content-primary space-y-4">
            {settings.privacy_policy}
          </div>

          <div className="pt-6 border-t border-border space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-content-primary">
              Data & Confidentiality Inquiries
            </h4>
            <p className="text-xs">
              To request deletion of your uploaded CAD models or personal account data, please contact our data administrator at{" "}
              <a href={`mailto:${settings.support_email || BRAND_CONFIG.supportEmail}`} className="text-primary font-semibold hover:underline">
                {settings.support_email || BRAND_CONFIG.supportEmail}
              </a>.
            </p>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
