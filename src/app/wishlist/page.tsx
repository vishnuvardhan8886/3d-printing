"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { ProductCard, ProductCardData } from "@/components/ProductCard";
import { useCart } from "@/context/CartContext";
import {
  Heart,
  ShoppingBag,
  Trash2,
  ArrowRight,
  Box,
  Sparkles,
  AlertCircle,
  Eye,
} from "lucide-react";

export default function WishlistPage() {
  const { addToCart } = useCart();
  const [wishlistProducts, setWishlistProducts] = useState<any[]>([]);
  const [recentlyViewed, setRecentlyViewed] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const loadWishlist = async () => {
    try {
      setLoading(true);
      // 1. Try fetching from account wishlist endpoint
      const res = await fetch("/api/account/wishlist");
      const data = await res.json();

      let items: any[] = [];
      if (res.ok && data.success && Array.isArray(data.items) && data.items.length > 0) {
        items = data.items;
      } else {
        // Fallback to guest localStorage
        const raw = localStorage.getItem("viforge_guest_wishlist") || localStorage.getItem("formora_guest_wishlist");
        const ids: string[] = raw ? JSON.parse(raw) : [];

        if (ids.length > 0) {
          const prodRes = await fetch("/api/products");
          const prodData = await prodRes.json();
          if (prodData.products) {
            items = prodData.products.filter(
              (p: any) => ids.includes(p.id) && !p.is_deleted && p.is_published
            );
          }
        }
      }

      setWishlistProducts(items);

      // Load recently viewed
      const rvRaw = localStorage.getItem("viforge_recently_viewed") || localStorage.getItem("formora_recently_viewed");
      if (rvRaw) {
        const rvIds: string[] = JSON.parse(rvRaw);
        if (rvIds.length > 0) {
          const prodRes = await fetch("/api/products");
          const prodData = await prodRes.json();
          if (prodData.products) {
            const rv = prodData.products.filter((p: any) => rvIds.includes(p.id) && !p.is_deleted);
            setRecentlyViewed(rv.slice(0, 4));
          }
        }
      }
    } catch (err) {
      console.error("Failed to load wishlist:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWishlist();
  }, []);

  const handleRemove = async (productId: string) => {
    setWishlistProducts((prev) => prev.filter((p) => p.id !== productId));

    try {
      // LocalStorage update
      const raw = localStorage.getItem("viforge_guest_wishlist") || localStorage.getItem("formora_guest_wishlist");
      let ids: string[] = raw ? JSON.parse(raw) : [];
      ids = ids.filter((id) => id !== productId);
      localStorage.setItem("viforge_guest_wishlist", JSON.stringify(ids));

      // API delete
      await fetch(`/api/account/wishlist?productId=${productId}`, { method: "DELETE" });
    } catch {
      // Ignore errors
    }
  };

  const handleMoveToCart = (product: any) => {
    addToCart(
      {
        productId: product.id,
        slug: product.slug || product.id,
        name: product.name,
        price: product.price,
        image: product.image || (product.images && product.images[0]) || "",
        color: product.colors?.[0] || "Alabaster White",
        material: product.material || "Eco PLA",
        isMadeToOrder: product.is_made_to_order ?? false,
      },
      1
    );
    handleRemove(product.id);
  };

  return (
    <div className="min-h-screen bg-[#FAFBFD] flex flex-col text-[#253047]">
      <Navbar />

      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-10 space-y-10">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E8ECF2] pb-6">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-primary uppercase tracking-wider bg-primary/10 px-2.5 py-0.5 rounded-md">
                Saved Items
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#253047] tracking-tight mt-1">
              My Wishlist
            </h1>
            <p className="text-xs text-[#788397] mt-1">
              Save your favorite architectural decor, desk accessories, and custom models for later.
            </p>
          </div>

          <Link
            href="/products"
            className="text-xs font-semibold text-primary hover:text-primary-hover flex items-center gap-1.5 self-start sm:self-auto"
          >
            <span>Explore full catalog</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {loading ? (
          <div className="py-20 text-center space-y-3">
            <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-xs text-[#788397]">Loading your saved wishlist items...</p>
          </div>
        ) : wishlistProducts.length === 0 ? (
          <div className="py-16 text-center max-w-md mx-auto space-y-5 p-8 rounded-3xl bg-white border border-[#E8ECF2] shadow-soft">
            <div className="w-16 h-16 rounded-2xl bg-rose-50 text-rose-500 flex items-center justify-center mx-auto">
              <Heart className="w-8 h-8" />
            </div>
            <div className="space-y-1.5">
              <h2 className="text-base font-bold text-[#253047]">Your wishlist is empty</h2>
              <p className="text-xs text-[#788397]">
                Tap the heart icon on any product in our catalog to save it for later or add to your project plan.
              </p>
            </div>
            <Link
              href="/products"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-white text-xs font-bold shadow-soft hover:bg-primary-hover transition-all"
            >
              <Box className="w-4 h-4" />
              <span>Browse Catalog</span>
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {wishlistProducts.map((p) => {
              const isOutOfStock = (p.stock_quantity ?? 20) <= 0;
              const img = p.image || (p.images && p.images[0]) || "/images/placeholder.png";

              return (
                <div
                  key={p.id}
                  className="rounded-2xl bg-white border border-[#E8ECF2] overflow-hidden flex flex-col justify-between shadow-soft hover:shadow-soft-md transition-all group"
                >
                  <div className="relative aspect-square w-full overflow-hidden bg-slate-50">
                    <img
                      src={img}
                      alt={p.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemove(p.id)}
                      className="absolute top-2.5 right-2.5 p-2 rounded-full bg-white/90 text-rose-500 hover:bg-rose-50 shadow-sm transition-all"
                      title="Remove from wishlist"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                    {isOutOfStock && (
                      <div className="absolute bottom-2.5 left-2.5 px-2 py-0.5 rounded bg-rose-500 text-white text-[10px] font-bold">
                        Out of Stock
                      </div>
                    )}
                  </div>

                  <div className="p-4 space-y-3 flex-1 flex flex-col justify-between">
                    <div>
                      <Link href={`/products/${p.slug || p.id}`}>
                        <h3 className="text-sm font-bold text-[#253047] hover:text-primary transition-colors line-clamp-1">
                          {p.name}
                        </h3>
                      </Link>
                      <p className="text-xs text-[#788397] mt-0.5 line-clamp-2">
                        {p.short_description || p.description}
                      </p>
                    </div>

                    <div className="pt-2 border-t border-[#E8ECF2] flex items-center justify-between">
                      <span className="font-mono font-bold text-sm text-[#253047]">
                        ₹{Number(p.price).toLocaleString("en-IN")}
                      </span>

                      <button
                        type="button"
                        onClick={() => handleMoveToCart(p)}
                        disabled={isOutOfStock}
                        className="px-3 py-1.5 rounded-lg bg-primary text-white text-xs font-semibold hover:bg-primary-hover disabled:opacity-50 transition-all flex items-center gap-1.5"
                      >
                        <ShoppingBag className="w-3.5 h-3.5" />
                        <span>Move to Cart</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Recently Viewed Section */}
        {recentlyViewed.length > 0 && (
          <div className="pt-10 border-t border-[#E8ECF2] space-y-4">
            <div className="flex items-center gap-2">
              <Eye className="w-4 h-4 text-primary" />
              <h2 className="text-base font-bold text-[#253047]">Recently Viewed Products</h2>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {recentlyViewed.map((rv) => (
                <Link
                  key={rv.id}
                  href={`/products/${rv.slug || rv.id}`}
                  className="p-3 rounded-2xl bg-white border border-[#E8ECF2] hover:shadow-soft transition-all flex items-center gap-3"
                >
                  <img
                    src={rv.image || (rv.images && rv.images[0]) || "/images/placeholder.png"}
                    alt={rv.name}
                    className="w-12 h-12 rounded-xl object-cover bg-slate-50 shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-[#253047] truncate">{rv.name}</p>
                    <p className="text-[11px] font-mono text-[#788397]">₹{rv.price}</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}

