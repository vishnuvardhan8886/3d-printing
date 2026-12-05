"use client";

import React from "react";
import Link from "next/link";
import { useCart } from "@/context/CartContext";
import { X, Trash2, ShoppingBag, ArrowRight, ShieldCheck, Truck } from "lucide-react";

export const CartDrawer: React.FC = () => {
  const { items, isCartOpen, setIsCartOpen, updateQuantity, removeFromCart, subtotal, totalItems } =
    useCart();

  if (!isCartOpen) return null;

  const freeShippingThreshold = 999;
  const isFreeShipping = subtotal >= freeShippingThreshold;
  const amountToFreeShipping = freeShippingThreshold - subtotal;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs transition-opacity"
        onClick={() => setIsCartOpen(false)}
      />

      {/* Drawer Container */}
      <div className="relative w-full max-w-md bg-surface h-full shadow-2xl flex flex-col justify-between z-10 animate-in slide-in-from-right duration-300">
        {/* Header */}
        <div className="p-5 border-b border-border flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-accent-blue text-content-primary flex items-center justify-center">
              <ShoppingBag className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-content-primary">Your Shopping Cart</h2>
              <p className="text-xs text-content-secondary">
                {totalItems} {totalItems === 1 ? "item" : "items"} selected
              </p>
            </div>
          </div>
          <button
            onClick={() => setIsCartOpen(false)}
            className="p-2 rounded-xl text-content-secondary hover:text-content-primary hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Free Shipping Progress bar */}
        <div className="px-5 py-2.5 bg-slate-50 border-b border-border text-[11px] text-content-secondary">
          {isFreeShipping ? (
            <div className="flex items-center gap-1.5 text-emerald-700 font-semibold">
              <Truck className="w-3.5 h-3.5" />
              <span>You have unlocked Free Courier Delivery across India!</span>
            </div>
          ) : (
            <div className="space-y-1">
              <div className="flex justify-between font-medium">
                <span>Add ₹{amountToFreeShipping} more for Free Shipping</span>
                <span className="font-bold">{Math.round((subtotal / freeShippingThreshold) * 100)}%</span>
              </div>
              <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-primary rounded-full transition-all duration-300"
                  style={{ width: `${Math.min(100, (subtotal / freeShippingThreshold) * 100)}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Items List */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-3">
              <div className="w-14 h-14 rounded-2xl bg-slate-100 flex items-center justify-center text-content-secondary">
                <ShoppingBag className="w-7 h-7" />
              </div>
              <p className="text-sm font-bold text-content-primary">Your cart is currently empty</p>
              <p className="text-xs text-content-secondary max-w-xs">
                Explore our minimalist 3D printed accessories, decor, and tools to find your favorite piece.
              </p>
              <button
                onClick={() => setIsCartOpen(false)}
                className="mt-2 px-5 py-2 rounded-xl bg-primary text-white text-xs font-semibold hover:bg-primary-hover shadow-soft"
              >
                Browse Collection
              </button>
            </div>
          ) : (
            items.map((item) => (
              <div
                key={`${item.productId}-${item.color}`}
                className="flex gap-3.5 p-3 rounded-2xl bg-white border border-border"
              >
                {/* Thumbnail */}
                <div className="w-20 h-20 rounded-xl overflow-hidden bg-slate-100 shrink-0 border border-border/60">
                  <img
                    src={item.image || "/images/product-placeholder.svg"}
                    alt={item.name}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = "/images/product-placeholder.svg";
                    }}
                  />
                </div>

                {/* Details */}
                <div className="flex-1 flex flex-col justify-between min-w-0">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        href={`/products/${item.slug}`}
                        onClick={() => setIsCartOpen(false)}
                        className="text-xs font-bold text-content-primary hover:text-primary transition-colors line-clamp-1"
                      >
                        {item.name}
                      </Link>
                      <button
                        onClick={() => removeFromCart(item.productId, item.color)}
                        className="text-content-secondary hover:text-rose-600 transition-colors"
                        title="Remove"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="flex items-center gap-2 mt-1 text-[11px] text-content-secondary">
                      <span>Color: {item.color}</span>
                      <span>•</span>
                      <span>{item.material}</span>
                    </div>

                    {item.isMadeToOrder && (
                      <span className="inline-block mt-1 px-1.5 py-0.5 rounded bg-accent-lavender text-purple-900 text-[9px] font-semibold">
                        Made to Order
                      </span>
                    )}
                  </div>

                  {/* Quantity & Unit Price */}
                  <div className="flex items-center justify-between pt-2">
                    <div className="flex items-center border border-border rounded-lg bg-slate-50">
                      <button
                        onClick={() => updateQuantity(item.productId, item.color, item.quantity - 1)}
                        className="px-2 py-0.5 text-xs text-content-secondary hover:text-content-primary font-bold"
                      >
                        -
                      </button>
                      <span className="px-2 text-xs font-bold text-content-primary">
                        {item.quantity}
                      </span>
                      <button
                        onClick={() => updateQuantity(item.productId, item.color, item.quantity + 1)}
                        className="px-2 py-0.5 text-xs text-content-secondary hover:text-content-primary font-bold"
                      >
                        +
                      </button>
                    </div>

                    <span className="text-xs font-bold text-content-primary">
                      ₹{(item.price * item.quantity).toLocaleString("en-IN")}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer / Summary */}
        {items.length > 0 && (
          <div className="p-5 border-t border-border bg-slate-50/70 space-y-3">
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between text-content-secondary">
                <span>Subtotal</span>
                <span className="font-semibold text-content-primary">₹{subtotal.toLocaleString("en-IN")}</span>
              </div>
              <div className="flex justify-between text-content-secondary">
                <span>Estimated Shipping</span>
                <span className="font-semibold text-content-primary">
                  {isFreeShipping ? (
                    <span className="text-emerald-700 font-bold">FREE</span>
                  ) : (
                    "Calculated at checkout (₹80 standard)"
                  )}
                </span>
              </div>
              <div className="pt-2 border-t border-border flex justify-between text-sm font-bold text-content-primary">
                <span>Total</span>
                <span>₹{subtotal.toLocaleString("en-IN")}</span>
              </div>
            </div>

            <div className="pt-2">
              <Link
                href="/checkout"
                onClick={() => setIsCartOpen(false)}
                className="w-full py-3 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-hover shadow-soft transition-all flex items-center justify-center gap-2"
              >
                <span>Proceed to Checkout</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="flex items-center justify-center gap-2 text-[10px] text-content-secondary pt-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>Razorpay 256-bit Secure Checkout • 100% Genuine 3D Prints</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

