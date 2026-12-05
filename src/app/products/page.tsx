"use client";

import React, { useState, useEffect, useMemo } from "react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { QuoteModal } from "@/components/QuoteModal";
import { ProductCard, ProductCardData } from "@/components/ProductCard";
import {
  Search,
  SlidersHorizontal,
  X,
  Filter,
  Layers,
  Sparkles,
  ArrowUpDown,
  RefreshCw,
} from "lucide-react";
import { Category } from "@/types/database";

export default function ProductsPage() {
  const [products, setProducts] = useState<ProductCardData[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [isQuoteOpen, setIsQuoteOpen] = useState(false);

  // Filters state
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedMaterial, setSelectedMaterial] = useState("all");
  const [sortBy, setSortBy] = useState<"featured" | "price-asc" | "price-desc" | "name">("featured");
  const [inStockOnly, setInStockOnly] = useState(false);

  // Fetch products and categories from database API
  useEffect(() => {
    setLoading(true);
    Promise.all([
      fetch("/api/products").then((r) => r.json()),
      fetch("/api/categories").then((r) => r.json()),
    ])
      .then(([prodData, catData]) => {
        if (prodData.products) {
          const mapped: ProductCardData[] = prodData.products.map((p: any) => ({
            id: p.id,
            slug: p.slug || p.id,
            name: p.name,
            shortDescription: p.short_description || p.description?.slice(0, 85) + "...",
            fullDescription: p.description || "",
            price: Number(p.price),
            discountPrice: p.discount_price ? Number(p.discount_price) : null,
            category: p.category?.slug || p.category_id || "everyday-products",
            categoryName: p.category?.name || "Everyday Products",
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

        if (catData.categories) {
          setCategories(catData.categories);
        }
      })
      .catch((err) => console.error("Failed to load catalog:", err))
      .finally(() => setLoading(false));
  }, []);

  // Filter & Sort Logic
  const filteredProducts = useMemo(() => {
    let result = products.filter((p) => {
      // Category filter
      const matchesCategory =
        selectedCategory === "all" ||
        p.category === selectedCategory ||
        p.categoryName?.toLowerCase() === selectedCategory.toLowerCase();

      // Material filter
      const matchesMaterial =
        selectedMaterial === "all" ||
        (p.material && p.material.toLowerCase().includes(selectedMaterial.toLowerCase()));

      // In-stock filter
      const matchesStock = !inStockOnly || (!p.isMadeToOrder && (p.stockQuantity ?? 0) > 0);

      // Search query
      const matchesSearch =
        !searchQuery.trim() ||
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (p.shortDescription && p.shortDescription.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (p.material && p.material.toLowerCase().includes(searchQuery.toLowerCase()));

      return matchesCategory && matchesMaterial && matchesStock && matchesSearch;
    });

    // Sorting
    if (sortBy === "price-asc") {
      result.sort((a, b) => a.price - b.price);
    } else if (sortBy === "price-desc") {
      result.sort((a, b) => b.price - a.price);
    } else if (sortBy === "name") {
      result.sort((a, b) => a.name.localeCompare(b.name));
    }

    return result;
  }, [products, selectedCategory, selectedMaterial, inStockOnly, searchQuery, sortBy]);

  // Unique materials from available products
  const availableMaterials = useMemo(() => {
    const set = new Set<string>();
    products.forEach((p) => {
      if (p.material) set.add(p.material);
    });
    return Array.from(set);
  }, [products]);

  const resetFilters = () => {
    setSelectedCategory("all");
    setSelectedMaterial("all");
    setSearchQuery("");
    setInStockOnly(false);
    setSortBy("featured");
  };

  return (
    <div className="min-h-screen flex flex-col bg-background text-content-primary">
      {/* 1. Global Navigation Bar */}
      <Navbar onOpenQuote={() => setIsQuoteOpen(true)} />

      <main className="flex-1 py-10 sm:py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          {/* Page Banner / Header */}
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-accent-blue/60 text-content-primary text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5 text-primary" />
              <span>Studio Crafted 3D Objects</span>
            </span>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-content-primary">
              Explore Our Collection
            </h1>
            <p className="text-xs sm:text-sm text-content-secondary leading-relaxed">
              Thoughtfully engineered 3D printed objects designed for function, durability, and minimalism.
              Fabricated in India using high-grade polymers and eco-friendly filaments.
            </p>
          </div>

          {/* Filtering & Controls Bar */}
          <div className="p-4 sm:p-5 rounded-2xl bg-surface border border-border shadow-soft space-y-4">
            {/* Top row: Search input & Sort selector */}
            <div className="flex flex-col sm:flex-row items-center gap-3">
              {/* Search Bar */}
              <div className="relative flex-1 w-full">
                <Search className="w-4 h-4 text-content-secondary absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search products by title, function, or material..."
                  className="w-full pl-10 pr-9 py-2.5 rounded-xl border border-border text-xs text-content-primary placeholder:text-content-secondary/70 focus:outline-none focus:border-primary bg-background"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery("")}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-content-secondary hover:text-content-primary"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Sort selector */}
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <div className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-border bg-background text-xs text-content-secondary shrink-0">
                  <ArrowUpDown className="w-3.5 h-3.5 text-content-primary" />
                  <span className="font-medium hidden md:inline">Sort:</span>
                  <select
                    value={sortBy}
                    onChange={(e: any) => setSortBy(e.target.value)}
                    className="bg-transparent font-semibold text-content-primary focus:outline-none cursor-pointer"
                  >
                    <option value="featured">Featured First</option>
                    <option value="price-asc">Price: Low to High</option>
                    <option value="price-desc">Price: High to Low</option>
                    <option value="name">Name: A to Z</option>
                  </select>
                </div>

                {/* In Stock toggle */}
                <label className="flex items-center gap-2 px-3 py-2 rounded-xl border border-border bg-background cursor-pointer text-xs font-semibold text-content-primary shrink-0 select-none">
                  <input
                    type="checkbox"
                    checked={inStockOnly}
                    onChange={(e) => setInStockOnly(e.target.checked)}
                    className="w-4 h-4 rounded border-border accent-primary cursor-pointer"
                  />
                  <span>Ready to Ship Only</span>
                </label>
              </div>
            </div>

            {/* Bottom row: Category Pills & Material Filter */}
            <div className="pt-3 border-t border-border flex flex-col md:flex-row md:items-center justify-between gap-3">
              {/* Category Pills */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 scrollbar-none">
                <button
                  onClick={() => setSelectedCategory("all")}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold shrink-0 transition-colors ${
                    selectedCategory === "all"
                      ? "bg-primary text-white shadow-soft"
                      : "bg-slate-100 text-content-secondary hover:text-content-primary hover:bg-slate-200"
                  }`}
                >
                  All Categories
                </button>

                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    onClick={() => setSelectedCategory(cat.slug || cat.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold shrink-0 transition-colors ${
                      selectedCategory === (cat.slug || cat.id)
                        ? "bg-primary text-white shadow-soft"
                        : "bg-slate-100 text-content-secondary hover:text-content-primary hover:bg-slate-200"
                    }`}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>

              {/* Material Dropdown */}
              <div className="flex items-center gap-2 text-xs">
                <span className="text-content-secondary font-medium shrink-0">Material:</span>
                <select
                  value={selectedMaterial}
                  onChange={(e) => setSelectedMaterial(e.target.value)}
                  className="px-2.5 py-1.5 rounded-xl border border-border bg-background font-semibold text-content-primary focus:outline-none cursor-pointer"
                >
                  <option value="all">All Materials</option>
                  {availableMaterials.map((mat) => (
                    <option key={mat} value={mat}>
                      {mat}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Results Count & Reset indicator */}
          <div className="flex items-center justify-between text-xs text-content-secondary">
            <span>
              Showing <strong className="text-content-primary">{filteredProducts.length}</strong>{" "}
              {filteredProducts.length === 1 ? "product" : "products"}
            </span>

            {(selectedCategory !== "all" ||
              selectedMaterial !== "all" ||
              searchQuery ||
              inStockOnly ||
              sortBy !== "featured") && (
              <button
                onClick={resetFilters}
                className="text-primary hover:underline font-semibold flex items-center gap-1"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Reset all filters</span>
              </button>
            )}
          </div>

          {/* Products Grid */}
          {loading ? (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
              {[...Array(8)].map((_, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl bg-surface border border-border p-4 animate-pulse space-y-3"
                >
                  <div className="aspect-square bg-slate-100 rounded-xl" />
                  <div className="h-4 bg-slate-100 rounded-md w-3/4" />
                  <div className="h-3 bg-slate-100 rounded-md w-1/2" />
                  <div className="h-8 bg-slate-100 rounded-xl mt-4" />
                </div>
              ))}
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="p-12 rounded-3xl bg-surface border border-border text-center max-w-md mx-auto space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center mx-auto text-content-secondary">
                <Filter className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-content-primary">No products match your criteria</h3>
              <p className="text-xs text-content-secondary">
                Try clearing your search query or selecting another category to see more 3D printed models.
              </p>
              <button
                onClick={resetFilters}
                className="mt-2 px-4 py-2 rounded-xl bg-primary text-white text-xs font-semibold hover:bg-primary-hover shadow-soft"
              >
                Clear Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
              {filteredProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}

          {/* Custom Printing CTA Box */}
          <div className="mt-12 p-8 rounded-3xl bg-gradient-to-r from-accent-blue/30 via-white to-accent-lavender/30 border border-border flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="space-y-2 text-center md:text-left">
              <span className="text-[11px] font-bold text-primary uppercase tracking-wider">
                Need a Custom Design or Dimension?
              </span>
              <h2 className="text-xl sm:text-2xl font-extrabold text-content-primary">
                Upload your 3D CAD / STL file for instant production
              </h2>
              <p className="text-xs text-content-secondary max-w-xl">
                Have a 3D model from Thingiverse, Printables, or your own CAD design? We offer precision
                FDM & Resin printing with fast pan-India shipping.
              </p>
            </div>
            <button
              onClick={() => setIsQuoteOpen(true)}
              className="px-6 py-3 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-hover transition-colors shadow-soft shrink-0"
            >
              Request Custom Print
            </button>
          </div>
        </div>
      </main>

      {/* 3. Global Footer */}
      <Footer />

      {/* Instant Quote Modal */}
      <QuoteModal isOpen={isQuoteOpen} onClose={() => setIsQuoteOpen(false)} />
    </div>
  );
}

