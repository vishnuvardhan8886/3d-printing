"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { useCart } from "@/context/CartContext";
import {
  ShoppingBag,
  Trash2,
  Plus,
  Minus,
  ArrowRight,
  ArrowLeft,
  Truck,
  ShieldCheck,
  Sparkles,
  Layers,
} from "lucide-react";

export default function CartPage() {
  const { items, updateQuantity, removeFromCart, clearCart, subtotal, totalItems } = useCart();

  const freeShippingThreshold = 1500;
  const progressToFreeShipping = Math.min(100, Math.round((subtotal / freeShippingThreshold) * 100));
  const remainingForFreeShipping = Math.max(0, freeShippingThreshold - subtotal);
  const estimatedShipping = subtotal >= freeShippingThreshold || subtotal === 0 ? 0 : 99;
  const estimatedTotal = subtotal + estimatedShipping;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        {/* Breadcrumb & Header */}
        <div className="mb-8">
          <div className="flex items-center gap-2 text-xs font-semibold text-content-secondary mb-3">
            <Link href="/" className="hover:text-content-primary">Home</Link>
            <span>/</span>
            <Link href="/products" className="hover:text-content-primary">Catalogue</Link>
            <span>/</span>
            <span className="text-content-primary">Shopping Cart</span>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-content-primary tracking-tight">
                Shopping Bag
              </h1>
              <p className="text-xs sm:text-sm text-content-secondary mt-1">
                {totalItems === 0
                  ? "Your cart is currently empty."
                  : `You have ${totalItems} item${totalItems === 1 ? "" : "s"} ready for precision crafting.`}
              </p>
            </div>

            {items.length > 0 && (
              <button
                type="button"
                onClick={clearCart}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-600 hover:text-rose-700 hover:underline self-start sm:self-auto"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Clear cart
              </button>
            )}
          </div>
        </div>

        {items.length === 0 ? (
          /* Empty State */
          <div className="bg-surface rounded-3xl border border-border p-12 text-center max-w-xl mx-auto shadow-soft my-8">
            <div className="w-16 h-16 rounded-2xl bg-slate-100 text-content-secondary flex items-center justify-center mx-auto mb-4 border border-border">
              <ShoppingBag className="w-8 h-8 stroke-[1.5]" />
            </div>
            <h2 className="text-lg font-bold text-content-primary">Your cart is empty</h2>
            <p className="text-xs sm:text-sm text-content-secondary mt-2 max-w-md mx-auto">
              Explore our curated catalogue of architectural home decor, ergonomic desk essentials, and everyday functional accessories.
            </p>
            <div className="mt-4 inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-slate-50 border border-border text-[11px] font-semibold text-content-secondary">
              <Truck className="w-3.5 h-3.5 text-primary" />
              <span>Free Insured Courier Shipping on orders over ₹1,500 across India</span>
            </div>
            <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link
                href="/products"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-hover shadow-soft transition-all"
              >
                Browse Catalogue
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/custom-print"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl border border-border bg-background text-content-primary text-xs font-bold hover:bg-slate-50 transition-all"
              >
                Upload Custom CAD
              </Link>
            </div>
          </div>
        ) : (
          /* Cart Items & Summary Grid */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Items Column */}
            <div className="lg:col-span-8 space-y-4">
              {/* Free Shipping Meter */}
              <div className="bg-surface rounded-2xl border border-border p-4 shadow-soft">
                <div className="flex items-center justify-between text-xs font-semibold mb-2">
                  <span className="flex items-center gap-2 text-content-primary">
                    <Truck className="w-4 h-4 text-primary" />
                    {remainingForFreeShipping > 0 ? (
                      <>
                        Add <strong className="text-primary font-bold">₹{remainingForFreeShipping}</strong> more to unlock <span className="text-emerald-600 font-bold">Free Insured Courier Shipping</span>!
                      </>
                    ) : (
                      <span className="text-emerald-600 font-bold flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5" />
                        Qualified for Free Insured Courier Shipping across India!
                      </span>
                    )}
                  </span>
                  <span className="text-content-secondary font-mono">{progressToFreeShipping}%</span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full bg-primary rounded-full transition-all duration-300"
                    style={{ width: `${progressToFreeShipping}%` }}
                  />
                </div>
              </div>

              {/* Items List */}
              <div className="bg-surface rounded-2xl border border-border shadow-soft divide-y divide-border overflow-hidden">
                {items.map((item) => (
                  <div key={`${item.productId}-${item.color}`} className="p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-4 w-full sm:w-auto">
                      <div className="relative w-20 h-20 rounded-xl overflow-hidden bg-slate-50 border border-border shrink-0">
                        <Image
                          src={item.image}
                          alt={item.name}
                          fill
                          className="object-cover"
                          sizes="80px"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <Link
                          href={`/products/${item.slug || item.productId}`}
                          className="font-bold text-sm text-content-primary hover:text-primary transition-colors block truncate"
                        >
                          {item.name}
                        </Link>
                        <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-content-secondary">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 border border-border text-[11px]">
                            {item.color}
                          </span>
                          <span className="inline-flex items-center gap-1 text-[11px]">
                            <Layers className="w-3 h-3 text-content-secondary" />
                            {item.material}
                          </span>
                          {item.isMadeToOrder && (
                            <span className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-700 text-[10px] font-semibold border border-amber-200">
                              Made-to-Order
                            </span>
                          )}
                        </div>
                        <div className="text-xs font-semibold text-content-primary mt-1 sm:hidden">
                          ₹{item.price.toLocaleString("en-IN")} each
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-6 w-full sm:w-auto pt-2 sm:pt-0 border-t sm:border-t-0 border-border">
                      {/* Quantity Stepper */}
                      <div className="flex items-center border border-border rounded-xl bg-background overflow-hidden shadow-xs">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.productId, item.color, Math.max(1, item.quantity - 1))}
                          className="p-1.5 text-content-secondary hover:text-content-primary hover:bg-slate-50 transition-colors"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="px-3 text-xs font-bold font-mono text-content-primary min-w-[32px] text-center">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.productId, item.color, item.quantity + 1)}
                          className="p-1.5 text-content-secondary hover:text-content-primary hover:bg-slate-50 transition-colors"
                          aria-label="Increase quantity"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {/* Line Subtotal */}
                      <div className="text-right min-w-[90px]">
                        <span className="text-sm font-extrabold font-mono text-content-primary block">
                          ₹{(item.price * item.quantity).toLocaleString("en-IN")}
                        </span>
                        <span className="text-[10px] text-content-secondary hidden sm:block">
                          ₹{item.price.toLocaleString("en-IN")} × {item.quantity}
                        </span>
                      </div>

                      {/* Remove Button */}
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.productId, item.color)}
                        className="p-2 text-content-secondary hover:text-rose-600 transition-colors rounded-lg hover:bg-rose-50"
                        title="Remove item"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Back to Shopping Action */}
              <div className="pt-2">
                <Link
                  href="/products"
                  className="inline-flex items-center gap-2 text-xs font-semibold text-content-secondary hover:text-content-primary transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Continue exploring catalogue
                </Link>
              </div>
            </div>

            {/* Right Summary Column */}
            <div className="lg:col-span-4">
              <div className="bg-surface rounded-2xl border border-border p-6 shadow-soft space-y-5 sticky top-24">
                <h2 className="text-base font-bold text-content-primary tracking-tight pb-3 border-b border-border">
                  Order Summary
                </h2>

                <div className="space-y-3 text-xs">
                  <div className="flex items-center justify-between text-content-secondary">
                    <span>Items Subtotal</span>
                    <span className="font-mono font-bold text-content-primary">
                      ₹{subtotal.toLocaleString("en-IN")}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-content-secondary">
                    <span>Estimated Shipping</span>
                    <span className="font-mono font-bold text-content-primary">
                      {estimatedShipping === 0 ? (
                        <span className="text-emerald-600 font-bold">FREE</span>
                      ) : (
                        `₹${estimatedShipping}`
                      )}
                    </span>
                  </div>

                  <div className="pt-3 border-t border-border flex items-center justify-between">
                    <div>
                      <span className="text-sm font-bold text-content-primary block">Total</span>
                      <span className="text-[10px] text-content-secondary">Inclusive of all taxes & packaging</span>
                    </div>
                    <span className="text-xl font-extrabold font-mono text-content-primary">
                      ₹{estimatedTotal.toLocaleString("en-IN")}
                    </span>
                  </div>
                </div>

                <Link
                  href="/checkout"
                  className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-primary text-white font-bold text-xs hover:bg-primary-hover shadow-soft transition-all"
                >
                  Proceed to Checkout
                  <ArrowRight className="w-4 h-4" />
                </Link>

                {/* Studio Trust Badges */}
                <div className="pt-4 border-t border-border space-y-2.5 text-[11px] text-content-secondary">
                  <div className="flex items-start gap-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>Razorpay 256-bit secure checkout: UPI, cards, and netbanking.</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <Truck className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                    <span>Insured transit via BlueDart, Delhivery & DTDC with AWB tracking.</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <Sparkles className="w-4 h-4 text-accent-blue shrink-0 mt-0.5" />
                    <span>8-point quality inspection on calibrated Bambu Lab & Prusa fleet.</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
