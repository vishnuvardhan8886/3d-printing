import fs from "fs";
import path from "path";
import { Product, ProductImage } from "@/types/database";
import { PRODUCTS as DEFAULT_PRODUCTS } from "@/data/products";
import { CATEGORIES as DEFAULT_CATEGORIES } from "@/data/categories";
import { createAdminClient } from "@/lib/supabase/admin";
import { assertProductionDatabase } from "@/lib/databaseHealth";

const DATA_DIR = path.join(process.cwd(), "src", "data");
const STORE_FILE = path.join(DATA_DIR, "custom_products.json");

function isSupabaseLive(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      !process.env.NEXT_PUBLIC_SUPABASE_URL.includes("placeholder") &&
      process.env.SUPABASE_SERVICE_ROLE_KEY &&
      !process.env.SUPABASE_SERVICE_ROLE_KEY.includes("placeholder")
  );
}

// Convert starter items to full Product type
function getInitialSeedProducts(): any[] {
  return DEFAULT_PRODUCTS.map((p, idx) => ({
    id: `seed-prod-${idx + 1}-${p.id}`,
    name: p.name,
    slug: p.id,
    description: p.fullDescription,
    category_id: p.category,
    price: p.price,
    discount_price: null,
    material: p.material,
    colors: ["Alabaster White", "Slate Grey", "Matte Black"],
    dimensions: p.dimensions,
    length_mm: null,
    width_mm: null,
    height_mm: null,
    weight_grams: 110,
    stock_quantity: 20,
    is_made_to_order: false,
    estimated_print_time_hours: 3.5,
    is_featured: true,
    is_published: true,
    is_deleted: false,
    category: {
      id: p.category,
      name: p.categoryName,
      slug: p.category,
    },
    images: [
      {
        id: `img-1-${p.id}`,
        image_url: p.image,
        is_primary: true,
        display_order: 0,
      },
      {
        id: `img-2-${p.id}`,
        image_url: "/images/product-placeholder.svg",
        is_primary: false,
        display_order: 1,
      },
    ],
    created_at: new Date(Date.now() - (10 - idx) * 3600000).toISOString(),
    updated_at: new Date().toISOString(),
  }));
}

// Read local JSON store
function readLocalStore(): any[] {
  try {
    if (!fs.existsSync(STORE_FILE)) {
      const initial = getInitialSeedProducts();
      fs.writeFileSync(STORE_FILE, JSON.stringify(initial, null, 2), "utf-8");
      return initial;
    }
    const raw = fs.readFileSync(STORE_FILE, "utf-8");
    return JSON.parse(raw);
  } catch (err) {
    console.error("Error reading products store file:", err);
    return getInitialSeedProducts();
  }
}

// Write local JSON store
function writeLocalStore(products: any[]) {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(STORE_FILE, JSON.stringify(products, null, 2), "utf-8");
  } catch (err) {
    console.error("Error writing products store file:", err);
  }
}

export interface ProductQueryOptions {
  admin?: boolean;
  category?: string;
  search?: string;
  featured?: boolean;
  sort?: "name" | "price-asc" | "price-desc" | "date-desc" | "date-asc" | string;
}

function sanitizeForPublic(p: any): any {
  if (!p) return null;
  const {
    cost_profile,
    production_cost,
    profit_markup_percent,
    profit_amount,
    internal_notes,
    costCalculation,
    approval_checklist,
    suggested_price,
    electricity_cost,
    machine_cost,
    labour_cost,
    finishing_cost,
    packaging_cost,
    failed_print_allowance,
    actual_cost,
    is_physically_calibrated,
    launch_cohort,
    launch_cohort_approved_at,
    launch_cohort_approved_by,
    actual_total_cost,
    actual_gross_profit,
    actual_margin_percent,
    variance_amount,
    variance_percent,
    ...publicFields
  } = p;
  return publicFields;
}

