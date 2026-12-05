"use client";

import React from "react";
import { Product } from "@/types";
import { X, MessageCircle, Check } from "lucide-react";
import { BRAND_CONFIG } from "@/config/brand";

interface ProductDetailModalProps {
  product: Product | null;
  onClose: () => void;
  whatsappNumber?: string;
}

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  product,
  onClose,
  whatsappNumber = "919876543210",
}) => {
  if (!product) return null;

  const whatsappUrl = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
    `Hi ${BRAND_CONFIG.name}! I am interested in details and ordering the "${product.name}" (Price: ₹${product.price}).`
  )}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
      {/* Backdrop */}
      <div className="fixed inset-0 bg-content-primary/30 backdrop-blur-sm" onClick={onClose} />

      <div className="relative w-full max-w-2xl bg-surface rounded-3xl shadow-soft-lg border border-border overflow-hidden z-10 animate-in fade-in zoom-in-95 duration-200">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-20 p-2 rounded-full bg-white/90 backdrop-blur-md border border-border text-content-secondary hover:text-content-primary transition-colors"
          aria-label="Close details"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="grid grid-cols-1 md:grid-cols-2">
          {/* Product Image Area */}
          <div className="aspect-square w-full bg-slate-50 relative border-b md:border-b-0 md:border-r border-border">
            <img
              src={product.image || "/images/product-placeholder.svg"}
              alt={product.name}
              className="w-full h-full object-cover"
              onError={(e) => {
                e.currentTarget.onerror = null;
                e.currentTarget.src = "/images/product-placeholder.svg";
              }}
            />
          </div>

          {/* Details Column */}
          <div className="p-6 sm:p-8 flex flex-col justify-between">
            <div className="space-y-4">
              <div>
                <span className="text-xs font-semibold text-content-secondary uppercase tracking-wider block mb-1">
                  {product.categoryName}
                </span>
                <h3 className="text-xl sm:text-2xl font-bold text-content-primary">
                  {product.name}
                </h3>
              </div>

              <div>
                <span className="text-2xl font-extrabold text-content-primary">
                  ₹{product.price.toLocaleString("en-IN")}
                </span>
                <span className="text-xs text-content-secondary block mt-0.5">
                  Sample Price (INR)
                </span>
              </div>

              <p className="text-xs sm:text-sm text-content-secondary leading-relaxed">
                {product.fullDescription}
              </p>

              {/* Product Specifications Grid */}
              <div className="p-3.5 rounded-xl bg-background border border-border text-xs space-y-2">
                <div className="flex justify-between">
                  <span className="text-content-secondary">Dimensions:</span>
                  <strong className="text-content-primary">{product.dimensions}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-content-secondary">Material:</span>
                  <strong className="text-content-primary">{product.material}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-content-secondary">Surface Finish:</span>
                  <strong className="text-content-primary">{product.finish}</strong>
                </div>
              </div>
            </div>

            {/* Direct Inquiry Action */}
            <div className="pt-6 border-t border-border mt-6">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-3 rounded-xl bg-primary text-white font-semibold text-xs hover:bg-primary-hover transition-colors shadow-soft flex items-center justify-center gap-2"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Inquire on WhatsApp</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

