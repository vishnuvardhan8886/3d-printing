"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Menu, X, ShoppingBag, Sparkles, Heart } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { BrandLogo } from "@/components/brand/BrandLogo";

interface NavbarProps {
  onOpenQuote?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ onOpenQuote }) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { totalItems, setIsCartOpen } = useCart();

  const navLinks = [
    { label: "Home", href: "/" },
    { label: "Products", href: "/products" },
    { label: "Custom Printing", href: "/custom-print" },
    { label: "Track Order", href: "/orders/track" },
    { label: "Wishlist", href: "/wishlist" },
    { label: "Cart", href: "/cart" },
    { label: "About", href: "/about" },
    { label: "Contact", href: "/contact" },
  ];

  const handleQuoteClick = () => {
    if (onOpenQuote) {
      onOpenQuote();
    } else {
      window.location.href = "/custom-print";
    }
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-surface/90 backdrop-blur-md border-b border-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 sm:h-20">
          {/* Brand Logo */}
          <BrandLogo href="/" variant="full" size="md" />

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-7">
            {navLinks.map((link) => (
              <Link
                key={link.label}
                href={link.href}
                className="text-xs font-semibold text-content-secondary hover:text-content-primary transition-colors py-1"
              >
                {link.label}
              </Link>
            ))}
          </nav>

          {/* Right Action Icons & Primary Button */}
          <div className="hidden md:flex items-center gap-3">
            {/* Wishlist Link */}
            <Link
              href="/wishlist"
              className="relative p-2.5 rounded-xl border border-border hover:bg-slate-50 text-content-primary transition-colors flex items-center justify-center"
              aria-label="View Wishlist"
              title="Saved Wishlist"
            >
              <Heart className="w-4 h-4 text-rose-500" />
            </Link>

            {/* Cart Button with Count Badge */}
            <button
              onClick={() => setIsCartOpen(true)}
              className="relative p-2.5 rounded-xl border border-border hover:bg-slate-50 text-content-primary transition-colors flex items-center justify-center"
              aria-label="View Shopping Cart"
            >
              <ShoppingBag className="w-4 h-4" />
              {totalItems > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-primary text-white text-[10px] font-bold flex items-center justify-center shadow-soft animate-in zoom-in">
                  {totalItems}
                </span>
              )}
            </button>

            {/* Admin portal */}
            <Link
              href="/admin"
              className="text-xs font-semibold text-content-secondary hover:text-content-primary px-3 py-2 rounded-xl hover:bg-slate-100 transition-colors"
            >
              Admin Portal
            </Link>

            {/* Primary CTA */}
            <button
              onClick={handleQuoteClick}
              className="px-4 py-2 rounded-xl bg-primary text-white text-xs font-semibold hover:bg-primary-hover transition-colors shadow-soft flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Get a Quote</span>
            </button>
          </div>

          {/* Mobile Right Controls */}
          <div className="md:hidden flex items-center gap-2">
            <button
              onClick={() => setIsCartOpen(true)}
              className="relative p-2 rounded-xl border border-border text-content-primary"
              aria-label="Shopping Cart"
            >
              <ShoppingBag className="w-4 h-4" />
              {totalItems > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-primary text-white text-[9px] font-bold flex items-center justify-center">
                  {totalItems}
                </span>
              )}
            </button>

            <button
              onClick={handleQuoteClick}
              className="px-3 py-1.5 rounded-lg bg-primary text-white text-xs font-semibold"
            >
              Quote
            </button>

            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-xl text-content-secondary hover:text-content-primary hover:bg-slate-100 transition-colors"
              aria-label="Toggle Navigation"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Slide-down Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-surface border-b border-border px-6 py-4 space-y-3">
          <nav className="flex flex-col gap-2">
            {navLinks.map((link) => (
              <Link
                key={link.label}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className="py-2 text-sm font-medium text-content-secondary hover:text-content-primary"
              >
                {link.label}
              </Link>
            ))}
            <div className="pt-2 border-t border-border flex flex-col gap-2">
              <Link
                href="/admin"
                onClick={() => setMobileMenuOpen(false)}
                className="py-2 text-xs font-semibold text-primary"
              >
                Admin Portal →
              </Link>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
};