// 1. GET ALL PRODUCTS
export async function getProducts(options: ProductQueryOptions = {}): Promise<any[]> {
  if (isSupabaseLive()) {
    try {
      const supabase = createAdminClient();
      let query = supabase
        .from("products")
        .select("*, category:categories(id, name, slug), images:product_images(*)")
        .eq("is_deleted", false);

      if (!options.admin) {
        query = query.eq("is_published", true);
      }
      if (options.featured) {
        query = query.eq("is_featured", true);
      }
      if (options.category && options.category !== "all") {
        query = query.eq("category_id", options.category);
      }
      if (options.search) {
        query = query.ilike("name", `%${options.search}%`);
      }

      const { data, error } = await query.order("created_at", { ascending: false });
      if (!error && data && data.length > 0) {
        const sorted = sortProducts(data, options.sort);
        return options.admin ? sorted : sorted.map(sanitizeForPublic);
      }
    } catch (sbErr) {
      console.warn("Supabase query error, falling back to local store:", sbErr);
    }
  }

  // Local fallback
  let items = readLocalStore();

  // Filter deleted
  items = items.filter((p) => !p.is_deleted);

  // Filter unpublished if not admin
  if (!options.admin) {
    items = items.filter((p) => p.is_published);
  }

  // Filter featured
  if (options.featured) {
    items = items.filter((p) => p.is_featured);
  }

  // Filter category
  if (options.category && options.category !== "all") {
    const targetCat = options.category.toLowerCase();
    const catVal = options.category;
    items = items.filter(
      (p) =>
        p.category_id === catVal ||
        p.category?.slug === catVal ||
        p.category?.id === catVal ||
        p.category?.name?.toLowerCase() === targetCat
    );
  }

  // Filter search
  if (options.search) {
    const q = options.search.toLowerCase();
    items = items.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        (p.description && p.description.toLowerCase().includes(q)) ||
        (p.material && p.material.toLowerCase().includes(q))
    );
  }

  const sorted = sortProducts(items, options.sort);
  return options.admin ? sorted : sorted.map(sanitizeForPublic);
}

// 2. GET SINGLE PRODUCT BY ID OR SLUG
export async function getProductByIdOrSlug(idOrSlug: string, admin = false): Promise<any | null> {
  if (isSupabaseLive()) {
    try {
      const supabase = createAdminClient();
      const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(idOrSlug);
      let query = supabase
        .from("products")
        .select("*, category:categories(*), images:product_images(*)")
        .eq("is_deleted", false);

      if (isUUID) {
        query = query.eq("id", idOrSlug);
      } else {
        query = query.eq("slug", idOrSlug);
      }

      if (!admin) {
        query = query.eq("is_published", true);
      }

      const { data, error } = await query.single();
      if (!error && data) {
        return admin ? data : sanitizeForPublic(data);
      }
    } catch (sbErr) {
      console.warn("Supabase fetch single error:", sbErr);
    }
  }

  const items = readLocalStore();
  const match = items.find(
    (p) =>
      (!p.is_deleted) &&
      (p.id === idOrSlug || p.slug === idOrSlug || p.slug?.toLowerCase() === idOrSlug?.toLowerCase()) &&
      (admin || p.is_published)
  );

  if (!match) return null;
  return admin ? match : sanitizeForPublic(match);
}

// Helper: Ensure unique slug
function generateUniqueSlug(baseSlug: string, existingProducts: any[], excludeId?: string): string {
  let clean = baseSlug
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  if (!clean) clean = "product";

  let slug = clean;
  let counter = 1;
  while (
    existingProducts.some(
      (p) => p.slug === slug && p.id !== excludeId && !p.is_deleted
    )
  ) {
    counter++;
    slug = `${clean}-${counter}`;
  }
  return slug;
}

