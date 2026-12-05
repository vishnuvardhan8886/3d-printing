"use client";

import React, { useState, useEffect, useMemo } from "react";
import { PRODUCTS as DEFAULT_PRODUCTS } from "@/data/products";
import { CATEGORIES as DEFAULT_CATEGORIES } from "@/data/categories";
import { Product } from "@/types";
import { ProductCard } from "./ProductCard";
import { ProductDetailModal } from "./ProductDetailModal";
import { Search, X, RefreshCw } from "lucide-react";

interface ProductSectionProps {
  selectedCategory: string;
  onSelectCategory: (categoryId: string) => void;
}

export const ProductSection: React.FC<ProductSectionProps> = ({
  selectedCategory,
  onSelectCategory,
}) => {
  const [products, setProducts] = useState<Product[]>(DEFAULT_PRODUCTS);
  const [categories, setCategories] = useState<{ id: string; title: string }[]>(
    DEFAULT_CATEGORIES.map((c) => ({ id: c.id, title: c.title }))
  );
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeModalProduct, setActiveModalProduct] = useState<Product | null>(null);

  // Fetch dynamically from API (Supabase PostgreSQL backend)
  useEffect(() => {
    setLoading(true);
    Promise.all([
      fetch("/api/products").then((r) => r.json()),
      fetch("/api/categories").then((r) => r.json()),
    ])
      .then(([prodData, catData]) => {
        if (prodData.products && prodData.products.length > 0) {
          const mapped: any[] = prodData.products.map((p: any) => ({
            id: p.id,
            slug: p.slug || p.id,
            name: p.name,
            shortDescription: p.short_description || p.description?.slice(0, 80) + "...",
            fullDescription: p.description || p.short_description || "",
            price: Number(p.price),
            discountPrice: p.discount_price ? Number(p.discount_price) : null,
            category: p.category?.slug || p.category_id || "everyday-products",
            categoryName: p.category?.name || "Everyday Products",
            image:
              p.images?.[0]?.image_url ||
              "/images/product-placeholder.svg",
            imageAlt: p.images?.[0]?.alt_text || p.name,
            imageType: p.images?.[0]?.image_type || (p.is_published ? "studio_photo" : "concept_illustration"),
            isIllustration: Boolean(p.images?.[0]?.is_illustration ?? !p.is_published),
            dimensions: p.dimensions || "Standard",
            material: p.material || "Eco PLA",
            finish: p.finish || "Fine Layer Satin",
            isMadeToOrder: p.is_made_to_order ?? false,
            colors: p.colors || ["Alabaster White", "Slate Grey"],
          }));
          setProducts(mapped);
        }

        if (catData.categories && catData.categories.length > 0) {
          setCategories(
            catData.categories.map((c: any) => ({
              id: c.slug || c.id,
              title: c.name,
            }))
          );
        }
      })
      .catch((err) => {
        console.warn("Using fallback starter catalog", err);
      })
      .finally(() => setLoading(false));
  }, []);

  // Filter products by category and search query
  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      const matchesCategory =
        selectedCategory === "all" || product.category === selectedCategory;
      const matchesSearch =
        product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        product.shortDescription.toLowerCase().includes(searchQuery.toLowerCase()) ||
        product.categoryName.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCategory && matchesSearch;
    });
  }, [products, selectedCategory, searchQuery]);

  return (
    <section id="products" className="py-16 sm:py-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="text-center max-w-xl mx-auto mb-10 space-y-2">
          <h2 className="text-3xl sm:text-4xl font-extrabold text-content-primary tracking-tight">
            Explore Our Collection
          </h2>
          <p className="text-xs sm:text-sm text-content-secondary">
            Thoughtfully engineered 3D printed objects designed for function, durability, and minimalism.
          </p>
        </div>

        {/* Search & Category Filter Bar */}
        <div className="p-4 rounded-2xl bg-surface border border-border shadow-soft mb-8 flex flex-col md:flex-row items-center justify-between gap-4">
          {/* Category Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto w-full md:w-auto pb-1 md:pb-0 scrollbar-none">
            <button
              onClick={() => onSelectCategory("all")}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
                selectedCategory === "all"
                  ? "bg-primary text-white"
                  : "text-content-secondary hover:text-content-primary hover:bg-slate-50"
              }`}
            >
              All
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => onSelectCategory(cat.id)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
                  selectedCategory === cat.id
                    ? "bg-primary text-white"
                    : "text-content-secondary hover:text-content-primary hover:bg-slate-50"
                }`}
              >
                {cat.title}
              </button>
            ))}
          </div>

          {/* Search Box */}
          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-content-secondary absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search products..."
              className="w-full pl-9 pr-8 py-1.5 rounded-xl bg-background border border-border text-xs text-content-primary placeholder:text-content-secondary focus:outline-none focus:border-primary font-medium"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-content-secondary hover:text-content-primary"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Clean 4-Column Desktop Grid & 2-Column Mobile Grid */}
        {loading ? (
          <div className="p-12 text-center text-xs text-content-secondary">
            Loading products from database...
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="p-12 text-center bg-surface rounded-2xl border border-border">
            <p className="text-sm text-content-secondary">No products found matching &ldquo;{searchQuery}&rdquo;.</p>
            <button
              onClick={() => {
                setSearchQuery("");
                onSelectCategory("all");
              }}
              className="mt-3 px-4 py-2 rounded-xl bg-primary text-white text-xs font-semibold"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {filteredProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onViewDetails={(p) => setActiveModalProduct(p)}
              />
            ))}
          </div>
        )}
      </div>

      {/* Product Detail Modal */}
      <ProductDetailModal
        product={activeModalProduct}
        onClose={() => setActiveModalProduct(null)}
      />
    </section>
  );
};
