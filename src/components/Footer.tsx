import React from "react";
import Link from "next/link";
import { Mail, Phone, MapPin, Instagram, Linkedin, Twitter } from "lucide-react";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { BRAND_CONFIG } from "@/config/brand";

export const Footer: React.FC = () => {
  return (
    <footer className="border-t border-border bg-surface text-content-primary">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-8">
          {/* Logo & Description (2 cols on md) */}
          <div className="md:col-span-2 space-y-3">
            <BrandLogo href="/" variant="full" size="md" />
            <p className="text-xs text-content-secondary leading-relaxed max-w-sm">
              {BRAND_CONFIG.tagline} Creative 3D printing and on-demand additive manufacturing studio based in Bengaluru, India. Turning digital geometry into high-precision, purposeful products for modern living.
            </p>
            <div className="flex items-center gap-3 pt-1 text-content-secondary">
              <a href={BRAND_CONFIG.social.instagram} target="_blank" rel="noopener noreferrer" className="p-2 rounded-lg bg-background hover:bg-slate-100 transition-colors" aria-label="Instagram">
                <Instagram className="w-4 h-4" />
              </a>
              <a href={BRAND_CONFIG.social.linkedin} target="_blank" rel="noopener noreferrer" className="p-2 rounded-lg bg-background hover:bg-slate-100 transition-colors" aria-label="LinkedIn">
                <Linkedin className="w-4 h-4" />
              </a>
              <a href={BRAND_CONFIG.social.twitter} target="_blank" rel="noopener noreferrer" className="p-2 rounded-lg bg-background hover:bg-slate-100 transition-colors" aria-label="Twitter">
                <Twitter className="w-4 h-4" />
              </a>
            </div>

            <div className="pt-2 text-xs text-content-secondary space-y-1">
              <p className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 shrink-0 text-primary" />
                <span>{BRAND_CONFIG.supportEmail}</span>
              </p>
              <p className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 shrink-0 text-emerald-600" />
                <span>{BRAND_CONFIG.phone}</span>
              </p>
              <p className="flex items-start gap-2">
                <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5 text-rose-500" />
                <span>{BRAND_CONFIG.studio.line1}, {BRAND_CONFIG.studio.city}, {BRAND_CONFIG.studio.state}, {BRAND_CONFIG.studio.country} — {BRAND_CONFIG.studio.postalCode}</span>
              </p>
            </div>
          </div>

          {/* Storefront & Services */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-content-primary">Storefront & Services</h4>
            <ul className="space-y-2 text-xs text-content-secondary">
              <li>
                <Link href="/" className="hover:text-content-primary transition-colors">Home</Link>
              </li>
              <li>
                <Link href="/products" className="hover:text-content-primary transition-colors">Product Catalogue</Link>
              </li>
              <li>
                <Link href="/custom-print" className="hover:text-content-primary transition-colors">Custom 3D Printing</Link>
              </li>
              <li>
                <Link href="/orders/track" className="hover:text-content-primary transition-colors">Track Your Order</Link>
              </li>
              <li>
                <Link href="/wishlist" className="hover:text-content-primary transition-colors">Saved Wishlist</Link>
              </li>
            </ul>
          </div>

          {/* Company & Support */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-content-primary">Company & Support</h4>
            <ul className="space-y-2 text-xs text-content-secondary">
              <li>
                <Link href="/about" className="hover:text-content-primary transition-colors">About Us</Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-content-primary transition-colors">Contact Studio</Link>
              </li>
              <li>
                <Link href="/support" className="hover:text-content-primary transition-colors">Customer Support</Link>
              </li>
              <li>
                <Link href="/account" className="hover:text-content-primary transition-colors">Customer Portal</Link>
              </li>
              <li>
                <Link href="/admin" className="hover:text-content-primary transition-colors">Admin Portal</Link>
              </li>
            </ul>
          </div>

          {/* Statutory Policies & Terms */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-content-primary">Policies & Terms</h4>
            <ul className="space-y-2 text-xs text-content-secondary">
              <li>
                <Link href="/terms" className="hover:text-content-primary transition-colors">Terms of Service</Link>
              </li>
              <li>
                <Link href="/privacy" className="hover:text-content-primary transition-colors">Privacy & CAD Confidentiality</Link>
              </li>
              <li>
                <Link href="/refund-policy" className="hover:text-content-primary transition-colors">Refund & Cancellation</Link>
              </li>
              <li>
                <Link href="/shipping-policy" className="hover:text-content-primary transition-colors">Shipping & Delivery</Link>
              </li>
              <li>
                <Link href="/custom-printing-agreement" className="hover:text-content-primary transition-colors">Custom Print Agreement</Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Copyright & Review Notice */}
        <div className="pt-8 mt-8 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-content-secondary">
          <p>© {new Date().getFullYear()} {BRAND_CONFIG.name}. All rights reserved.</p>
          <p className="text-[11px] text-content-secondary text-center sm:text-right">
            Operational policies and statutory disclosures are in draft status pending final owner sign-off.
          </p>
        </div>
      </div>
    </footer>
  );
};
