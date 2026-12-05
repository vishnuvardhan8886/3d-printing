"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, Sparkles, Layers, Box, Cpu } from "lucide-react";
import { BRAND_CONFIG } from "@/config/brand";

export const Hero: React.FC = () => {
  const [imageFailed, setImageFailed] = useState(false);

  return (
    <section id="home" className="pt-8 pb-16 lg:py-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
          {/* Left Column: Heading & Description */}
          <div className="lg:col-span-6 space-y-6 text-center lg:text-left">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-accent-blue text-content-primary text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5 text-primary" />
              <span>PRECISION ADDITIVE FABRICATION</span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-content-primary leading-[1.15]">
              Turning Ideas{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-[#49658D]">
                Into Reality.
              </span>
            </h1>

            <p className="text-base sm:text-lg text-content-secondary leading-relaxed max-w-xl mx-auto lg:mx-0">
              {BRAND_CONFIG.description}
            </p>

            {/* Buttons */}
            <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3 sm:gap-4 pt-2">
              <Link
                href="/products"
                className="w-full sm:w-auto px-7 py-3.5 rounded-xl bg-primary text-white font-semibold text-sm hover:bg-primary-hover transition-colors shadow-soft flex items-center justify-center gap-2 group"
              >
                <span>Explore Products</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </Link>

              <Link
                href="/custom-print"
                className="w-full sm:w-auto px-7 py-3.5 rounded-xl bg-surface text-content-primary font-semibold text-sm border border-border hover:bg-slate-50 transition-colors shadow-soft flex items-center justify-center gap-2"
              >
                <Layers className="w-4 h-4 text-primary" />
                <span>Request Custom Printing</span>
              </Link>
            </div>
          </div>

          {/* Right Column: High Quality Visual Showcase */}
          <div className="lg:col-span-6">
            <div className="relative rounded-3xl overflow-hidden bg-gradient-to-br from-slate-100 via-slate-50 to-blue-50/40 border border-border shadow-soft-lg aspect-[4/3] sm:aspect-[16/11] flex items-center justify-center">
              {!imageFailed ? (
                <img
                  src="/images/hero-showcase.svg"
                  alt="VIFORGE 3D printed objects and design collection"
                  width={1200}
                  height={825}
                  className="w-full h-full object-cover transition-opacity duration-300"
                  onError={() => setImageFailed(true)}
                />
              ) : (
                /* Fallback vector showcase if static asset is blocked */
                <div className="w-full h-full p-8 flex flex-col items-center justify-center text-center space-y-4 bg-gradient-to-br from-[#1E293B] to-[#0F172A] text-white">
                  <div className="p-4 rounded-2xl bg-white/10 backdrop-blur-md ring-1 ring-white/20">
                    <Box className="w-12 h-12 text-blue-400 animate-pulse" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold tracking-tight">VIFORGE 3D Studio</h3>
                    <p className="text-sm text-slate-300 max-w-sm mt-1">
                      0.12mm Ultra-Fine Additive Manufacturing & Precision Prototyping
                    </p>
                  </div>
                  <div className="flex items-center gap-4 text-xs text-slate-400 pt-2">
                    <span className="flex items-center gap-1.5"><Cpu className="w-3.5 h-3.5 text-cyan-400" /> Eco PLA / PETG / ABS</span>
                    <span className="w-1.5 h-1.5 rounded-full bg-slate-600" />
                    <span>Calibrated Slicing</span>
                  </div>
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/15 via-transparent to-transparent pointer-events-none" />

              {/* Minimal floating badge */}
              <div className="absolute bottom-4 left-4 px-3.5 py-1.5 rounded-xl bg-white/95 backdrop-blur-md border border-border text-xs font-medium text-content-primary shadow-soft">
                <span>VIFORGE 3D Studio • Precision Additive Prototyping</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
