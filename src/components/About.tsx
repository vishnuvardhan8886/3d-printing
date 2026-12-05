import React from "react";
import { Sparkles } from "lucide-react";
import { BRAND_CONFIG } from "@/config/brand";

export const About: React.FC = () => {
  return (
    <section id="about" className="py-16 sm:py-20 border-t border-border bg-surface">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl mx-auto text-center space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-accent-mint text-content-primary text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
            <span>OUR VISION</span>
          </div>

          <h2 className="text-3xl sm:text-4xl font-extrabold text-content-primary tracking-tight">
            {BRAND_CONFIG.tagline}
          </h2>

          <p className="text-base sm:text-lg text-content-secondary leading-relaxed font-normal">
            {BRAND_CONFIG.name} is a creative 3D printing and digital manufacturing studio focused on turning digital designs into useful, high-precision, and beautiful physical products.
          </p>

          <p className="text-sm text-content-secondary leading-relaxed">
            We use precision additive manufacturing and eco-friendly biopolymers to produce clean, modern objects that elevate workspaces and daily rituals without unnecessary complexity.
          </p>

          {/* Simple 3 Highlight Pills */}
          <div className="pt-4 grid grid-cols-1 sm:grid-cols-3 gap-4 text-left">
            <div className="p-4 rounded-xl bg-background border border-border">
              <h4 className="text-xs font-bold text-content-primary mb-1">Quality First</h4>
              <p className="text-xs text-content-secondary leading-relaxed">
                Precision layer calibration and fine surface finishing on every single piece.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-background border border-border">
              <h4 className="text-xs font-bold text-content-primary mb-1">Eco-Conscious</h4>
              <p className="text-xs text-content-secondary leading-relaxed">
                Fabricated with sustainable, plant-derived biodegradable PLA materials.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-background border border-border">
              <h4 className="text-xs font-bold text-content-primary mb-1">Thoughtful Design</h4>
              <p className="text-xs text-content-secondary leading-relaxed">
                Clean minimal aesthetics designed to integrate seamlessly into modern spaces.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
