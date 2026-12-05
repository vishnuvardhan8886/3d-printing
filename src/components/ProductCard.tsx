"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { Eye, ShoppingBag, Check, Heart } from "lucide-react";
import { useCart } from "@/context/CartContext";

export interface ProductCardData {
  id: string;
  slug?: string;
  name: string;
  shortDescription?: string;
  fullDescription?: string;
  price: number;
  discountPrice?: number | null;
  category?: string;
  categoryName?: string;
  image: string;
  imageAlt?: string;
  imageType?: string;
  isIllustration?: boolean;
  dimensions?: string;
  material?: string;
  finish?: string;
  isMadeToOrder?: boolean;
  stockQuantity?: number;
  colors?: string[];
}

interface ProductCardProps {
  product: ProductCardData;
  onViewDetails?: (product: any) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product, onViewDetails }) => {
  const { addToCart } = useCart();
  const slug = product.slug || product.id;
  const isMadeToOrder = product.isMadeToOrder ?? false;
  const [isWishlisted, setIsWishlisted] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem("viforge_guest_wishlist") || localStorage.getItem("formora_guest_wishlist");
      if (raw) {
        const list = JSON.parse(raw);
        if (Array.isArray(list) && list.includes(product.id)) {
          setIsWishlisted(true);
        }
      }
    } catch {
      // Ignore storage errors
    }
  }, [product.id]);

  const toggleWishlist = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    const nextState = !isWishlisted;
    setIsWishlisted(nextState);

    try {
      const raw = localStorage.getItem("viforge_guest_wishlist") || localStorage.getItem("formora_guest_wishlist");
      let list: string[] = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(list)) list = [];

      if (nextState) {
        if (!list.includes(product.id)) list.push(product.id);
      } else {
        list = list.filter((id) => id !== product.id);
      }
      localStorage.setItem("viforge_guest_wishlist", JSON.stringify(list));

      // Also attempt background sync to authenticated wishlist API if signed in
      if (nextState) {
        fetch("/api/account/wishlist", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ productId: product.id }),
        }).catch(() => {});
      } else {
        fetch(`/api/account/wishlist?productId=${product.id}`, { method: "DELETE" }).catch(() => {});
      }
    } catch {
      // Ignore storage errors
    }
  };

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    addToCart(
      {
        productId: product.id,
        slug: slug,
        name: product.name,
        price: product.price,
        image: product.image,
        color: product.colors?.[0] || "Alabaster White",
        material: product.material || "Eco PLA",
        isMadeToOrder: isMadeToOrder,
      },
      1
    );
  };

  return (
    <div className="group rounded-2xl bg-surface border border-border overflow-hidden hover:shadow-soft-md transition-all duration-200 flex flex-col justify-between">
      {/* Product Image Link */}
      <Link href={`/products/${slug}`} className="block aspect-square w-full overflow-hidden bg-slate-100 relative">
        <img
          src={product.image || "/images/product-placeholder.svg"}
          alt={product.imageAlt || product.name}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          loading="lazy"
          onError={(e) => {
            e.currentTarget.onerror = null;
            e.currentTarget.src = "/images/product-placeholder.svg";
          }}
        />

        {/* Category Pill */}
        {product.categoryName && (
          <div className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md bg-white/90 backdrop-blur-sm border border-border text-[10px] font-medium text-content-secondary">
            {product.categoryName}
          </div>
        )}

        {/* Concept Illustration Badge */}
        {(product.isIllustration || product.imageType === "concept_illustration") && (
          <div className="absolute bottom-2.5 left-2.5 px-2 py-0.5 rounded-md bg-slate-900/80 backdrop-blur-sm border border-white/20 text-[9px] font-semibold text-white tracking-wide shadow-xs">
            Concept Illustration
          </div>
        )}

        {/* Stock / Made to Order Status Badge & Wishlist Button */}
        <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
          <button
            type="button"
            onClick={toggleWishlist}
            className={`p-1.5 rounded-full backdrop-blur-sm transition-all ${
              isWishlisted
                ? "bg-rose-50 text-rose-500 shadow-sm"
                : "bg-white/80 text-content-secondary hover:text-rose-500 hover:bg-white"
            }`}
            title={isWishlisted ? "Remove from wishlist" : "Add to wishlist"}
          >
            <Heart className={`w-3.5 h-3.5 ${isWishlisted ? "fill-rose-500 text-rose-500" : ""}`} />
          </button>

          {isMadeToOrder ? (
            <span className="px-2 py-0.5 rounded-md bg-accent-lavender text-purple-900 text-[10px] font-semibold border border-purple-200/50">
              Made to Order
            </span>
          ) : (
            <span className="px-2 py-0.5 rounded-md bg-accent-mint text-emerald-800 text-[10px] font-semibold border border-emerald-200/50">
              In Stock
            </span>
          )}
        </div>
      </Link>

      {/* Content */}
      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            {product.material && (
              <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-slate-100 text-content-secondary">
                {product.material}
              </span>
            )}
          </div>

          <Link href={`/products/${slug}`} className="block">
            <h3 className="text-sm sm:text-base font-bold text-content-primary hover:text-primary transition-colors line-clamp-1">
              {product.name}
            </h3>
          </Link>

          <p className="text-xs text-content-secondary mt-1 line-clamp-2 leading-relaxed">
            {product.shortDescription || product.fullDescription}
          </p>
        </div>

        {/* Price & Action Buttons */}
        <div className="mt-4 pt-3 border-t border-border flex items-center justify-between gap-2">
          <div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-sm sm:text-base font-bold text-content-primary">
                ₹{product.price.toLocaleString("en-IN")}
              </span>
              {product.discountPrice && (
                <span className="text-[11px] text-content-secondary line-through">
                  ₹{product.discountPrice.toLocaleString("en-IN")}
                </span>
              )}
            </div>
            <span className="text-[10px] text-content-secondary block">Incl. taxes</span>
          </div>

          <div className="flex items-center gap-1.5">
            {/* Quick Add to Cart button */}
            <button
              type="button"
              onClick={handleAddToCart}
              className="p-2 rounded-xl bg-slate-100 hover:bg-primary hover:text-white text-content-primary transition-colors flex items-center justify-center shadow-xs"
              title="Add to Cart"
              aria-label="Add to Cart"
            >
              <ShoppingBag className="w-4 h-4" />
            </button>

            {/* View Details Link */}
            {onViewDetails ? (
              <button
                type="button"
                onClick={() => onViewDetails(product)}
                className="px-2.5 py-2 rounded-xl border border-border text-xs font-semibold text-content-primary hover:bg-slate-50 transition-colors flex items-center gap-1"
              >
                <Eye className="w-3.5 h-3.5 text-content-secondary" />
                <span className="hidden sm:inline">Details</span>
              </button>
            ) : (
              <Link
                href={`/products/${slug}`}
                className="px-2.5 py-2 rounded-xl border border-border text-xs font-semibold text-content-primary hover:bg-slate-50 transition-colors flex items-center gap-1"
              >
                <Eye className="w-3.5 h-3.5 text-content-secondary" />
                <span className="hidden sm:inline">Details</span>
              </Link>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