// 3. CREATE PRODUCT
export async function createProduct(payload: any): Promise<any> {
  await assertProductionDatabase("createProduct");
  const items = readLocalStore();

  const slug = generateUniqueSlug(payload.slug || payload.name, items);

  // Match category object if category_id provided
  let catObj = null;
  if (payload.category_id) {
    const defaultCat = DEFAULT_CATEGORIES.find(
      (c) => c.id === payload.category_id || c.title.toLowerCase() === payload.category_id.toLowerCase()
    );
    if (defaultCat) {
      catObj = { id: defaultCat.id, name: defaultCat.title, slug: defaultCat.id };
    } else {
      catObj = { id: payload.category_id, name: "Studio Collection", slug: payload.category_id };
    }
  }

  // Statutory 6-Point Checklist Enforcement upon Creation
  let isPublished = Boolean(payload.is_published);
  let approvalStatus = payload.approval_status || (isPublished ? "approved" : "draft_pending_review");
  const checklist = payload.approval_checklist || null;

  if (isPublished) {
    const isFullyApproved =
      checklist &&
      Boolean(checklist.details_confirmed) &&
      Boolean(checklist.real_photos_uploaded) &&
      Boolean(checklist.material_available) &&
      Boolean(checklist.cost_calculation_valid) &&
      Boolean(checklist.selling_price_approved) &&
      Boolean(checklist.delivery_production_correct);

    if (!isFullyApproved) {
      // Direct API requests cannot bypass approval rules: unapproved items are forced to draft status
      isPublished = false;
      approvalStatus = "draft_pending_review";
    }
  }

  const now = new Date().toISOString();
  const newProduct: any = {
    id: `prod-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    name: payload.name.trim(),
    slug,
    description: payload.description?.trim() || "",
    category_id: payload.category_id || null,
    category: catObj,
    price: Number(payload.price),
    discount_price: payload.discount_price ? Number(payload.discount_price) : null,
    material: payload.material?.trim() || "Eco PLA",
    colors: Array.isArray(payload.colors) ? payload.colors : ["Alabaster White"],
    dimensions: payload.dimensions?.trim() || null,
    length_mm: payload.length_mm ? Number(payload.length_mm) : null,
    width_mm: payload.width_mm ? Number(payload.width_mm) : null,
    height_mm: payload.height_mm ? Number(payload.height_mm) : null,
    weight_grams: payload.weight_grams ? Number(payload.weight_grams) : null,
    stock_quantity: Math.max(0, Number(payload.stock_quantity || 0)),
    is_made_to_order: Boolean(payload.is_made_to_order),
    estimated_print_time_hours: payload.estimated_print_time_hours
      ? Number(payload.estimated_print_time_hours)
      : 3.0,
    is_featured: Boolean(payload.is_featured),
    is_published: isPublished,
    approval_status: approvalStatus,
    approval_checklist: checklist,
    is_deleted: false,
    images: (payload.image_urls || [
      "/images/product-placeholder.svg",
    ]).map((url: string, idx: number) => ({
      id: `img-${Date.now()}-${idx}`,
      image_url: url,
      is_primary: idx === 0,
      display_order: idx,
    })),
    cost_profile: payload.cost_profile || null,
    created_at: now,
    updated_at: now,
  };

  // If Supabase live, attempt Supabase insert
  if (isSupabaseLive()) {
    try {
      const supabase = createAdminClient();
      const { data, error } = await supabase
        .from("products")
        .insert({
          name: newProduct.name,
          slug: newProduct.slug,
          description: newProduct.description,
          category_id: newProduct.category_id,
          price: newProduct.price,
          discount_price: newProduct.discount_price,
          material: newProduct.material,
          colors: newProduct.colors,
          dimensions: newProduct.dimensions,
          weight_grams: newProduct.weight_grams,
          stock_quantity: newProduct.stock_quantity,
          is_made_to_order: newProduct.is_made_to_order,
          is_featured: newProduct.is_featured,
          is_published: newProduct.is_published,
        })
        .select()
        .single();

      if (!error && data) {
        newProduct.id = data.id;

        // Insert images into product_images
        if (newProduct.images.length > 0) {
          const imgRecords = newProduct.images.map((img: any, i: number) => ({
            product_id: data.id,
            image_url: img.image_url,
            is_primary: i === 0,
            display_order: i,
          }));
          await supabase.from("product_images").insert(imgRecords);
        }
      }
    } catch (sbErr) {
      console.warn("Supabase create error:", sbErr);
    }
  }

  // Always sync to local store
  items.unshift(newProduct);
  writeLocalStore(items);

  return newProduct;
}

// 4. UPDATE PRODUCT
export async function updateProduct(id: string, updates: any): Promise<any | null> {
  await assertProductionDatabase("updateProduct");
  const items = readLocalStore();
  const index = items.findIndex((p) => p.id === id || p.slug === id);

  if (index === -1) {
    return null;
  }

  const existing = items[index];

  // If slug is changing, verify uniqueness
  let newSlug = existing.slug;
  if (updates.slug && updates.slug !== existing.slug) {
    newSlug = generateUniqueSlug(updates.slug, items, existing.id);
  }

  // Re-map images if provided
  let newImages = existing.images;
  if (updates.image_urls && Array.isArray(updates.image_urls)) {
    newImages = updates.image_urls.map((url: string, idx: number) => ({
      id: `img-${Date.now()}-${idx}`,
      image_url: url,
      is_primary: idx === 0,
      display_order: idx,
    }));
  }

  // Re-map category if updated
  let newCategory = existing.category;
  if (updates.category_id !== undefined && updates.category_id !== existing.category_id) {
    const defaultCat = DEFAULT_CATEGORIES.find(
      (c) => c.id === updates.category_id || c.title.toLowerCase() === String(updates.category_id).toLowerCase()
    );
    if (defaultCat) {
      newCategory = { id: defaultCat.id, name: defaultCat.title, slug: defaultCat.id };
    }
  }

  // 6-Point Approval Checklist Enforcement on Publication
  let updatedChecklist = updates.approval_checklist
    ? { ...(existing.approval_checklist || {}), ...updates.approval_checklist }
    : existing.approval_checklist;

  let newApprovalStatus = updates.approval_status || existing.approval_status || "draft_pending_review";

  // Re-evaluate approval status if checklist updated
  if (updatedChecklist) {
    const isFullyApproved =
      Boolean(updatedChecklist.details_confirmed) &&
      Boolean(updatedChecklist.real_photos_uploaded) &&
      Boolean(updatedChecklist.material_available) &&
      Boolean(updatedChecklist.cost_calculation_valid) &&
      Boolean(updatedChecklist.selling_price_approved) &&
      Boolean(updatedChecklist.delivery_production_correct);

    if (isFullyApproved) {
      newApprovalStatus = "approved";
      if (!updatedChecklist.approved_at) {
        updatedChecklist.approved_at = new Date().toISOString();
        updatedChecklist.approved_by = "Studio Owner (Admin)";
      }
    } else {
      const someChecked =
        Boolean(updatedChecklist.details_confirmed) ||
        Boolean(updatedChecklist.real_photos_uploaded) ||
        Boolean(updatedChecklist.material_available) ||
        Boolean(updatedChecklist.cost_calculation_valid) ||
        Boolean(updatedChecklist.selling_price_approved) ||
        Boolean(updatedChecklist.delivery_production_correct);
      newApprovalStatus = someChecked ? "ready_for_approval" : "draft_pending_review";
    }
  }

  // Publication gate: cannot set is_published to true unless all 6 checklist items are verified
  if (updates.is_published === true && !existing.is_published) {
    const isFullyApproved =
      updatedChecklist &&
      Boolean(updatedChecklist.details_confirmed) &&
      Boolean(updatedChecklist.real_photos_uploaded) &&
      Boolean(updatedChecklist.material_available) &&
      Boolean(updatedChecklist.cost_calculation_valid) &&
      Boolean(updatedChecklist.selling_price_approved) &&
      Boolean(updatedChecklist.delivery_production_correct);

    if (!isFullyApproved) {
      const missing = [];
      if (!updatedChecklist?.details_confirmed) missing.push("1. Product details confirmed");
      if (!updatedChecklist?.real_photos_uploaded) missing.push("2. Real product photographs uploaded");
      if (!updatedChecklist?.material_available) missing.push("3. Material availability confirmed");
      if (!updatedChecklist?.cost_calculation_valid) missing.push("4. Cost calculation validated");
      if (!updatedChecklist?.selling_price_approved) missing.push("5. Selling price approved by owner");
      if (!updatedChecklist?.delivery_production_correct) missing.push("6. Delivery & production details verified");

      throw new Error(
        `Cannot publish product until all 6 approval checklist items are confirmed by the administrator. Pending: ${missing.join(", ")}`
      );
    }
  }

  // Launch Cohort Validation: only approved, published products may join the launch cohort
  if (updates.launch_cohort === true) {
    const isTargetPublished = updates.is_published !== undefined ? updates.is_published : existing.is_published;
    if (!isTargetPublished) {
      throw new Error(`Cannot add draft product '${existing.name}' to the launch cohort. Product must be published and approved first.`);
    }
    if (newApprovalStatus !== "approved") {
      throw new Error(`Cannot add product '${existing.name}' to the launch cohort until all 6 statutory approval criteria are verified.`);
    }
    updates.launch_cohort_approved_at = new Date().toISOString();
    updates.launch_cohort_approved_by = "Studio Owner (Admin)";
  } else if (updates.launch_cohort === false) {
    updates.launch_cohort_approved_at = null;
    updates.launch_cohort_approved_by = null;
  }

  // Physical Printing Cost Calibration & Validation
  let calculatedActualCost = existing.actual_cost || null;
  let isPhysicallyCalibrated = existing.is_physically_calibrated || false;

  if (updates.actual_cost) {
    const sellingPrice = Number(updates.price !== undefined ? updates.price : existing.price);
    const estimatedTotalCost = Number(existing.cost_profile?.total_production_cost || 0);

    const actualGrams = Number(
      updates.actual_cost.actual_filament_grams !== undefined
        ? updates.actual_cost.actual_filament_grams
        : existing.weight_grams || 100
    );
    const actualHours = Number(
      updates.actual_cost.actual_print_time_hours !== undefined
        ? updates.actual_cost.actual_print_time_hours
        : existing.estimated_print_time_hours || 3.0
    );

    let matRate = 1.45;
    const matLower = (existing.material || "").toLowerCase();
    if (matLower.includes("petg")) matRate = 1.6;
    else if (matLower.includes("abs")) matRate = 1.5;
    else if (matLower.includes("tpu")) matRate = 2.2;
    else if (matLower.includes("resin")) matRate = 2.8;

    const actualMaterialCost = Number(
      updates.actual_cost.actual_material_cost !== undefined
        ? updates.actual_cost.actual_material_cost
        : Math.round(actualGrams * 1.08 * matRate * 100) / 100
    );

    const actualElectricityCost = Number(
      updates.actual_cost.actual_electricity_cost !== undefined
        ? updates.actual_cost.actual_electricity_cost
        : Math.round(actualHours * 0.15 * 9.0 * 100) / 100
    );

    const actualMachineCost = Number(
      updates.actual_cost.actual_machine_cost !== undefined
        ? updates.actual_cost.actual_machine_cost
        : Math.round(actualHours * 15.0 * 100) / 100
    );

    const actualMaintenanceCost = Number(
      updates.actual_cost.actual_maintenance_cost !== undefined
        ? updates.actual_cost.actual_maintenance_cost
        : Math.round(actualHours * 2.25 * 100) / 100
    );

    const actualLabourCost = Number(
      updates.actual_cost.actual_labour_cost !== undefined
        ? updates.actual_cost.actual_labour_cost
        : 60
    );

    const actualFinishingCost = Number(
      updates.actual_cost.actual_finishing_cost !== undefined
        ? updates.actual_cost.actual_finishing_cost
        : 25
    );

    const actualPackagingCost = Number(
      updates.actual_cost.actual_packaging_cost !== undefined
        ? updates.actual_cost.actual_packaging_cost
        : 45
    );

    const actualFailedPrintAllowance = Number(
      updates.actual_cost.actual_failed_print_allowance !== undefined
        ? updates.actual_cost.actual_failed_print_allowance
        : Math.round((actualMaterialCost + actualElectricityCost + actualMachineCost) * 0.05 * 100) / 100
    );

    const actualTotalCost =
      Math.round(
        (actualMaterialCost +
          actualElectricityCost +
          actualMachineCost +
          actualMaintenanceCost +
          actualLabourCost +
          actualFinishingCost +
          actualPackagingCost +
          actualFailedPrintAllowance) *
          100
      ) / 100;

    const actualGrossProfit = Math.round((sellingPrice - actualTotalCost) * 100) / 100;
    const actualMarginPercent =
      sellingPrice > 0 ? Math.round((actualGrossProfit / sellingPrice) * 1000) / 10 : 0;
    const varianceAmount = Math.round((actualTotalCost - estimatedTotalCost) * 100) / 100;
    const variancePercent =
      estimatedTotalCost > 0 ? Math.round((varianceAmount / estimatedTotalCost) * 1000) / 10 : 0;

    calculatedActualCost = {
      actual_filament_grams: actualGrams,
      actual_print_time_hours: actualHours,
      actual_material_cost: actualMaterialCost,
      actual_electricity_cost: actualElectricityCost,
      actual_labour_cost: actualLabourCost,
      actual_finishing_cost: actualFinishingCost,
      actual_packaging_cost: actualPackagingCost,
      actual_failed_print_allowance: actualFailedPrintAllowance,
      actual_machine_cost: actualMachineCost,
      actual_maintenance_cost: actualMaintenanceCost,
      actual_total_cost: actualTotalCost,
      actual_gross_profit: actualGrossProfit,
      actual_margin_percent: actualMarginPercent,
      variance_amount: varianceAmount,
      variance_percent: variancePercent,
      is_physically_calibrated: true,
      calibrated_at: new Date().toISOString(),
      calibrated_by: updates.actual_cost.calibrated_by || "Studio Owner (Admin)",
      notes: updates.actual_cost.notes || "Workshop test print physical verification",
    };
    isPhysicallyCalibrated = true;
  }

  const updatedProduct = {
    ...existing,
    ...updates,
    actual_cost: calculatedActualCost,
    is_physically_calibrated: isPhysicallyCalibrated,
    slug: newSlug,
    category: newCategory,
    images: newImages,
    approval_checklist: updatedChecklist,
    approval_status: newApprovalStatus,
    stock_quantity:
      updates.stock_quantity !== undefined
        ? Math.max(0, Number(updates.stock_quantity))
        : existing.stock_quantity,
    updated_at: new Date().toISOString(),
  };

  // Supabase update if live
  if (isSupabaseLive()) {
    try {
      const supabase = createAdminClient();
      await supabase
        .from("products")
        .update({
          name: updatedProduct.name,
          slug: updatedProduct.slug,
          description: updatedProduct.description,
          category_id: updatedProduct.category_id,
          price: updatedProduct.price,
          discount_price: updatedProduct.discount_price,
          material: updatedProduct.material,
          colors: updatedProduct.colors,
          dimensions: updatedProduct.dimensions,
          weight_grams: updatedProduct.weight_grams,
          stock_quantity: updatedProduct.stock_quantity,
          is_made_to_order: updatedProduct.is_made_to_order,
          is_featured: updatedProduct.is_featured,
          is_published: updatedProduct.is_published,
          is_deleted: updatedProduct.is_deleted,
          updated_at: updatedProduct.updated_at,
        })
        .eq("id", existing.id);

      if (updates.image_urls && Array.isArray(updates.image_urls)) {
        await supabase.from("product_images").delete().eq("product_id", existing.id);
        const imgRecords = newImages.map((img: any, i: number) => ({
          product_id: existing.id,
          image_url: img.image_url,
          is_primary: i === 0,
          display_order: i,
        }));
        await supabase.from("product_images").insert(imgRecords);
      }
    } catch (sbErr) {
      console.warn("Supabase update error:", sbErr);
    }
  }

  items[index] = updatedProduct;
  writeLocalStore(items);

  return updatedProduct;
}

// 5. DELETE PRODUCT (Soft delete to preserve order history)
export async function deleteProduct(id: string): Promise<boolean> {
  await assertProductionDatabase("deleteProduct");
  const items = readLocalStore();
  const index = items.findIndex((p) => p.id === id || p.slug === id);

  if (index === -1) return false;

  // Soft delete: keep historical order reference, hide from catalog
  items[index].is_deleted = true;
  items[index].is_published = false;
  items[index].updated_at = new Date().toISOString();

  if (isSupabaseLive()) {
    try {
      const supabase = createAdminClient();
      await supabase
        .from("products")
        .update({ is_deleted: true, is_published: false })
        .eq("id", items[index].id);
    } catch (sbErr) {
      console.warn("Supabase delete error:", sbErr);
    }
  }

  writeLocalStore(items);
  return true;
}

// 6. DUPLICATE PRODUCT
export async function duplicateProduct(id: string): Promise<any | null> {
  const original = await getProductByIdOrSlug(id, true);
  if (!original) return null;

  const duplicatedPayload = {
    name: `${original.name} (Copy)`,
    slug: `${original.slug}-copy`,
    description: original.description,
    category_id: original.category_id,
    price: original.price,
    discount_price: original.discount_price,
    material: original.material,
    colors: original.colors,
    dimensions: original.dimensions,
    length_mm: original.length_mm,
    width_mm: original.width_mm,
    height_mm: original.height_mm,
    weight_grams: original.weight_grams,
    stock_quantity: original.stock_quantity,
    is_made_to_order: original.is_made_to_order,
    estimated_print_time_hours: original.estimated_print_time_hours,
    is_featured: false,
    is_published: false, // Start duplicates as Drafts
    image_urls: original.images?.map((i: any) => i.image_url) || [],
  };

  return createProduct(duplicatedPayload);
}

// Sorting utility
function sortProducts(products: any[], sort?: string): any[] {
  const list = [...products];
  switch (sort) {
    case "price-asc":
      return list.sort((a, b) => Number(a.price) - Number(b.price));
    case "price-desc":
      return list.sort((a, b) => Number(b.price) - Number(a.price));
    case "name":
    case "name-asc":
      return list.sort((a, b) => a.name.localeCompare(b.name));
    case "name-desc":
      return list.sort((a, b) => b.name.localeCompare(a.name));
    case "date-asc":
      return list.sort(
        (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
      );
    case "date-desc":
    default:
      return list.sort(
        (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
  }
}

// 8. ATOMIC STOCK RESERVATION (Prevents overselling)
export async function reserveProductStock(
  productId: string,
  quantity: number
): Promise<{ success: boolean; error?: string; remainingStock?: number }> {
  if (isSupabaseLive()) {
    const supabase = createAdminClient();
    const { data, error } = await supabase.rpc("reserve_product_stock", {
      p_product_id: productId,
      p_qty: quantity,
    });
    if (error) {
      return { success: false, error: "INSUFFICIENT_STOCK" };
    }
    return {
      success: true,
      remainingStock: data !== null && data !== undefined ? Number(data) : undefined,
    };
  }

  // Local fallback ONLY for offline/dev — clearly gated
  if (process.env.ALLOW_LOCAL_STOCK_FALLBACK === "true") {
    // TODO(security): Local JSON stock decrement is non-atomic; only use in single-process offline dev
    const list = readLocalStore();
    const product = list.find((p: any) => p.id === productId && !p.is_deleted);

    if (!product) {
      return { success: false, error: "Product not found" };
    }

    if (!product.is_published) {
      return {
        success: false,
        error: `Product '${product.name}' is currently in draft/review status and cannot be ordered.`,
      };
    }

    if (product.is_made_to_order) {
      return { success: true, remainingStock: product.stock_quantity };
    }

    const currentStock = Number(product.stock_quantity || 0);
    if (currentStock < quantity) {
      return {
        success: false,
        error: `Insufficient inventory for '${product.name}'. Available: ${currentStock}, Requested: ${quantity}`,
      };
    }

    const updatedStock = currentStock - quantity;
    product.stock_quantity = updatedStock;
    product.updated_at = new Date().toISOString();
    writeLocalStore(list);

    return { success: true, remainingStock: updatedStock };
  }

  throw new Error("Supabase not configured; refusing non-atomic stock decrement");
}

// 9. ATOMIC STOCK RESTORATION (On order cancellation or refund)
// TODO(security): create atomic restore_product_stock RPC matching reserve_product_stock
export async function restoreProductStock(
  productId: string,
  quantity: number
): Promise<boolean> {
  const list = readLocalStore();
  const product = list.find((p: any) => p.id === productId);

  if (!product || product.is_made_to_order) {
    return false;
  }

  const currentStock = Number(product.stock_quantity || 0);
  const updatedStock = currentStock + quantity;
  product.stock_quantity = updatedStock;
  product.updated_at = new Date().toISOString();
  writeLocalStore(list);

  if (isSupabaseLive()) {
    try {
      const supabase = createAdminClient();
      await supabase.from("products").update({ stock_quantity: updatedStock }).eq("id", productId);
    } catch (e) {
      console.warn("Supabase stock restore error:", e);
    }
  }

  return true;
}

