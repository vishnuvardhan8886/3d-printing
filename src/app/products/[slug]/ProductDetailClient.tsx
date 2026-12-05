"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { QuoteModal } from "@/components/QuoteModal";
import { ProductCard, ProductCardData } from "@/components/ProductCard";
import { useCart } from "@/context/CartContext";
import { BRAND_CONFIG } from "@/config/brand";
import {
  ShoppingBag,
  ArrowRight,
  ShieldCheck,
  Truck,
  RotateCcw,
  Sparkles,
  Layers,
  Cpu,
  Ruler,
  Scale,
  MessageCircle,
  ChevronRight,
  ArrowLeft,
  Check,
  CheckCircle2,
  Heart,
  Star,
  MessageSquare,
  Award,
  Upload,
  X,
} from "lucide-react";

interface ProductDetailClientProps {
  initialProduct: any;
  slug?: string;
}

export default function ProductDetailClient({
  initialProduct,
  slug = initialProduct?.slug || initialProduct?.id,
}: ProductDetailClientProps) {
  const { addToCart } = useCart();

  const [product, setProduct] = useState<any>(initialProduct);
  const [relatedProducts, setRelatedProducts] = useState<ProductCardData[]>([]);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [selectedColor, setSelectedColor] = useState<string>(
    initialProduct?.colors?.[0] || "Alabaster White"
  );
  const [quantity, setQuantity] = useState(1);
  const [isQuoteOpen, setIsQuoteOpen] = useState(false);
  const [addedToast, setAddedToast] = useState(false);

  // Wishlist state
  const [isWishlisted, setIsWishlisted] = useState(false);

  // Reviews state
  const [reviews, setReviews] = useState<any[]>([]);
  const [reviewSummary, setReviewSummary] = useState<any>({
    average_rating: 0,
    total_reviews: 0,
    rating_breakdown: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
  });
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState("");
  const [reviewComment, setReviewComment] = useState("");
  const [reviewOrderId, setReviewOrderId] = useState("");
  const [reviewCustomerName, setReviewCustomerName] = useState("");
  const [reviewCustomerEmail, setReviewCustomerEmail] = useState("");
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [reviewSuccess, setReviewSuccess] = useState(false);

  // Track Recently Viewed & Wishlist
  useEffect(() => {
    if (!product) return;

    // Track recently viewed
    try {
      const raw = localStorage.getItem("viforge_recently_viewed") || localStorage.getItem("formora_recently_viewed");
      let list: string[] = raw ? JSON.parse(raw) : [];
      list = list.filter((id) => id !== product.id);
      list.unshift(product.id);
      localStorage.setItem("viforge_recently_viewed", JSON.stringify(list.slice(0, 10)));
    } catch {}

    // Check wishlist
    try {
      const rawW = localStorage.getItem("viforge_guest_wishlist") || localStorage.getItem("formora_guest_wishlist");
      if (rawW) {
        const wList = JSON.parse(rawW);
        if (Array.isArray(wList) && wList.includes(product.id)) {
          setIsWishlisted(true);
        }
      }
    } catch {}

    // Load reviews
    fetch(`/api/reviews?productId=${product.id}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.success) {
          setReviews(data.reviews || []);
          if (data.summary) setReviewSummary(data.summary);
        }
      })
      .catch(() => {});

    // Load related products
    fetch("/api/products")
      .then((r) => r.json())
      .then((allData) => {
        if (allData.products) {
          const filtered = allData.products
            .filter((p: any) => p.slug !== slug && p.id !== product.id)
            .slice(0, 4)
            .map((p: any) => ({
              id: p.id,
              slug: p.slug || p.id,
              name: p.name,
              shortDescription: p.short_description || p.description?.slice(0, 80) + "...",
              fullDescription: p.description || "",
              price: Number(p.price),
              discountPrice: p.discount_price ? Number(p.discount_price) : null,
              category: p.category?.slug || p.category_id || "everyday-products",
              categoryName: p.category?.name || "Everyday Products",
              image:
                p.images?.[0]?.image_url ||
                p.image ||
                "https://images.unsplash.com/photo-1579783902614-a3fb3927b675?auto=format&fit=crop&w=800&q=80",
              dimensions: p.dimensions || "Standard",
              material: p.material || "Eco PLA",
              isMadeToOrder: p.is_made_to_order ?? false,
              stockQuantity: p.stock_quantity ?? 20,
              colors: p.colors || ["Alabaster White"],
            }));
          setRelatedProducts(filtered);
        }
      })
      .catch(() => {});
  }, [product, slug]);

  const toggleWishlist = () => {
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

      if (nextState) {
        fetch("/api/account/wishlist", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ productId: product.id }),
        }).catch(() => {});
      } else {
        fetch(`/api/account/wishlist?productId=${product.id}`, { method: "DELETE" }).catch(() => {});
      }
    } catch {}
  };

  const handleAddToCart = () => {
    if (!product) return;

    const mainImage =
      product.images && product.images.length > 0
        ? product.images[0].image_url
        : product.image ||
          "https://images.unsplash.com/photo-1579783902614-a3fb3927b675?auto=format&fit=crop&w=800&q=80";

    addToCart(
      {
        productId: product.id,
        slug: product.slug || product.id,
        name: product.name,
        price: Number(product.price),
        image: mainImage,
        color: selectedColor || product.colors?.[0] || "Standard",
        material: product.material || "Eco PLA",
        isMadeToOrder: product.is_made_to_order ?? false,
      },
      quantity
    );

    setAddedToast(true);
    setTimeout(() => setAddedToast(false), 3000);
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setReviewError(null);

    if (!reviewTitle || !reviewComment || !reviewOrderId || !reviewCustomerEmail || !reviewCustomerName) {
      setReviewError("Please complete all required fields.");
      return;
    }

    try {
      setReviewSubmitting(true);
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: product.id,
          orderId: reviewOrderId.trim(),
          customerName: reviewCustomerName.trim(),
          customerEmail: reviewCustomerEmail.trim(),
          rating: reviewRating,
          title: reviewTitle.trim(),
          comment: reviewComment.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to submit review.");
      }

      setReviewSuccess(true);
      setReviews((prev) => [data.review, ...prev]);
      setTimeout(() => {
        setShowReviewModal(false);
        setReviewSuccess(false);
        setReviewTitle("");
        setReviewComment("");
        setReviewOrderId("");
      }, 2000);
    } catch (err: any) {
      setReviewError(err.message || "Failed to post review");
    } finally {
      setReviewSubmitting(false);
    }
  };

  if (!product) {
    return (
      <div className="min-h-screen bg-[#FAFBFD] flex flex-col text-[#253047]">
        <Navbar onOpenQuote={() => setIsQuoteOpen(true)} />
        <div className="flex-1 flex items-center justify-center p-8">
          <p className="text-sm text-[#788397]">Product not found.</p>
        </div>
        <Footer />
      </div>
    );
  }

  const galleryImages =
    product.images && product.images.length > 0
      ? product.images.map((img: any) => img.image_url || img)
      : [product.image || "https://images.unsplash.com/photo-1579783902614-a3fb3927b675?auto=format&fit=crop&w=800&q=80"];

  const isOutOfStock = (product.stock_quantity ?? 20) <= 0;

  return (
    <div className="min-h-screen bg-[#FAFBFD] flex flex-col text-[#253047]">
      <Navbar onOpenQuote={() => setIsQuoteOpen(true)} />

      {/* Added to cart toast */}
      {addedToast && (
        <div className="fixed bottom-6 right-6 z-50 p-4 rounded-2xl bg-[#253047] text-white shadow-soft-lg flex items-center gap-3 animate-in fade-in slide-in-from-bottom-3 duration-300">
          <div className="w-8 h-8 rounded-full bg-emerald-500 text-white flex items-center justify-center">
            <Check className="w-4 h-4" />
          </div>
          <div>
            <p className="text-xs font-bold">{product.name} added to cart</p>
            <p className="text-[11px] text-slate-300">Quantity: {quantity} • {selectedColor}</p>
          </div>
          <Link
            href="/checkout"
            className="ml-3 px-3 py-1.5 rounded-xl bg-white text-[#253047] text-xs font-bold hover:bg-slate-100 transition-colors"
          >
            Checkout
          </Link>
        </div>
      )}

      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 space-y-12">
        {/* Breadcrumb Navigation */}
        <nav className="flex items-center gap-2 text-xs text-[#788397]">
          <Link href="/" className="hover:text-primary transition-colors">Home</Link>
          <ChevronRight className="w-3.5 h-3.5" />
          <Link href="/products" className="hover:text-primary transition-colors">Catalog</Link>
          <ChevronRight className="w-3.5 h-3.5" />
          <span className="text-[#253047] font-semibold truncate max-w-xs">{product.name}</span>
        </nav>

        {/* Product Hero Section */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
          {/* Gallery Col */}
          <div className="lg:col-span-7 space-y-4">
            <div className="aspect-square w-full rounded-3xl overflow-hidden bg-white border border-[#E8ECF2] shadow-soft relative group">
              <img
                src={galleryImages[activeImageIndex] || galleryImages[0] || "/images/product-placeholder.svg"}
                alt={product.images?.[activeImageIndex]?.alt_text || product.name}
                className="w-full h-full object-cover"
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = "/images/product-placeholder.svg";
                }}
              />

              {/* Concept Illustration / Render Disclaimer Pill */}
              {(product.images?.[activeImageIndex]?.is_illustration ||
                product.images?.[activeImageIndex]?.image_type === "concept_illustration" ||
                product.images?.[0]?.is_illustration) && (
                <div className="absolute bottom-4 left-4 px-3 py-1 rounded-xl bg-slate-900/85 backdrop-blur-md text-white text-[10px] font-semibold flex items-center gap-1.5 shadow-soft border border-white/20">
                  <Sparkles className="w-3.5 h-3.5 text-blue-400" />
                  <span>Concept Illustration • Pre-Production 3D Model</span>
                </div>
              )}

              {/* Wishlist Floating Button */}
              <button
                type="button"
                onClick={toggleWishlist}
                className={`absolute top-4 right-4 p-3 rounded-2xl backdrop-blur-md shadow-soft transition-all ${
                  isWishlisted
                    ? "bg-rose-50 text-rose-500"
                    : "bg-white/90 text-[#788397] hover:text-rose-500 hover:bg-white"
                }`}
                title={isWishlisted ? "In Wishlist" : "Save to Wishlist"}
              >
                <Heart className={`w-5 h-5 ${isWishlisted ? "fill-rose-500 text-rose-500" : ""}`} />
              </button>
            </div>

            {/* Thumbnail Strip */}
            {galleryImages.length > 1 && (
              <div className="flex gap-3 overflow-x-auto pb-2">
                {galleryImages.map((img: string, idx: number) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setActiveImageIndex(idx)}
                    className={`w-20 h-20 rounded-2xl overflow-hidden border-2 transition-all shrink-0 ${
                      activeImageIndex === idx ? "border-primary shadow-soft" : "border-[#E8ECF2] opacity-70 hover:opacity-100"
                    }`}
                  >
                    <img
                      src={img || "/images/product-placeholder.svg"}
                      alt={product.images?.[idx]?.alt_text || `${product.name} ${idx + 1}`}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = "/images/product-placeholder.svg";
                      }}
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Details Col */}
          <div className="lg:col-span-5 space-y-6">
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold text-primary uppercase tracking-wider bg-primary/10 px-2.5 py-0.5 rounded-md">
                  {product.category?.name || product.category || "Everyday Products"}
                </span>

                {/* Rating Badge */}
                {reviewSummary.total_reviews > 0 && (
                  <div className="flex items-center gap-1 text-xs font-bold text-amber-600 bg-amber-50 px-2.5 py-0.5 rounded-md border border-amber-200">
                    <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                    <span>{reviewSummary.average_rating}</span>
                    <span className="text-[#788397] font-normal">({reviewSummary.total_reviews})</span>
                  </div>
                )}
              </div>

              <h1 className="text-2xl sm:text-3xl font-extrabold text-[#253047] tracking-tight">
                {product.name}
              </h1>

              <div className="flex items-baseline gap-3 pt-1">
                <span className="text-2xl font-mono font-extrabold text-[#253047]">
                  ₹{Number(product.price).toLocaleString("en-IN")}
                </span>
                {product.discount_price && (
                  <span className="text-sm font-mono text-[#788397] line-through">
                    ₹{Number(product.discount_price).toLocaleString("en-IN")}
                  </span>
                )}
                <span className="text-xs text-[#1e5631] font-semibold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                  Inclusive of all taxes
                </span>
              </div>
            </div>

            <p className="text-xs sm:text-sm text-[#788397] leading-relaxed">
              {product.description || product.short_description}
            </p>

            {/* Specifications Cards */}
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-2xl bg-white border border-[#E8ECF2] space-y-0.5">
                <span className="text-[#788397] font-medium flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-primary" />
                  Material
                </span>
                <p className="font-bold text-[#253047]">{product.material || "High-grade PLA"}</p>
              </div>

              <div className="p-3 rounded-2xl bg-white border border-[#E8ECF2] space-y-0.5">
                <span className="text-[#788397] font-medium flex items-center gap-1.5">
                  <Ruler className="w-3.5 h-3.5 text-primary" />
                  Dimensions
                </span>
                <p className="font-bold text-[#253047]">{product.dimensions || "Custom fit"}</p>
              </div>
            </div>

            {/* Color Selection */}
            {product.colors && product.colors.length > 0 && (
              <div className="space-y-2">
                <label className="text-xs font-bold text-[#253047] block">
                  Select Polymer Finish: <span className="text-primary font-normal">{selectedColor}</span>
                </label>
                <div className="flex flex-wrap gap-2">
                  {product.colors.map((c: string) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setSelectedColor(c)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                        selectedColor === c
                          ? "bg-[#253047] text-white border-[#253047] shadow-sm"
                          : "bg-white text-[#253047] border-[#E8ECF2] hover:bg-slate-50"
                      }`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Quantity & Add to Cart */}
            <div className="space-y-3 pt-2">
              <div className="flex items-center gap-3">
                <div className="flex items-center border border-[#E8ECF2] bg-white rounded-xl overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="px-3 py-2 text-sm text-[#788397] hover:bg-slate-50 transition-colors"
                  >
                    -
                  </button>
                  <span className="px-3 py-2 text-xs font-mono font-bold text-[#253047] min-w-[2rem] text-center">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => q + 1)}
                    className="px-3 py-2 text-sm text-[#788397] hover:bg-slate-50 transition-colors"
                  >
                    +
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleAddToCart}
                  disabled={isOutOfStock}
                  className="flex-1 py-3 px-6 rounded-2xl bg-primary hover:bg-primary-hover text-white font-bold text-xs shadow-soft transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span>{isOutOfStock ? "Out of Stock" : "Add to Cart"}</span>
                </button>
              </div>

              <div className="flex items-center justify-between text-[11px] text-[#788397] pt-2">
                <span className="flex items-center gap-1.5">
                  <Truck className="w-3.5 h-3.5 text-emerald-600" />
                  Dispatches in 24–48 hours
                </span>
                <span className="flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-primary" />
                  8-point QC inspected
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Customer Reviews Section */}
        <section className="pt-10 border-t border-[#E8ECF2] space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <Star className="w-5 h-5 text-amber-500 fill-amber-500" />
                <h2 className="text-xl font-extrabold text-[#253047]">Verified Customer Reviews</h2>
              </div>
              <p className="text-xs text-[#788397] mt-0.5">
                Authentic feedback from verified completed buyers on {BRAND_CONFIG.name}.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowReviewModal(true)}
              className="px-4 py-2 rounded-xl bg-white border border-[#E8ECF2] hover:bg-slate-50 text-xs font-bold text-[#253047] shadow-soft transition-all flex items-center gap-2 self-start sm:self-auto"
            >
              <MessageSquare className="w-3.5 h-3.5 text-primary" />
              <span>Write a Review</span>
            </button>
          </div>

          {/* Review Summary Breakdown */}
          {reviewSummary.total_reviews > 0 && (
            <div className="p-6 rounded-3xl bg-white border border-[#E8ECF2] shadow-soft grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
              <div className="md:col-span-4 text-center md:text-left space-y-1 md:border-r border-[#E8ECF2] md:pr-6">
                <span className="text-4xl font-extrabold text-[#253047] font-mono">
                  {reviewSummary.average_rating}
                </span>
                <div className="flex items-center justify-center md:justify-start gap-1 text-amber-500">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Star
                      key={s}
                      className={`w-4 h-4 ${
                        s <= Math.round(reviewSummary.average_rating) ? "fill-amber-500" : "text-slate-300"
                      }`}
                    />
                  ))}
                </div>
                <p className="text-xs text-[#788397]">Based on {reviewSummary.total_reviews} verified purchases</p>
              </div>

              <div className="md:col-span-8 space-y-1.5 text-xs">
                {[5, 4, 3, 2, 1].map((stars) => {
                  const count = reviewSummary.rating_breakdown[stars] || 0;
                  const pct =
                    reviewSummary.total_reviews > 0 ? Math.round((count / reviewSummary.total_reviews) * 100) : 0;
                  return (
                    <div key={stars} className="flex items-center gap-3">
                      <span className="w-8 font-semibold text-[#788397] flex items-center gap-1">
                        {stars} <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                      </span>
                      <div className="flex-1 h-2 rounded-full bg-slate-100 overflow-hidden">
                        <div className="h-full bg-amber-500 rounded-full" style={{ width: `${pct}%` }} />
                      </div>
                      <span className="w-8 text-right font-mono text-[#788397]">{count}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Reviews List */}
          {reviews.length === 0 ? (
            <div className="py-12 text-center max-w-sm mx-auto space-y-2">
              <MessageSquare className="w-8 h-8 text-[#788397] mx-auto opacity-40" />
              <p className="text-xs font-semibold text-[#253047]">No customer reviews yet</p>
              <p className="text-[11px] text-[#788397]">
                Ordered this product? Share your experience with the community.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {reviews.map((r) => (
                <div key={r.id} className="p-5 rounded-2xl bg-white border border-[#E8ECF2] shadow-soft space-y-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-[#253047]">{r.customer_name}</span>
                        {r.is_verified_purchase && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                            <Award className="w-3 h-3" />
                            Verified Purchase
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1 text-amber-500 mt-1">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star
                            key={s}
                            className={`w-3.5 h-3.5 ${s <= r.rating ? "fill-amber-500" : "text-slate-200"}`}
                          />
                        ))}
                      </div>
                    </div>
                    <span className="text-[10px] text-[#788397]">
                      {new Date(r.created_at).toLocaleDateString()}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <h4 className="text-xs font-bold text-[#253047]">{r.title}</h4>
                    <p className="text-xs text-[#788397] leading-relaxed">{r.comment}</p>
                  </div>

                  {/* Admin Response Card */}
                  {r.admin_response && (
                    <div className="p-3 rounded-xl bg-slate-50 border border-[#E8ECF2] space-y-1 text-xs">
                      <div className="flex items-center gap-1.5 text-primary font-bold text-[11px]">
                        <span>Response from {BRAND_CONFIG.name}</span>
                      </div>
                      <p className="text-xs text-[#253047] italic">"{r.admin_response}"</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Related Products Grid */}
        {relatedProducts.length > 0 && (
          <section className="pt-10 border-t border-[#E8ECF2] space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-extrabold text-[#253047]">Complementary Prints</h2>
              <Link href="/products" className="text-xs font-semibold text-primary hover:text-primary-hover flex items-center gap-1">
                <span>View catalog</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {relatedProducts.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </section>
        )}
      </main>

      {/* Write a Review Modal */}
      {showReviewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-3xl bg-white border border-[#E8ECF2] p-6 shadow-soft-xl space-y-5">
            <div className="flex justify-between items-center border-b border-[#E8ECF2] pb-3">
              <h3 className="text-base font-bold text-[#253047]">Write a Product Review</h3>
              <button
                type="button"
                onClick={() => setShowReviewModal(false)}
                className="text-[#788397] hover:text-[#253047] p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {reviewSuccess ? (
              <div className="py-8 text-center space-y-3">
                <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
                <p className="text-sm font-bold text-[#253047]">Thank you! Your review is published.</p>
              </div>
            ) : (
              <form onSubmit={handleSubmitReview} className="space-y-4 text-xs">
                {reviewError && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-medium">
                    {reviewError}
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="font-semibold text-[#253047]">Your Name *</label>
                    <input
                      type="text"
                      required
                      value={reviewCustomerName}
                      onChange={(e) => setReviewCustomerName(e.target.value)}
                      placeholder="e.g. Vikram R."
                      className="w-full px-3 py-2 rounded-xl bg-background border border-[#E8ECF2] text-xs focus:outline-none focus:border-primary"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="font-semibold text-[#253047]">Account Email *</label>
                    <input
                      type="email"
                      required
                      value={reviewCustomerEmail}
                      onChange={(e) => setReviewCustomerEmail(e.target.value)}
                      placeholder="Email used for order"
                      className="w-full px-3 py-2 rounded-xl bg-background border border-[#E8ECF2] text-xs focus:outline-none focus:border-primary"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-[#253047]">Completed Order Number *</label>
                  <input
                    type="text"
                    required
                    value={reviewOrderId}
                    onChange={(e) => setReviewOrderId(e.target.value.toUpperCase())}
                    placeholder="e.g. FR-ORD-00010"
                    className="w-full px-3 py-2 rounded-xl bg-background border border-[#E8ECF2] text-xs font-mono uppercase focus:outline-none focus:border-primary"
                  />
                  <p className="text-[10px] text-[#788397]">
                    Only verified completed buyers with this order reference can publish reviews.
                  </p>
                </div>

                <div className="space-y-1.5">
                  <label className="font-semibold text-[#253047]">Your Rating *</label>
                  <div className="flex items-center gap-2">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setReviewRating(s)}
                        className="p-1 hover:scale-110 transition-transform"
                      >
                        <Star
                          className={`w-6 h-6 ${s <= reviewRating ? "fill-amber-500 text-amber-500" : "text-slate-300"}`}
                        />
                      </button>
                    ))}
                    <span className="text-xs font-bold text-[#253047] ml-2">{reviewRating} of 5 Stars</span>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-[#253047]">Review Headline *</label>
                  <input
                    type="text"
                    required
                    value={reviewTitle}
                    onChange={(e) => setReviewTitle(e.target.value)}
                    placeholder="e.g. Precision tolerances and clean finish"
                    className="w-full px-3 py-2 rounded-xl bg-background border border-[#E8ECF2] text-xs focus:outline-none focus:border-primary"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-[#253047]">Detailed Review *</label>
                  <textarea
                    rows={4}
                    required
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    placeholder="Share how this printed part fit your requirements, strength, surface texture, and delivery..."
                    className="w-full px-3 py-2 rounded-xl bg-background border border-[#E8ECF2] text-xs focus:outline-none focus:border-primary"
                  />
                </div>

                <div className="flex justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowReviewModal(false)}
                    className="px-4 py-2 rounded-xl bg-slate-100 text-[#253047] font-semibold text-xs"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={reviewSubmitting}
                    className="px-5 py-2 rounded-xl bg-primary text-white font-bold text-xs shadow-soft hover:bg-primary-hover disabled:opacity-50"
                  >
                    {reviewSubmitting ? "Verifying..." : "Submit Review"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      <Footer />
      {isQuoteOpen && <QuoteModal isOpen={isQuoteOpen} onClose={() => setIsQuoteOpen(false)} />}
    </div>
  );
}

