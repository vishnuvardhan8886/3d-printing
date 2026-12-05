"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Product, Category, Material, ProductApprovalChecklist } from "@/types/database";
import {
  UploadCloud,
  X,
  Plus,
  ArrowLeft,
  Check,
  Save,
  Image as ImageIcon,
  Star,
  Info,
  Calculator,
  Scale,
  Sparkles,
  ArrowRight,
  TrendingUp,
  Percent,
  Clock,
  Ruler,
  Layers,
  CheckCircle2,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { calculateProductCost, CostCalculationResult } from "@/lib/pricingCalculator";

interface ProductFormProps {
  initialProduct?: Product | null;
  isEditing?: boolean;
}

export const ProductForm: React.FC<ProductFormProps> = ({
  initialProduct,
  isEditing = false,
}) => {
  const router = useRouter();

  // 1. Basic Information
  const [name, setName] = useState(initialProduct?.name || "");
  const [slug, setSlug] = useState(initialProduct?.slug || "");
  const [description, setDescription] = useState(initialProduct?.description || "");
  const [categoryId, setCategoryId] = useState(initialProduct?.category_id || "");

  // 2. Images: Primary image and Gallery images
  const initialImages = initialProduct?.images?.map((i) => i.image_url) || [];
  const [mainImage, setMainImage] = useState<string>(
    initialImages[0] || "/images/product-placeholder.svg"
  );
  const [galleryImages, setGalleryImages] = useState<string[]>(
    initialImages.length > 1 ? initialImages.slice(1) : []
  );
  const [newGalleryUrl, setNewGalleryUrl] = useState("");
  const [mainUploadLoading, setMainUploadLoading] = useState(false);
  const [galleryUploadLoading, setGalleryUploadLoading] = useState(false);

  // 3. Pricing
  const [price, setPrice] = useState(initialProduct?.price ? String(initialProduct.price) : "");
  const [discountPrice, setDiscountPrice] = useState(
    initialProduct?.discount_price ? String(initialProduct.discount_price) : ""
  );

  // 4. Material & Colors
  const [material, setMaterial] = useState(initialProduct?.material || "VIFORGE Standard PLA");
  const [colors, setColors] = useState<string[]>(
    initialProduct?.colors && initialProduct.colors.length > 0
      ? initialProduct.colors
      : ["Alabaster White", "Slate Grey"]
  );
  const [newColorInput, setNewColorInput] = useState("");

  // 5. Weight & Dimensions (Length, Width, Height)
  const [weightGrams, setWeightGrams] = useState(
    initialProduct?.weight_grams ? String(initialProduct.weight_grams) : "120"
  );
  const [lengthMm, setLengthMm] = useState<string>(
    initialProduct?.length_mm ? String(initialProduct.length_mm) : "85"
  );
  const [widthMm, setWidthMm] = useState<string>(
    initialProduct?.width_mm ? String(initialProduct.width_mm) : "75"
  );
  const [heightMm, setHeightMm] = useState<string>(
    initialProduct?.height_mm ? String(initialProduct.height_mm) : "95"
  );
  const [dimensions, setDimensions] = useState(
    initialProduct?.dimensions || "85 × 75 × 95 mm"
  );

  // 6. Stock & Production Options
  const [stockType, setStockType] = useState<"ready" | "made_to_order">(
    initialProduct?.is_made_to_order ? "made_to_order" : "ready"
  );
  const [stockQuantity, setStockQuantity] = useState(
    initialProduct?.stock_quantity !== undefined ? String(initialProduct.stock_quantity) : "25"
  );
  const [estimatedPrintHours, setEstimatedPrintHours] = useState<number>(
    initialProduct?.estimated_print_time_hours ? Number(initialProduct.estimated_print_time_hours) : 3.5
  );

  // 7. Status & Visibility Flags
  const [isFeatured, setIsFeatured] = useState(initialProduct?.is_featured || false);
  const [isPublished, setIsPublished] = useState(initialProduct?.is_published || false);

  // 8. Statutory Launch Approval Checklist (Required for publication)
  const [checklist, setChecklist] = useState<ProductApprovalChecklist>(
    initialProduct?.approval_checklist || {
      details_confirmed: true,
      real_photos_uploaded: Boolean(initialProduct?.is_published),
      material_available: true,
      cost_calculation_valid: true,
      selling_price_approved: Boolean(initialProduct?.is_published),
      delivery_production_correct: true,
      approval_notes: "",
    }
  );

  // Materials & Categories
  const [categories, setCategories] = useState<Category[]>([]);
  const [materialsList, setMaterialsList] = useState<Material[]>([]);
  const [selectedMaterialId, setSelectedMaterialId] = useState<string>("");

  // Multi-Material secondary / support items
  const [secondaryMaterials, setSecondaryMaterials] = useState<
    Array<{ id: string; materialId: string; grams: string; wastagePercent: string; role: string }>
  >([]);

  // Pricing Calculator Parameters
  const [calcWastagePercent, setCalcWastagePercent] = useState<number>(
    initialProduct?.cost_profile?.wastage_percent !== undefined
      ? Number(initialProduct.cost_profile.wastage_percent)
      : 5
  );
  const [calcElectricityCost, setCalcElectricityCost] = useState<number>(
    initialProduct?.cost_profile?.electricity_cost !== undefined
      ? Number(initialProduct.cost_profile.electricity_cost)
      : 18
  );
  const [calcMachineCost, setCalcMachineCost] = useState<number>(
    initialProduct?.cost_profile?.machine_cost !== undefined
      ? Number(initialProduct.cost_profile.machine_cost)
      : 35
  );
  const [calcLabourCost, setCalcLabourCost] = useState<number>(
    initialProduct?.cost_profile?.labour_cost !== undefined
      ? Number(initialProduct.cost_profile.labour_cost)
      : 40
  );
  const [calcFinishingCost, setCalcFinishingCost] = useState<number>(
    initialProduct?.cost_profile?.finishing_cost !== undefined
      ? Number(initialProduct.cost_profile.finishing_cost)
      : 15
  );
  const [calcPackagingCost, setCalcPackagingCost] = useState<number>(
    initialProduct?.cost_profile?.packaging_cost !== undefined
      ? Number(initialProduct.cost_profile.packaging_cost)
      : 25
  );
  const [calcOtherExpenses, setCalcOtherExpenses] = useState<number>(
    initialProduct?.cost_profile?.other_expenses !== undefined
      ? Number(initialProduct.cost_profile.other_expenses)
      : 0
  );
  const [calcProfitMarkupPercent, setCalcProfitMarkupPercent] = useState<number>(
    initialProduct?.cost_profile?.profit_markup_percent !== undefined
      ? Number(initialProduct.cost_profile.profit_markup_percent)
      : 45
  );

  const [calcResult, setCalcResult] = useState<CostCalculationResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [calculatorOpen, setCalculatorOpen] = useState(true);

  // Sync dimensions whenever length, width, or height changes
  useEffect(() => {
    if (lengthMm && widthMm && heightMm) {
      setDimensions(`${lengthMm} × ${widthMm} × ${heightMm} mm`);
    }
  }, [lengthMm, widthMm, heightMm]);

  // Load categories, materials, and pricing defaults on mount
  useEffect(() => {
    fetch("/api/categories?all=true")
      .then((res) => res.json())
      .then((data) => {
        if (data.categories) {
          setCategories(data.categories);
          if (!categoryId && data.categories.length > 0) {
            setCategoryId(data.categories[0].id);
          }
        }
      })
      .catch((err) => console.error("Categories fetch error:", err));

    fetch("/api/materials?all=true")
      .then((res) => res.json())
      .then((data) => {
        if (data.materials && data.materials.length > 0) {
          setMaterialsList(data.materials);
          const cpMatId = initialProduct?.cost_profile?.material_id;
          if (cpMatId && data.materials.some((m: Material) => m.id === cpMatId)) {
            setSelectedMaterialId(cpMatId);
          } else {
            const match = data.materials.find(
              (m: Material) => m.name.toLowerCase() === (initialProduct?.material || "").toLowerCase()
            );
            if (match) {
              setSelectedMaterialId(match.id);
            } else {
              setSelectedMaterialId(data.materials[0].id);
            }
          }

          // Hydrate secondary materials if stored in cost_profile
          const multi = initialProduct?.cost_profile?.multi_materials;
          if (Array.isArray(multi) && multi.length > 1) {
            const extra = multi.slice(1).map((item: any, idx: number) => ({
              id: `sec-${Date.now()}-${idx}`,
              materialId: item.id || item.material_id || item.materialId || data.materials[0].id,
              grams: String(item.grams || 20),
              wastagePercent: String(item.wastagePercent !== undefined ? item.wastagePercent : 5),
              role: item.role || item.name || "Secondary / Support",
            }));
            setSecondaryMaterials(extra);
          }
        }
      })
      .catch((err) => console.error("Materials fetch error:", err));

    if (!initialProduct?.cost_profile) {
      fetch("/api/pricing-settings")
        .then((res) => res.json())
        .then((data) => {
          if (data.settings) {
            const s = data.settings;
            if (s.default_wastage_percent !== undefined) setCalcWastagePercent(Number(s.default_wastage_percent));
            if (s.default_profit_markup_percent !== undefined) setCalcProfitMarkupPercent(Number(s.default_profit_markup_percent));
            if (s.finishing_default !== undefined) setCalcFinishingCost(Number(s.finishing_default));
            if (s.packaging_default !== undefined) setCalcPackagingCost(Number(s.packaging_default));
          }
        })
        .catch((err) => console.error("Pricing settings fetch error:", err));
    }
  }, [initialProduct]);

  // Handlers for secondary / support materials
  const handleAddSecondaryMaterial = () => {
    const fallbackMatId = materialsList.length > 1 ? materialsList[1].id : (materialsList[0]?.id || "");
    setSecondaryMaterials((prev) => [
      ...prev,
      {
        id: `sec-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        materialId: fallbackMatId,
        grams: "25",
        wastagePercent: "5",
        role: "Support Material",
      },
    ]);
  };

  const handleUpdateSecondaryMaterial = (
    id: string,
    field: "materialId" | "grams" | "wastagePercent" | "role",
    value: string
  ) => {
    setSecondaryMaterials((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: value } : item))
    );
  };

  const handleRemoveSecondaryMaterial = (id: string) => {
    setSecondaryMaterials((prev) => prev.filter((item) => item.id !== id));
  };

  // Recalculate production cost live with multi-material support
  useEffect(() => {
    const selectedMat = materialsList.find((m) => m.id === selectedMaterialId);
    const costPerGram = selectedMat ? Number(selectedMat.cost_per_gram || 0.8) : 0.8;
    const primaryGrams = Number(weightGrams) || 0;

    const materialsUsage = [
      {
        id: selectedMaterialId || "primary",
        name: selectedMat ? `${selectedMat.name} (${selectedMat.type})` : "Primary Material",
        brand: selectedMat?.brand,
        type: selectedMat?.type,
        costPerGram,
        grams: primaryGrams,
        wastagePercent: calcWastagePercent,
        role: "Primary Build Material",
      },
      ...secondaryMaterials.map((sm) => {
        const mat = materialsList.find((m) => m.id === sm.materialId);
        return {
          id: sm.materialId,
          name: mat ? `${mat.name} (${mat.type})` : "Secondary Material",
          brand: mat?.brand,
          type: mat?.type,
          costPerGram: mat ? Number(mat.cost_per_gram || 0.8) : 0.8,
          grams: Number(sm.grams) || 0,
          wastagePercent: Number(sm.wastagePercent) || 0,
          role: sm.role || "Secondary Material",
        };
      }),
    ];

    const result = calculateProductCost({
      materials: materialsUsage,
      wastagePercent: calcWastagePercent,
      printTimeHours: estimatedPrintHours,
      electricityCost: calcElectricityCost,
      machineCost: calcMachineCost,
      labourCost: calcLabourCost,
      finishingCost: calcFinishingCost,
      packagingCost: calcPackagingCost,
      otherExpenses: calcOtherExpenses,
      profitMarkupPercent: calcProfitMarkupPercent,
    });

    setCalcResult(result);
  }, [
    selectedMaterialId,
    materialsList,
    weightGrams,
    secondaryMaterials,
    calcWastagePercent,
    estimatedPrintHours,
    calcElectricityCost,
    calcMachineCost,
    calcLabourCost,
    calcFinishingCost,
    calcPackagingCost,
    calcOtherExpenses,
    calcProfitMarkupPercent,
  ]);

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setName(val);
    if (!isEditing || !slug) {
      setSlug(
        val
          .toLowerCase()
          .trim()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-+|-+$/g, "")
      );
    }
  };

  const handleAddColor = () => {
    if (newColorInput.trim() && !colors.includes(newColorInput.trim())) {
      setColors([...colors, newColorInput.trim()]);
      setNewColorInput("");
    }
  };

  const handleRemoveColor = (col: string) => {
    setColors(colors.filter((c) => c !== col));
  };

  // Upload main image
  const handleMainImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setMainUploadLoading(true);
    setError("");

    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/admin/upload", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (res.ok && data.url) {
        setMainImage(data.url);
      } else {
        setError(data.error || "Failed to upload main image.");
      }
    } catch (err: any) {
      setError(err.message || "Upload network failure.");
    } finally {
      setMainUploadLoading(false);
    }
  };

  // Upload gallery image
  const handleGalleryImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setGalleryUploadLoading(true);
    setError("");

    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/admin/upload", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (res.ok && data.url) {
        setGalleryImages((prev) => [...prev, data.url]);
      } else {
        setError(data.error || "Failed to upload gallery image.");
      }
    } catch (err: any) {
      setError(err.message || "Upload network failure.");
    } finally {
      setGalleryUploadLoading(false);
    }
  };

  const handleAddGalleryUrl = () => {
    if (newGalleryUrl.trim() && !galleryImages.includes(newGalleryUrl.trim())) {
      setGalleryImages([...galleryImages, newGalleryUrl.trim()]);
      setNewGalleryUrl("");
    }
  };

  const handleRemoveGalleryImage = (index: number) => {
    setGalleryImages(galleryImages.filter((_, idx) => idx !== index));
  };

  const handlePromoteToMain = (index: number) => {
    const target = galleryImages[index];
    if (!target) return;
    const newGallery = galleryImages.filter((_, idx) => idx !== index);
    if (mainImage) newGallery.unshift(mainImage);
    setMainImage(target);
    setGalleryImages(newGallery);
  };

  const handleApplySuggestedPrice = () => {
    if (calcResult) {
      setPrice(String(Math.round(calcResult.suggestedSellingPrice)));
    }
  };

  const handleSubmit = async (publishStatus: boolean) => {
    if (!name.trim()) {
      setError("Product name is required.");
      return;
    }
    if (!price || Number(price) < 0) {
      setError("A valid selling price (INR) is required.");
      return;
    }

    if (publishStatus) {
      const isAllConfirmed =
        Boolean(checklist.details_confirmed) &&
        Boolean(checklist.real_photos_uploaded) &&
        Boolean(checklist.material_available) &&
        Boolean(checklist.cost_calculation_valid) &&
        Boolean(checklist.selling_price_approved) &&
        Boolean(checklist.delivery_production_correct);

      if (!isAllConfirmed) {
        setError(
          "Cannot publish: All 6 approval checklist items must be confirmed before publishing to the storefront."
        );
        return;
      }
    }

    setLoading(true);
    setError("");

    const activeMaterialObj = materialsList.find((m) => m.id === selectedMaterialId);
    const finalMaterialName = activeMaterialObj ? activeMaterialObj.name : material;

    // Combine main image + gallery images
    const allImages = [mainImage, ...galleryImages].filter(Boolean);

    const costProfilePayload = {
      material_id: selectedMaterialId || null,
      material_grams: calcResult?.totalMaterialGrams || Number(weightGrams) || 0,
      wastage_percent: calcWastagePercent,
      effective_material_grams: calcResult?.effectiveMaterialGrams || 0,
      material_cost_snapshot: calcResult?.materialCost || 0,
      print_time_hours: Number(estimatedPrintHours) || 3.0,
      electricity_cost: calcElectricityCost,
      machine_cost: calcMachineCost,
      labour_cost: calcLabourCost,
      finishing_cost: calcFinishingCost,
      packaging_cost: calcPackagingCost,
      other_expenses: calcOtherExpenses,
      total_production_cost: calcResult?.totalProductionCost || 0,
      profit_markup_percent: calcProfitMarkupPercent,
      suggested_price: calcResult?.suggestedSellingPrice || 0,
      manual_override_price:
        calcResult && Math.round(calcResult.suggestedSellingPrice) !== Number(price)
          ? Number(price)
          : null,
      multi_materials: calcResult?.materialsBreakdown || [],
    };

    const payload = {
      name: name.trim(),
      slug: slug.trim(),
      description: description.trim(),
      category_id: categoryId || null,
      price: Number(price),
      discount_price: discountPrice ? Number(discountPrice) : null,
      material: finalMaterialName,
      colors,
      dimensions: dimensions.trim(),
      length_mm: lengthMm ? Number(lengthMm) : null,
      width_mm: widthMm ? Number(widthMm) : null,
      height_mm: heightMm ? Number(heightMm) : null,
      weight_grams: weightGrams ? Number(weightGrams) : null,
      stock_quantity: stockType === "made_to_order" ? 0 : Number(stockQuantity || 0),
      is_made_to_order: stockType === "made_to_order",
      estimated_print_time_hours: Number(estimatedPrintHours) || 3.0,
      is_featured: isFeatured,
      is_published: publishStatus,
      image_urls: allImages,
      cost_profile: costProfilePayload,
      approval_checklist: checklist,
      approval_status: publishStatus ? "approved" : "draft_pending_review",
    };

    try {
      const url = isEditing && initialProduct ? `/api/products/${initialProduct.id}` : "/api/products";
      const method = isEditing ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const json = await res.json();

      if (!res.ok) {
        setError(json.error || "Failed to save product.");
      } else {
        router.push("/admin/products");
      }
    } catch (err: any) {
      setError(err.message || "Failed to submit product.");
    } finally {
      setLoading(false);
    }
  };

  const activeMaterial = materialsList.find((m) => m.id === selectedMaterialId);

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Top Bar / Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <Link
          href="/admin/products"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-content-secondary hover:text-content-primary"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Products</span>
        </Link>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={loading}
            onClick={() => handleSubmit(false)}
            className="px-4 py-2 rounded-xl border border-border bg-surface text-xs font-semibold text-content-secondary hover:text-content-primary hover:bg-slate-50 transition-colors shadow-xs"
          >
            Save as Draft
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => handleSubmit(true)}
            className="px-5 py-2 rounded-xl bg-primary text-white text-xs font-semibold hover:bg-primary-hover transition-colors shadow-soft flex items-center gap-1.5"
          >
            <Check className="w-3.5 h-3.5" />
            <span>Publish Product</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-800 flex items-center justify-between">
          <span>{error}</span>
          <button onClick={() => setError("")} className="font-bold">×</button>
        </div>
      )}

      {/* Main Grid: Form Sections */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Left 2 Columns: Core Product Information & Pricing Calculator */}
        <div className="lg:col-span-2 space-y-6">
          {/* Card 1: Product Basics */}
          <div className="p-6 rounded-3xl bg-surface border border-border shadow-soft space-y-4">
            <h3 className="text-base font-bold text-content-primary">1. Product Information</h3>

            <div>
              <label className="text-xs font-semibold text-content-primary block mb-1">
                Product Name *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={handleNameChange}
                placeholder="e.g. Minimalist Dual-Angle Phone Stand"
                className="w-full px-3.5 py-2.5 rounded-xl border border-border text-xs text-content-primary focus:outline-none focus:border-primary bg-background font-medium"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-content-primary block mb-1">
                Unique Slug (URL handle) *
              </label>
              <input
                type="text"
                required
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="minimalist-dual-angle-phone-stand"
                className="w-full px-3.5 py-2 rounded-xl border border-border text-xs text-content-primary focus:outline-none focus:border-primary bg-background font-mono"
              />
              <span className="text-[11px] text-content-secondary mt-0.5 block">
                Public URL: <code className="bg-slate-100 px-1 py-0.5 rounded text-[10px]">/products/{slug || "..."}</code>
              </span>
            </div>

            <div>
              <label className="text-xs font-semibold text-content-primary block mb-1">
                Product Description *
              </label>
              <textarea
                rows={4}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe features, functional utility, design notes, layer details, and everyday applications..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-border text-xs text-content-primary focus:outline-none focus:border-primary bg-background leading-relaxed"
              />
            </div>
          </div>

          {/* Card 2: Material-Based Cost & Profit Calculator */}
          <div className="p-6 rounded-3xl bg-surface border border-primary/20 shadow-soft space-y-5 relative overflow-hidden">
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-accent-blue text-primary flex items-center justify-center">
                  <Calculator className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-content-primary">
                    2. Production Cost & Profit Calculator
                  </h3>
                  <p className="text-[11px] text-content-secondary">
                    Actual fabrication cost and suggested price derived from material rate & production overhead.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCalculatorOpen(!calculatorOpen)}
                className="text-xs font-semibold text-primary hover:underline"
              >
                {calculatorOpen ? "Collapse" : "Expand"}
              </button>
            </div>

            {calculatorOpen && (
              <>
                {/* Material Selection */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-content-primary flex items-center gap-1.5">
                      <Scale className="w-3.5 h-3.5 text-primary" />
                      <span>Select Material & Real Spool Rate</span>
                    </label>
                    <Link
                      href="/admin/materials"
                      target="_blank"
                      className="text-[11px] text-primary hover:underline font-semibold"
                    >
                      Manage Materials & Stock →
                    </Link>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="sm:col-span-2">
                      <select
                        value={selectedMaterialId}
                        onChange={(e) => setSelectedMaterialId(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-border text-xs font-semibold text-content-primary bg-background focus:outline-none focus:border-primary"
                      >
                        {materialsList.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.name} ({m.type}) — ₹{Number(m.cost_per_gram).toFixed(3)}/g (₹{m.purchase_price}/{m.spool_weight_grams}g)
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="p-2 rounded-xl bg-slate-50 border border-slate-200 flex flex-col justify-center">
                      <span className="text-[10px] text-content-secondary uppercase font-semibold">Active Cost Rate</span>
                      <span className="text-xs font-bold text-content-primary">
                        ₹{Number(activeMaterial?.cost_per_gram || 0.8).toFixed(3)} / g
                      </span>
                    </div>
                  </div>

                  {/* Multi-Material & Secondary / Soluble Support Materials */}
                  <div className="pt-3 border-t border-border space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <Layers className="w-3.5 h-3.5 text-primary" />
                        <span className="text-xs font-bold text-content-primary">
                          Multi-Material / Support Additions
                        </span>
                        {secondaryMaterials.length > 0 && (
                          <span className="px-1.5 py-0.5 rounded-full bg-accent-blue text-primary text-[10px] font-bold">
                            +{secondaryMaterials.length}
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={handleAddSecondaryMaterial}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-primary/10 text-primary hover:bg-primary/20 text-xs font-semibold transition-colors"
                      >
                        <Plus className="w-3 h-3" />
                        <span>Add Support / Secondary Material</span>
                      </button>
                    </div>

                    {secondaryMaterials.length > 0 && (
                      <div className="space-y-2">
                        {secondaryMaterials.map((sec) => {
                          const mat = materialsList.find((m) => m.id === sec.materialId);
                          const costPerGram = mat ? Number(mat.cost_per_gram || 0.8) : 0.8;
                          const effGrams = (Number(sec.grams) || 0) * (1 + (Number(sec.wastagePercent) || 0) / 100);
                          const secCost = effGrams * costPerGram;

                          return (
                            <div
                              key={sec.id}
                              className="p-3 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center"
                            >
                              <div className="sm:col-span-3">
                                <label className="text-[10px] text-content-secondary uppercase font-semibold block mb-0.5">
                                  Role / Function
                                </label>
                                <input
                                  type="text"
                                  value={sec.role}
                                  onChange={(e) => handleUpdateSecondaryMaterial(sec.id, "role", e.target.value)}
                                  placeholder="e.g. PVA Soluble Support"
                                  className="w-full px-2.5 py-1.5 rounded-lg border border-border text-xs bg-white text-content-primary"
                                />
                              </div>

                              <div className="sm:col-span-4">
                                <label className="text-[10px] text-content-secondary uppercase font-semibold block mb-0.5">
                                  Filament Selection
                                </label>
                                <select
                                  value={sec.materialId}
                                  onChange={(e) => handleUpdateSecondaryMaterial(sec.id, "materialId", e.target.value)}
                                  className="w-full px-2.5 py-1.5 rounded-lg border border-border text-xs bg-white text-content-primary font-medium"
                                >
                                  {materialsList.map((m) => (
                                    <option key={m.id} value={m.id}>
                                      {m.name} ({m.type}) — ₹{Number(m.cost_per_gram).toFixed(3)}/g
                                    </option>
                                  ))}
                                </select>
                              </div>

                              <div className="sm:col-span-2">
                                <label className="text-[10px] text-content-secondary uppercase font-semibold block mb-0.5">
                                  Weight (g)
                                </label>
                                <input
                                  type="number"
                                  min="0"
                                  step="1"
                                  value={sec.grams}
                                  onChange={(e) => handleUpdateSecondaryMaterial(sec.id, "grams", e.target.value)}
                                  className="w-full px-2 py-1.5 rounded-lg border border-border text-xs font-bold bg-white text-content-primary"
                                />
                              </div>

                              <div className="sm:col-span-2">
                                <label className="text-[10px] text-content-secondary uppercase font-semibold block mb-0.5">
                                  Cost Est.
                                </label>
                                <div className="px-2 py-1.5 rounded-lg bg-slate-100 text-xs font-bold text-content-primary">
                                  ₹{secCost.toFixed(2)}
                                </div>
                              </div>

                              <div className="sm:col-span-1 flex items-center justify-end sm:pt-4">
                                <button
                                  type="button"
                                  onClick={() => handleRemoveSecondaryMaterial(sec.id)}
                                  className="p-1.5 text-content-secondary hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors"
                                  title="Remove material"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>

                {/* Overhead & Production Inputs */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                  <div>
                    <label className="text-[11px] font-semibold text-content-primary block mb-1">
                      Material Weight (g) *
                    </label>
                    <input
                      type="number"
                      min="1"
                      step="1"
                      value={weightGrams}
                      onChange={(e) => setWeightGrams(e.target.value)}
                      className="w-full px-3 py-1.5 rounded-xl border border-border text-xs font-bold text-content-primary bg-background focus:outline-none focus:border-primary"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-semibold text-content-primary block mb-1">
                      Wastage / Purge (%)
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="0.5"
                      value={calcWastagePercent}
                      onChange={(e) => setCalcWastagePercent(Number(e.target.value))}
                      className="w-full px-3 py-1.5 rounded-xl border border-border text-xs text-content-primary bg-background focus:outline-none focus:border-primary"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-semibold text-content-primary block mb-1">
                      Print Time (Hours)
                    </label>
                    <input
                      type="number"
                      min="0.1"
                      step="0.5"
                      value={estimatedPrintHours}
                      onChange={(e) => setEstimatedPrintHours(Number(e.target.value))}
                      className="w-full px-3 py-1.5 rounded-xl border border-border text-xs text-content-primary bg-background focus:outline-none focus:border-primary"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-semibold text-content-primary block mb-1">
                      Electricity Cost (₹)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={calcElectricityCost}
                      onChange={(e) => setCalcElectricityCost(Number(e.target.value))}
                      className="w-full px-3 py-1.5 rounded-xl border border-border text-xs text-content-primary bg-background focus:outline-none focus:border-primary"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="text-[11px] font-semibold text-content-primary block mb-1">
                      Machine Wear (₹)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={calcMachineCost}
                      onChange={(e) => setCalcMachineCost(Number(e.target.value))}
                      className="w-full px-3 py-1.5 rounded-xl border border-border text-xs text-content-primary bg-background focus:outline-none focus:border-primary"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-semibold text-content-primary block mb-1">
                      Labour / Tech (₹)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={calcLabourCost}
                      onChange={(e) => setCalcLabourCost(Number(e.target.value))}
                      className="w-full px-3 py-1.5 rounded-xl border border-border text-xs text-content-primary bg-background focus:outline-none focus:border-primary"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-semibold text-content-primary block mb-1">
                      Finishing (₹)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={calcFinishingCost}
                      onChange={(e) => setCalcFinishingCost(Number(e.target.value))}
                      className="w-full px-3 py-1.5 rounded-xl border border-border text-xs text-content-primary bg-background focus:outline-none focus:border-primary"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-semibold text-content-primary block mb-1">
                      Packaging Box (₹)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={calcPackagingCost}
                      onChange={(e) => setCalcPackagingCost(Number(e.target.value))}
                      className="w-full px-3 py-1.5 rounded-xl border border-border text-xs text-content-primary bg-background focus:outline-none focus:border-primary"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-semibold text-content-primary block mb-1">
                      Other Expenses (₹)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={calcOtherExpenses}
                      onChange={(e) => setCalcOtherExpenses(Number(e.target.value))}
                      placeholder="0"
                      className="w-full px-3 py-1.5 rounded-xl border border-border text-xs text-content-primary bg-background focus:outline-none focus:border-primary"
                    />
                  </div>

                  <div>
                    <label className="text-[11px] font-semibold text-content-primary block mb-1">
                      Profit Markup Percentage (%) *
                    </label>
                    <div className="relative">
                      <input
                        type="number"
                        min="0"
                        step="1"
                        value={calcProfitMarkupPercent}
                        onChange={(e) => setCalcProfitMarkupPercent(Number(e.target.value))}
                        className="w-full px-3 py-1.5 rounded-xl border border-border text-xs font-bold text-content-primary bg-background focus:outline-none focus:border-primary pr-8"
                      />
                      <span className="absolute right-3 top-2 text-xs text-content-secondary">%</span>
                    </div>
                  </div>
                </div>

                {/* Calculation Breakdown Results Card */}
                {calcResult && (
                  <div className="mt-4 p-4 rounded-2xl bg-gradient-to-br from-slate-50 to-[#E5EEFA]/30 border border-border space-y-4">
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                      <div className="p-2.5 rounded-xl bg-white border border-border shadow-xs">
                        <span className="text-[10px] text-content-secondary font-semibold uppercase block">
                          Material Cost
                        </span>
                        <span className="text-sm font-bold text-content-primary">
                          ₹{calcResult.materialCost.toFixed(2)}
                        </span>
                        <span className="text-[10px] text-content-secondary block">
                          ({calcResult.effectiveMaterialGrams}g @ {calcWastagePercent}% waste)
                        </span>
                      </div>

                      <div className="p-2.5 rounded-xl bg-white border border-border shadow-xs">
                        <span className="text-[10px] text-content-secondary font-semibold uppercase block">
                          Total Prod. Cost
                        </span>
                        <span className="text-sm font-bold text-slate-800">
                          ₹{calcResult.totalProductionCost.toFixed(2)}
                        </span>
                        <span className="text-[10px] text-content-secondary block">
                          Materials + Overhead
                        </span>
                      </div>

                      <div className="p-2.5 rounded-xl bg-white border border-border shadow-xs">
                        <span className="text-[10px] text-content-secondary font-semibold uppercase block">
                          Profit Earned
                        </span>
                        <span className="text-sm font-bold text-emerald-600">
                          +₹{calcResult.profitAmount.toFixed(2)}
                        </span>
                        <span className="text-[10px] text-emerald-700 font-semibold block">
                          {calcResult.profitMarkupPercent}% markup
                        </span>
                      </div>

                      <div className="p-2.5 rounded-xl bg-primary/10 border border-primary/30 shadow-xs">
                        <span className="text-[10px] text-primary font-bold uppercase block">
                          Suggested Price
                        </span>
                        <span className="text-base font-extrabold text-primary">
                          ₹{Math.round(calcResult.suggestedSellingPrice)}
                        </span>
                        <span className="text-[10px] text-content-secondary block">
                          {calcResult.profitMarginPercent}% net margin
                        </span>
                      </div>
                    </div>

                    {calcResult.materialsBreakdown && calcResult.materialsBreakdown.length > 1 && (
                      <div className="p-3 rounded-xl bg-white border border-border space-y-2">
                        <span className="text-[11px] font-bold text-content-primary block">
                          Itemized Material Weight & Cost Breakdown:
                        </span>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {calcResult.materialsBreakdown.map((mb, idx) => (
                            <div
                              key={idx}
                              className="p-2 rounded-lg bg-slate-50 border border-slate-200 text-xs flex items-center justify-between"
                            >
                              <div>
                                <span className="font-semibold text-content-primary block">
                                  {mb.name}
                                </span>
                                <span className="text-[10px] text-content-secondary">
                                  {mb.grams}g ({mb.effectiveGrams}g eff.) @ ₹{mb.costPerGram.toFixed(3)}/g
                                </span>
                              </div>
                              <span className="font-bold text-content-primary">₹{mb.cost.toFixed(2)}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="p-3 rounded-xl bg-white/80 border border-border text-[11px] text-content-secondary flex items-start gap-2">
                      <Info className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                      <div>
                        <strong className="text-content-primary">Markup vs. Margin: </strong>
                        With a <strong>{calcResult.profitMarkupPercent}% markup</strong> on cost (₹{calcResult.totalProductionCost.toFixed(2)}), 
                        profit is <strong>₹{calcResult.profitAmount.toFixed(2)}</strong>. This equals a 
                        <strong> {calcResult.profitMarginPercent}% profit margin</strong> on the suggested selling price of 
                        ₹{Math.round(calcResult.suggestedSellingPrice)}.
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <span className="text-xs text-content-secondary">
                        Current storefront price: <strong className="text-content-primary">₹{price || "0"}</strong>
                      </span>
                      <button
                        type="button"
                        onClick={handleApplySuggestedPrice}
                        className="px-4 py-2 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-hover shadow-soft transition-all flex items-center gap-1.5"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Apply Suggested Price (₹{Math.round(calcResult.suggestedSellingPrice)})</span>
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Card 3: Storefront Selling Price & Discount */}
          <div className="p-6 rounded-3xl bg-surface border border-border shadow-soft space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-content-primary">3. Storefront Selling Price</h3>
              <span className="text-[11px] text-content-secondary font-medium">
                Admin manual override permitted
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-semibold text-content-primary block mb-1">
                  Active Selling Price in INR (₹) *
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-2.5 text-xs font-bold text-content-secondary">₹</span>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    required
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    placeholder="399"
                    className="w-full pl-8 pr-3.5 py-2.5 rounded-xl border border-border text-sm text-content-primary focus:outline-none focus:border-primary bg-background font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-content-primary block mb-1">
                  Optional Discount / Original Price (₹)
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-2.5 text-xs font-bold text-content-secondary">₹</span>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={discountPrice}
                    onChange={(e) => setDiscountPrice(e.target.value)}
                    placeholder="e.g. 499 (strikeout price)"
                    className="w-full pl-8 pr-3.5 py-2.5 rounded-xl border border-border text-sm text-content-primary focus:outline-none focus:border-primary bg-background"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Card 4: Technical Specifications & Dimensions */}
          <div className="p-6 rounded-3xl bg-surface border border-border shadow-soft space-y-4">
            <h3 className="text-base font-bold text-content-primary">4. Technical Specifications & Dimensions</h3>

            {/* Granular Dimensions (L, W, H) */}
            <div>
              <label className="text-xs font-semibold text-content-primary block mb-1.5 flex items-center gap-1.5">
                <Ruler className="w-3.5 h-3.5 text-primary" />
                <span>Dimensions (Length × Width × Height in mm)</span>
              </label>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <span className="text-[10px] text-content-secondary font-medium uppercase block mb-1">Length (X)</span>
                  <input
                    type="number"
                    min="1"
                    value={lengthMm}
                    onChange={(e) => setLengthMm(e.target.value)}
                    placeholder="85"
                    className="w-full px-3 py-1.5 rounded-xl border border-border text-xs text-content-primary bg-background focus:outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <span className="text-[10px] text-content-secondary font-medium uppercase block mb-1">Width (Y)</span>
                  <input
                    type="number"
                    min="1"
                    value={widthMm}
                    onChange={(e) => setWidthMm(e.target.value)}
                    placeholder="75"
                    className="w-full px-3 py-1.5 rounded-xl border border-border text-xs text-content-primary bg-background focus:outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <span className="text-[10px] text-content-secondary font-medium uppercase block mb-1">Height (Z)</span>
                  <input
                    type="number"
                    min="1"
                    value={heightMm}
                    onChange={(e) => setHeightMm(e.target.value)}
                    placeholder="95"
                    className="w-full px-3 py-1.5 rounded-xl border border-border text-xs text-content-primary bg-background focus:outline-none focus:border-primary"
                  />
                </div>
              </div>
              <div className="mt-2 text-[11px] text-content-secondary">
                Formatted specification: <strong className="text-content-primary">{dimensions}</strong>
              </div>
            </div>

            {/* Colors */}
            <div className="pt-2 border-t border-border">
              <label className="text-xs font-semibold text-content-primary block mb-1.5">
                Available Color Options
              </label>
              <div className="flex flex-wrap gap-1.5 mb-2">
                {colors.map((c) => (
                  <span
                    key={c}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 text-xs font-medium text-content-primary"
                  >
                    <span>{c}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveColor(c)}
                      className="hover:text-rose-600"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
              <div className="flex gap-2 max-w-sm">
                <input
                  type="text"
                  value={newColorInput}
                  onChange={(e) => setNewColorInput(e.target.value)}
                  placeholder="Add color (e.g. Matte Black)"
                  className="flex-1 px-3 py-1.5 rounded-xl border border-border text-xs text-content-primary bg-background"
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddColor();
                    }
                  }}
                />
                <button
                  type="button"
                  onClick={handleAddColor}
                  className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-content-primary"
                >
                  Add
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Right 1 Column: Category, Inventory, Media & Flags */}
        <div className="space-y-6">
          {/* Card 5: Category & Visibility */}
          <div className="p-6 rounded-3xl bg-surface border border-border shadow-soft space-y-4">
            <h3 className="text-base font-bold text-content-primary">5. Category & Status</h3>

            <div>
              <label className="text-xs font-semibold text-content-primary block mb-1">
                Category Selection *
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-border text-xs font-semibold text-content-primary bg-background focus:outline-none focus:border-primary"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Inventory Type (Ready Stock vs Made to Order) */}
            <div className="pt-2 border-t border-border space-y-3">
              <label className="text-xs font-semibold text-content-primary block">
                Fulfillment Mode
              </label>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setStockType("ready")}
                  className={`p-2.5 rounded-xl border text-xs font-semibold flex flex-col items-center justify-center transition-all ${
                    stockType === "ready"
                      ? "border-primary bg-accent-blue/40 text-primary font-bold shadow-xs"
                      : "border-border bg-surface text-content-secondary hover:border-slate-300"
                  }`}
                >
                  <span>Ready Stock</span>
                  <span className="text-[10px] opacity-80">Immediate ship</span>
                </button>

                <button
                  type="button"
                  onClick={() => setStockType("made_to_order")}
                  className={`p-2.5 rounded-xl border text-xs font-semibold flex flex-col items-center justify-center transition-all ${
                    stockType === "made_to_order"
                      ? "border-primary bg-accent-lavender text-purple-900 font-bold shadow-xs"
                      : "border-border bg-surface text-content-secondary hover:border-slate-300"
                  }`}
                >
                  <span>Made to Order</span>
                  <span className="text-[10px] opacity-80">Print on demand</span>
                </button>
              </div>

              {stockType === "ready" && (
                <div>
                  <label className="text-[11px] font-semibold text-content-primary block mb-1">
                    Units in Stock
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={stockQuantity}
                    onChange={(e) => setStockQuantity(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-border text-xs text-content-primary bg-background focus:outline-none focus:border-primary"
                  />
                </div>
              )}
            </div>

            {/* Visibility Toggles */}
            <div className="pt-2 border-t border-border space-y-2.5">
              <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-content-primary">
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                  className="w-4 h-4 rounded border-border accent-primary cursor-pointer"
                />
                <span>Feature on Homepage</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-content-primary">
                <input
                  type="checkbox"
                  checked={isPublished}
                  onChange={(e) => setIsPublished(e.target.checked)}
                  className="w-4 h-4 rounded border-border accent-primary cursor-pointer"
                />
                <span>Publish to Storefront Catalog</span>
              </label>
            </div>
          </div>

          {/* Card 6: Main Product Image */}
          <div className="p-6 rounded-3xl bg-surface border border-border shadow-soft space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-content-primary">6. Main Product Image</h3>
              {mainImage && mainImage.startsWith("/uploads/") && (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                  Saved in Website
                </span>
              )}
            </div>

            <div className="aspect-square w-full rounded-2xl overflow-hidden bg-slate-100 border border-border relative group">
              <img
                src={mainImage || "/images/product-placeholder.svg"}
                alt="Main Preview"
                className="w-full h-full object-cover"
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = "/images/product-placeholder.svg";
                }}
              />
              <div className="absolute top-2 left-2 px-2.5 py-1 rounded-md bg-white/95 text-[10px] font-bold text-content-primary shadow-soft">
                Primary Image
              </div>
              {mainImage && mainImage !== "/images/product-placeholder.svg" && (
                <button
                  type="button"
                  onClick={() => setMainImage("/images/product-placeholder.svg")}
                  className="absolute top-2 right-2 p-1.5 rounded-full bg-white/90 text-content-secondary hover:text-rose-600 shadow-soft"
                  title="Reset to default placeholder"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Direct Upload from Gallery / Device */}
            <div>
              <label className="w-full flex flex-col items-center justify-center p-4 border-2 border-dashed border-primary/40 rounded-2xl cursor-pointer hover:border-primary hover:bg-sky-50/50 bg-slate-50/60 transition-all shadow-xs group">
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary group-hover:scale-110 transition-transform mb-2">
                  <ImageIcon className="w-5 h-5" />
                </div>
                <span className="text-xs font-bold text-content-primary group-hover:text-primary transition-colors">
                  {mainUploadLoading ? "Uploading from gallery..." : "📁 Upload Photo from Gallery / Device"}
                </span>
                <span className="text-[11px] text-content-secondary mt-0.5">
                  Click to select JPG, PNG, WEBP from your phone or PC
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/svg+xml,image/gif"
                  className="hidden"
                  onChange={handleMainImageUpload}
                  disabled={mainUploadLoading}
                />
              </label>
            </div>

            {/* Storage status notice */}
            <div className="p-2.5 rounded-xl bg-slate-50 border border-border text-[11px] text-content-secondary flex items-center gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>Uploaded photos are saved permanently in the website database (<code className="font-mono text-content-primary">/public/uploads/</code>).</span>
            </div>

            <div className="pt-1">
              <label className="text-[11px] font-medium text-content-secondary block mb-1">
                Or paste web URL:
              </label>
              <input
                type="url"
                value={mainImage}
                onChange={(e) => setMainImage(e.target.value)}
                placeholder="https://..."
                className="w-full px-3 py-1.5 rounded-xl border border-border text-xs text-content-primary bg-background"
              />
            </div>
          </div>

          {/* Card 7: Additional Product Gallery Images */}
          <div className="p-6 rounded-3xl bg-surface border border-border shadow-soft space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-content-primary">7. Additional Gallery Images</h3>
              <span className="text-[11px] text-content-secondary">{galleryImages.length} images</span>
            </div>

            {/* Gallery Grid */}
            {galleryImages.length > 0 && (
              <div className="grid grid-cols-2 gap-2">
                {galleryImages.map((img, idx) => (
                  <div
                    key={idx}
                    className="relative aspect-square rounded-xl overflow-hidden border border-border group bg-slate-100"
                  >
                    <img
                      src={img || "/images/product-placeholder.svg"}
                      alt={`Gallery ${idx + 1}`}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = "/images/product-placeholder.svg";
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveGalleryImage(idx)}
                      className="absolute top-1.5 right-1.5 p-1 rounded-full bg-white/90 text-content-secondary hover:text-rose-600 shadow-soft"
                      title="Remove image"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handlePromoteToMain(idx)}
                      className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded bg-white/90 hover:bg-white text-[9px] font-bold text-primary shadow-soft opacity-0 group-hover:opacity-100 transition-opacity"
                      title="Promote to Main Product Image"
                    >
                      Make Main
                    </button>
                    <span className="absolute bottom-1.5 left-1.5 px-1.5 py-0.5 rounded bg-white/90 text-[9px] font-semibold text-content-secondary">
                      #{idx + 1}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {/* Upload Additional View from Gallery / Device */}
            <div>
              <label className="w-full flex items-center justify-center gap-2 p-3 border-2 border-dashed border-border rounded-xl cursor-pointer hover:border-primary/50 hover:bg-slate-50 transition-colors">
                <UploadCloud className="w-4 h-4 text-primary" />
                <span className="text-xs font-semibold text-content-primary">
                  {galleryUploadLoading ? "Uploading view..." : "📁 Upload Additional View from Gallery"}
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/svg+xml,image/gif"
                  className="hidden"
                  onChange={handleGalleryImageUpload}
                  disabled={galleryUploadLoading}
                />
              </label>
            </div>

            {/* URL input */}
            <div className="flex gap-2">
              <input
                type="url"
                value={newGalleryUrl}
                onChange={(e) => setNewGalleryUrl(e.target.value)}
                placeholder="https://... (add via URL)"
                className="flex-1 px-3 py-1.5 rounded-xl border border-border text-xs text-content-primary bg-background"
              />
              <button
                type="button"
                onClick={handleAddGalleryUrl}
                className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-content-primary"
              >
                Add
              </button>
            </div>
          </div>

          {/* Card 8: Statutory Launch Approval Checklist */}
          <div className="p-6 rounded-3xl bg-surface border border-border shadow-soft space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-content-primary flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-primary" />
                <span>8. Launch Approval Checklist</span>
              </h3>
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-content-primary">
                {[
                  checklist.details_confirmed,
                  checklist.real_photos_uploaded,
                  checklist.material_available,
                  checklist.cost_calculation_valid,
                  checklist.selling_price_approved,
                  checklist.delivery_production_correct,
                ].filter(Boolean).length}{" "}
                / 6
              </span>
            </div>

            <p className="text-xs text-content-secondary leading-relaxed">
              Confirm all 6 statutory launch criteria before publishing this product to the customer storefront:
            </p>

            <div className="space-y-2 text-xs">
              <label className="flex items-start gap-2.5 p-2.5 rounded-xl bg-slate-50 border border-border cursor-pointer hover:bg-slate-100">
                <input
                  type="checkbox"
                  checked={checklist.details_confirmed}
                  onChange={(e) => setChecklist({ ...checklist, details_confirmed: e.target.checked })}
                  className="mt-0.5 rounded text-primary focus:ring-primary"
                />
                <div>
                  <strong className="block text-content-primary">1. Product Details Correct</strong>
                  <span className="text-[11px] text-content-secondary">Dimensions, weight, and description verified.</span>
                </div>
              </label>

              <label className="flex items-start gap-2.5 p-2.5 rounded-xl bg-slate-50 border border-border cursor-pointer hover:bg-slate-100">
                <input
                  type="checkbox"
                  checked={checklist.real_photos_uploaded}
                  onChange={(e) => setChecklist({ ...checklist, real_photos_uploaded: e.target.checked })}
                  className="mt-0.5 rounded text-primary focus:ring-primary"
                />
                <div>
                  <strong className="block text-content-primary">2. Real Photographs Uploaded</strong>
                  <span className="text-[11px] text-content-secondary">Actual physical samples or clearly labelled illustrations.</span>
                </div>
              </label>

              <label className="flex items-start gap-2.5 p-2.5 rounded-xl bg-slate-50 border border-border cursor-pointer hover:bg-slate-100">
                <input
                  type="checkbox"
                  checked={checklist.material_available}
                  onChange={(e) => setChecklist({ ...checklist, material_available: e.target.checked })}
                  className="mt-0.5 rounded text-primary focus:ring-primary"
                />
                <div>
                  <strong className="block text-content-primary">3. Material In Stock</strong>
                  <span className="text-[11px] text-content-secondary">Raw filament verified in studio inventory.</span>
                </div>
              </label>

              <label className="flex items-start gap-2.5 p-2.5 rounded-xl bg-slate-50 border border-border cursor-pointer hover:bg-slate-100">
                <input
                  type="checkbox"
                  checked={checklist.cost_calculation_valid}
                  onChange={(e) => setChecklist({ ...checklist, cost_calculation_valid: e.target.checked })}
                  className="mt-0.5 rounded text-primary focus:ring-primary"
                />
                <div>
                  <strong className="block text-content-primary">4. Cost Calculation Valid</strong>
                  <span className="text-[11px] text-content-secondary">13-component cost model verified.</span>
                </div>
              </label>

              <label className="flex items-start gap-2.5 p-2.5 rounded-xl bg-slate-50 border border-border cursor-pointer hover:bg-slate-100">
                <input
                  type="checkbox"
                  checked={checklist.selling_price_approved}
                  onChange={(e) => setChecklist({ ...checklist, selling_price_approved: e.target.checked })}
                  className="mt-0.5 rounded text-primary focus:ring-primary"
                />
                <div>
                  <strong className="block text-content-primary">5. Selling Price Approved</strong>
                  <span className="text-[11px] text-content-secondary">Selling price approved by owner.</span>
                </div>
              </label>

              <label className="flex items-start gap-2.5 p-2.5 rounded-xl bg-slate-50 border border-border cursor-pointer hover:bg-slate-100">
                <input
                  type="checkbox"
                  checked={checklist.delivery_production_correct}
                  onChange={(e) => setChecklist({ ...checklist, delivery_production_correct: e.target.checked })}
                  className="mt-0.5 rounded text-primary focus:ring-primary"
                />
                <div>
                  <strong className="block text-content-primary">6. Delivery & Production Correct</strong>
                  <span className="text-[11px] text-content-secondary">Lead time and packaging verified.</span>
                </div>
              </label>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
