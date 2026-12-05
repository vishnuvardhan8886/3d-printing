"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { ProductCard, ProductCardData } from "@/components/ProductCard";
import { CATEGORIES } from "@/data/categories";
import {
  Layers,
  ArrowUpDown,
  Search,
  Sparkles,
  ArrowLeft,
  ChevronRight,
  Package,
} from "lucide-react";

const CATEGORY_DESCRIPTIONS: Record<string, string> = {
  "home-decor":
    "Sculptural vases, parametric planters, atmospheric lighting shades, and architectural centerpieces crafted with matte aesthetic finishes for modern interiors.",
  "desk-accessories":
    "Precision-engineered phone docks, weighted cable organizers, faceted stationery holders, and ergonomic productivity stands designed for clutter-free workspaces.",
  "everyday-products":
    "Durable daily essentials including modular hooks, airtight container clips, cable docks, and functional household solutions engineered in durable polymers.",
  "miniatures-gifts":
    "Exquisite geometric miniatures, articulated collectables, low-poly animals, and personalized keepsake gifts produced with ultra-fine layer resolution.",
};

export default function CategoryDetailPage() {
  const params = useParams();
  const slug = (params?.slug as string) || "";

  const [products, setProducts] = useState<ProductCardData[]>([]);
  const [loading, setLoading] = useState(true);
  const [sortBy, setSortBy] = useState<"featured" | "price-asc" | "price-desc" | "name">("featured");
  const [searchQuery, setSearchQuery] = useState("");

  const currentCategory = CATEGORIES.find((c) => c.id === slug) || {
    id: slug,
    title: slug
      .split("-")
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" "),
    image: "https://images.unsplash.com/photo-1579783902614-a3fb3927b675?auto=format&fit=crop&w=800&q=80",
  };

  const categoryDescription =
    CATEGORY_DESCRIPTIONS[slug] ||
    "Explore our precision additive manufactured products crafted with industrial polymers in Bengaluru, India.";

  useEffect(() => {
    setLoading(true);
    fetch(`/api/products?category=${slug}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.products) {
          const mapped: ProductCardData[] = data.products.map((p: any) => ({
            id: p.id,
            slug: p.slug || p.id,
            name: p.name,
            shortDescription: p.short_description || p.description?.slice(0, 85) + "...",
            fullDescription: p.description || "",
            price: Number(p.price),
            discountPrice: p.discount_price ? Number(p.discount_price) : null,
            category: p.category?.slug || p.category_id || slug,
            categoryName: p.category?.name || currentCategory.title,
            image:
              p.images?.[0]?.image_url ||
              "https://images.unsplash.com/photo-1579783902614-a3fb3927b675?auto=format&fit=crop&w=800&q=80",
            imageAlt: p.images?.[0]?.alt_text || p.name,
            imageType: p.images?.[0]?.image_type || (p.is_published ? "studio_photo" : "concept_illustration"),
            isIllustration: Boolean(p.images?.[0]?.is_illustration ?? !p.is_published),
            dimensions: p.dimensions || "Standard",
            material: p.material || "Eco PLA",
            finish: p.finish || "Fine Layer Satin",
            isMadeToOrder: p.is_made_to_order ?? false,
            stockQuantity: p.stock_quantity ?? 20,
            colors: p.colors || ["Alabaster White", "Slate Grey"],
          }));
          setProducts(mapped);
        }
      })
      .catch((err) => console.error("Failed to load category products:", err))
      .finally(() => setLoading(false));
  }, [slug, currentCategory.title]);

  const filteredProducts = useMemo(() => {
    let list = [...products];

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          (p.shortDescription && p.shortDescription.toLowerCase().includes(q)) ||
          (p.material && p.material.toLowerCase().includes(q))
      );
    }

    switch (sortBy) {
      case "price-asc":
        return list.sort((a, b) => a.price - b.price);
      case "price-desc":
        return list.sort((a, b) => b.price - a.price);
      case "name":
        return list.sort((a, b) => a.name.localeCompare(b.name));
      case "featured":
      default:
        return list;
    }
  }, [products, searchQuery, sortBy]);

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        {/* Breadcrumb Navigation */}
        <nav className="flex items-center gap-2 text-xs font-semibold text-content-secondary mb-6">
          <Link href="/" className="hover:text-content-primary">Home</Link>
          <ChevronRight className="w-3.5 h-3.5" />
          <Link href="/products" className="hover:text-content-primary">Catalogue</Link>
          <ChevronRight className="w-3.5 h-3.5" />
          <span className="text-content-primary">{currentCategory.title}</span>
        </nav>

        {/* Category Hero Header */}
        <div className="bg-surface rounded-3xl border border-border p-6 sm:p-10 mb-8 shadow-soft relative overflow-hidden">
          <div className="max-w-3xl relative z-10">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 text-content-secondary border border-border text-[11px] font-bold uppercase tracking-wider mb-3">
              <Layers className="w-3.5 h-3.5 text-primary" />
              Category Collection
            </span>
            <h1 className="text-2xl sm:text-4xl font-extrabold text-content-primary tracking-tight">
              {currentCategory.title}
            </h1>
            <p className="text-xs sm:text-sm text-content-secondary mt-3 leading-relaxed">
              {categoryDescription}
            </p>
          </div>

          {/* Quick Category Switcher Tabs */}
          <div className="mt-8 pt-6 border-t border-border flex flex-wrap gap-2">
            <span className="text-xs font-semibold text-content-secondary py-1 mr-1">All Collections:</span>
            {CATEGORIES.map((cat) => (
              <Link
                key={cat.id}
                href={`/category/${cat.id}`}
                className={`px-3 py-1 rounded-xl text-xs font-semibold transition-all ${
                  cat.id === slug
                    ? "bg-primary text-white shadow-xs"
                    : "bg-slate-100 text-content-secondary hover:text-content-primary hover:bg-slate-200"
                }`}
              >
                {cat.title}
              </Link>
            ))}
          </div>
        </div>

        {/* Controls Bar: Search & Sort */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-content-secondary" />
            <input
              type="text"
              placeholder={`Search ${currentCategory.title}...`}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 rounded-xl border border-border bg-surface text-xs font-medium text-content-primary placeholder:text-content-secondary/60 focus:outline-none focus:border-primary shadow-xs"
            />
          </div>

          <div className="flex items-center gap-2 self-end sm:self-auto">
            <span className="text-xs font-semibold text-content-secondary flex items-center gap-1">
              <ArrowUpDown className="w-3.5 h-3.5" />
              Sort:
            </span>
            <select
              value={sortBy}
              onChange={(e: any) => setSortBy(e.target.value)}
              className="px-3 py-2 rounded-xl border border-border bg-surface text-xs font-semibold text-content-primary focus:outline-none focus:border-primary shadow-xs cursor-pointer"
            >
              <option value="featured">Featured First</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="name">Name: A to Z</option>
            </select>
          </div>
        </div>

        {/* Product Cards Grid */}
        {loading ? (
          <div className="py-20 text-center">
            <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            <p className="text-xs text-content-secondary">Loading {currentCategory.title} collection...</p>
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="bg-surface rounded-3xl border border-border p-12 text-center max-w-md mx-auto shadow-soft my-6">
            <Package className="w-12 h-12 text-content-secondary mx-auto mb-3 stroke-[1.5]" />
            <h3 className="text-sm font-bold text-content-primary">No products available in this view</h3>
            <p className="text-xs text-content-secondary mt-1">
              {searchQuery
                ? `No items match "${searchQuery}". Try a different keyword.`
                : "New curated items are currently under review by our studio team."}
            </p>
            <div className="mt-5 flex items-center justify-center gap-3">
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="px-4 py-2 rounded-xl border border-border text-xs font-semibold text-content-primary hover:bg-slate-50"
                >
                  Clear search
                </button>
              )}
              <Link
                href="/products"
                className="px-4 py-2 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-hover shadow-soft"
              >
                Browse All Products
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}

        {/* Studio Assurance Bar */}
        <div className="mt-16 pt-8 border-t border-border grid grid-cols-1 md:grid-cols-3 gap-6 text-center">
          <div className="p-4 rounded-2xl bg-surface border border-border shadow-soft">
            <div className="w-8 h-8 rounded-xl bg-slate-100 flex items-center justify-center mx-auto mb-2 text-primary">
              <Layers className="w-4 h-4" />
            </div>
            <h4 className="text-xs font-bold text-content-primary">Precision Slicing</h4>
            <p className="text-[11px] text-content-secondary mt-1">
              0.12mm to 0.20mm adaptive layer heights for invisible layer lines and structural integrity.
            </p>
          </div>
          <div className="p-4 rounded-2xl bg-surface border border-border shadow-soft">
            <div className="w-8 h-8 rounded-xl bg-slate-100 flex items-center justify-center mx-auto mb-2 text-emerald-600">
              <Sparkles className="w-4 h-4" />
            </div>
            <h4 className="text-xs font-bold text-content-primary">Premium Matte Polymers</h4>
            <p className="text-[11px] text-content-secondary mt-1">
              Virgin Eco PLA, impact-resistant PETG, and heat-resilient ABS conditioned in dry-boxes.
            </p>
          </div>
          <div className="p-4 rounded-2xl bg-surface border border-border shadow-soft">
            <div className="w-8 h-8 rounded-xl bg-slate-100 flex items-center justify-center mx-auto mb-2 text-accent-blue">
              <Package className="w-4 h-4" />
            </div>
            <h4 className="text-xs font-bold text-content-primary">Eco Protective Packaging</h4>
            <p className="text-[11px] text-content-secondary mt-1">
              Reinforced 5-ply cartons, shock-absorbing honeycomb wrap, and transit damage replacement.
            </p>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
