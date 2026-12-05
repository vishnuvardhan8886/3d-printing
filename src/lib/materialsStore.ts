import fs from "fs";
import path from "path";
import { Material, MaterialPurchase } from "@/types/database";
import { createAdminClient } from "@/lib/supabase/admin";

const DATA_DIR = path.join(process.cwd(), "src", "data");
const MATERIALS_FILE = path.join(DATA_DIR, "custom_materials.json");
const PURCHASES_FILE = path.join(DATA_DIR, "material_purchases.json");

function isSupabaseLive(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      !process.env.NEXT_PUBLIC_SUPABASE_URL.includes("placeholder") &&
      process.env.SUPABASE_SERVICE_ROLE_KEY &&
      !process.env.SUPABASE_SERVICE_ROLE_KEY.includes("placeholder")
  );
}

const SEED_MATERIALS: Material[] = [
  {
    id: "m1",
    name: "VIFORGE Standard PLA",
    type: "PLA",
    brand: "Numakers",
    color: "Polar White",
    density_g_cm3: 1.24,
    purchase_price: 799,
    spool_weight_grams: 1000,
    cost_per_gram: 0.799,
    current_stock_grams: 4500,
    min_stock_threshold_grams: 500,
    supplier_name: "Numakers Polymers India",
    notes: "Everyday matte finish biopolymer for prototyping and home decor.",
    is_active: true,
    created_at: new Date(Date.now() - 30 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: "m2",
    name: "VIFORGE Tough PLA+",
    type: "PLA+",
    brand: "Numakers",
    color: "Matte Slate Grey",
    density_g_cm3: 1.25,
    purchase_price: 949,
    spool_weight_grams: 1000,
    cost_per_gram: 0.949,
    current_stock_grams: 3200,
    min_stock_threshold_grams: 500,
    supplier_name: "Numakers Polymers India",
    notes: "High impact resistance and high layer bonding for functional desk tools.",
    is_active: true,
    created_at: new Date(Date.now() - 25 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: "m3",
    name: "VIFORGE High-Impact PETG",
    type: "PETG",
    brand: "WOL3D",
    color: "Translucent Natural",
    density_g_cm3: 1.27,
    purchase_price: 899,
    spool_weight_grams: 1000,
    cost_per_gram: 0.899,
    current_stock_grams: 2800,
    min_stock_threshold_grams: 500,
    supplier_name: "WOL3D India",
    notes: "Weather-resistant, UV-stable polymer for phone docks and organizers.",
    is_active: true,
    created_at: new Date(Date.now() - 20 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: "m4",
    name: "VIFORGE Engineering ABS",
    type: "ABS",
    brand: "eSUN",
    color: "Obsidian Black",
    density_g_cm3: 1.04,
    purchase_price: 999,
    spool_weight_grams: 1000,
    cost_per_gram: 0.999,
    current_stock_grams: 2000,
    min_stock_threshold_grams: 400,
    supplier_name: "eSUN India",
    notes: "High temperature resistance, acetone vapor smoothable.",
    is_active: true,
    created_at: new Date(Date.now() - 15 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: "m5",
    name: "VIFORGE Flex TPU 95A",
    type: "TPU",
    brand: "eSUN",
    color: "Jet Black",
    density_g_cm3: 1.21,
    purchase_price: 1499,
    spool_weight_grams: 1000,
    cost_per_gram: 1.499,
    current_stock_grams: 1500,
    min_stock_threshold_grams: 300,
    supplier_name: "eSUN India",
    notes: "Flexible rubber-like filament for bumpers, gaskets, and shock absorbers.",
    is_active: true,
    created_at: new Date(Date.now() - 10 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: "m6",
    name: "VIFORGE 8K Precision UV Resin",
    type: "Resin",
    brand: "Anycubic",
    color: "Standard Grey",
    density_g_cm3: 1.15,
    purchase_price: 1899,
    spool_weight_grams: 1000,
    cost_per_gram: 1.899,
    current_stock_grams: 2000,
    min_stock_threshold_grams: 500,
    supplier_name: "Anycubic India",
    notes: "High detail miniature resin with microscopic layer lines (0.02mm).",
    is_active: true,
    created_at: new Date(Date.now() - 5 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
  },
];

function readLocalMaterials(): Material[] {
  try {
    if (!fs.existsSync(MATERIALS_FILE)) {
      if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
      fs.writeFileSync(MATERIALS_FILE, JSON.stringify(SEED_MATERIALS, null, 2), "utf-8");
      return SEED_MATERIALS;
    }
    const raw = fs.readFileSync(MATERIALS_FILE, "utf-8");
    return JSON.parse(raw);
  } catch (err) {
    console.error("Error reading materials file:", err);
    return SEED_MATERIALS;
  }
}

function writeLocalMaterials(items: Material[]) {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(MATERIALS_FILE, JSON.stringify(items, null, 2), "utf-8");
  } catch (err) {
    console.error("Error writing materials file:", err);
  }
}

function readLocalPurchases(): MaterialPurchase[] {
  try {
    if (!fs.existsSync(PURCHASES_FILE)) {
      const initialPurchases: MaterialPurchase[] = [
        {
          id: "pur-seed-1",
          material_id: "m1",
          purchase_date: new Date(Date.now() - 28 * 86400000).toISOString().slice(0, 10),
          supplier_name: "Numakers Polymers India",
          brand: "Numakers",
          purchase_price: 3995,
          weight_grams: 5000,
          cost_per_gram: 0.799,
          invoice_number: "INV-NUM-8921",
          notes: "5kg batch order of Polar White PLA",
          created_at: new Date(Date.now() - 28 * 86400000).toISOString(),
          material: SEED_MATERIALS[0],
        },
        {
          id: "pur-seed-2",
          material_id: "m2",
          purchase_date: new Date(Date.now() - 22 * 86400000).toISOString().slice(0, 10),
          supplier_name: "Numakers Polymers India",
          brand: "Numakers",
          purchase_price: 3796,
          weight_grams: 4000,
          cost_per_gram: 0.949,
          invoice_number: "INV-NUM-9104",
          notes: "4kg batch order of Slate Grey Tough PLA+",
          created_at: new Date(Date.now() - 22 * 86400000).toISOString(),
          material: SEED_MATERIALS[1],
        },
      ];
      if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
      fs.writeFileSync(PURCHASES_FILE, JSON.stringify(initialPurchases, null, 2), "utf-8");
      return initialPurchases;
    }
    const raw = fs.readFileSync(PURCHASES_FILE, "utf-8");
    return JSON.parse(raw);
  } catch (err) {
    console.error("Error reading purchases file:", err);
    return [];
  }
}

function writeLocalPurchases(items: MaterialPurchase[]) {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(PURCHASES_FILE, JSON.stringify(items, null, 2), "utf-8");
  } catch (err) {
    console.error("Error writing purchases file:", err);
  }
}

// 1. GET ALL MATERIALS
export async function getMaterials(includeInactive = false): Promise<Material[]> {
  if (isSupabaseLive()) {
    try {
      const supabase = createAdminClient();
      let query = supabase.from("materials").select("*").order("name", { ascending: true });
      if (!includeInactive) {
        query = query.eq("is_active", true);
      }
      const { data, error } = await query;
      if (!error && data && data.length > 0) {
        return data;
      }
    } catch (e) {
      console.warn("Supabase materials query error, using local fallback:", e);
    }
  }

  const items = readLocalMaterials();
  if (includeInactive) return items;
  return items.filter((m) => m.is_active);
}

// 2. GET MATERIAL BY ID
export async function getMaterialById(id: string): Promise<Material | null> {
  if (isSupabaseLive()) {
    try {
      const supabase = createAdminClient();
      const { data, error } = await supabase.from("materials").select("*").eq("id", id).single();
      if (!error && data) return data;
    } catch (e) {
      console.warn("Supabase material by ID error:", e);
    }
  }

  const items = readLocalMaterials();
  return items.find((m) => m.id === id) || null;
}

// 3. CREATE MATERIAL
export async function createMaterial(data: {
  name: string;
  type: string;
  brand?: string;
  color?: string;
  density_g_cm3?: number;
  purchase_price: number;
  spool_weight_grams: number;
  current_stock_grams?: number;
  min_stock_threshold_grams?: number;
  supplier_name?: string;
  notes?: string;
}): Promise<Material> {
  const price = Number(data.purchase_price);
  const weight = Number(data.spool_weight_grams);
  if (price <= 0 || weight <= 0) {
    throw new Error("Purchase price and spool weight must be greater than zero.");
  }

  // Cost per gram = Purchase price / Spool weight in grams
  const costPerGram = Math.round((price / weight) * 10000) / 10000;
  const initialStock = data.current_stock_grams !== undefined ? Number(data.current_stock_grams) : weight;

  const now = new Date().toISOString();
  const newMat: Material = {
    id: `mat-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    name: data.name.trim(),
    type: data.type.trim(),
    brand: data.brand?.trim() || "VIFORGE",
    color: data.color?.trim() || "Natural",
    density_g_cm3: data.density_g_cm3 || 1.24,
    purchase_price: price,
    spool_weight_grams: weight,
    cost_per_gram: costPerGram,
    current_stock_grams: initialStock,
    min_stock_threshold_grams: Number(data.min_stock_threshold_grams || 200),
    supplier_name: data.supplier_name?.trim() || null,
    notes: data.notes?.trim() || null,
    is_active: true,
    created_at: now,
    updated_at: now,
  };

  if (isSupabaseLive()) {
    try {
      const supabase = createAdminClient();
      const { data: sbData, error } = await supabase
        .from("materials")
        .insert({
          name: newMat.name,
          type: newMat.type,
          brand: newMat.brand,
          color: newMat.color,
          density_g_cm3: newMat.density_g_cm3,
          purchase_price: newMat.purchase_price,
          spool_weight_grams: newMat.spool_weight_grams,
          current_stock_grams: newMat.current_stock_grams,
          min_stock_threshold_grams: newMat.min_stock_threshold_grams,
          supplier_name: newMat.supplier_name,
          notes: newMat.notes,
          is_active: true,
        })
        .select()
        .single();

      if (!error && sbData) {
        newMat.id = sbData.id;
        newMat.cost_per_gram = Number(sbData.cost_per_gram) || costPerGram;
      }
    } catch (e) {
      console.warn("Supabase create material error:", e);
    }
  }

  const items = readLocalMaterials();
  items.unshift(newMat);
  writeLocalMaterials(items);

  return newMat;
}

// 4. UPDATE MATERIAL
export async function updateMaterial(id: string, updates: Partial<Material>): Promise<Material | null> {
  const items = readLocalMaterials();
  const index = items.findIndex((m) => m.id === id);
  if (index === -1) return null;

  const current = items[index];
  const newPrice = updates.purchase_price !== undefined ? Number(updates.purchase_price) : current.purchase_price;
  const newWeight = updates.spool_weight_grams !== undefined ? Number(updates.spool_weight_grams) : current.spool_weight_grams;

  // Auto recompute cost_per_gram if price or spool weight changed
  const newCostPerGram =
    newPrice > 0 && newWeight > 0
      ? Math.round((newPrice / newWeight) * 10000) / 10000
      : current.cost_per_gram;

  const updated: Material = {
    ...current,
    ...updates,
    purchase_price: newPrice,
    spool_weight_grams: newWeight,
    cost_per_gram: newCostPerGram,
    current_stock_grams:
      updates.current_stock_grams !== undefined ? Number(updates.current_stock_grams) : current.current_stock_grams,
    updated_at: new Date().toISOString(),
  };

  if (isSupabaseLive()) {
    try {
      const supabase = createAdminClient();
      await supabase
        .from("materials")
        .update({
          name: updated.name,
          type: updated.type,
          brand: updated.brand,
          color: updated.color,
          purchase_price: updated.purchase_price,
          spool_weight_grams: updated.spool_weight_grams,
          current_stock_grams: updated.current_stock_grams,
          min_stock_threshold_grams: updated.min_stock_threshold_grams,
          supplier_name: updated.supplier_name,
          notes: updated.notes,
          is_active: updated.is_active,
          updated_at: updated.updated_at,
        })
        .eq("id", id);
    } catch (e) {
      console.warn("Supabase update material error:", e);
    }
  }

  items[index] = updated;
  writeLocalMaterials(items);
  return updated;
}

// 4b. DIRECT STOCK UPDATE (Inventory Ledger & Consumption Deduction)
export async function updateMaterialStock(
  materialId: string,
  newStockGrams: number,
  reason?: string
): Promise<Material | null> {
  const items = readLocalMaterials();
  const index = items.findIndex((m) => m.id === materialId);
  if (index === -1) return null;

  const current = items[index];
  const updatedStock = Math.max(0, Math.round(Number(newStockGrams) * 10) / 10);
  
  const updated: Material = {
    ...current,
    current_stock_grams: updatedStock,
    updated_at: new Date().toISOString(),
  };

  if (isSupabaseLive()) {
    try {
      const supabase = createAdminClient();
      await supabase
        .from("materials")
        .update({ current_stock_grams: updatedStock, updated_at: updated.updated_at })
        .eq("id", materialId);
    } catch (e) {
      console.warn("Supabase update material stock error:", e);
    }
  }

  items[index] = updated;
  writeLocalMaterials(items);
  return updated;
}

// 5. DELETE / DEACTIVATE MATERIAL (Soft-delete for referential integrity)
export async function deleteMaterial(id: string): Promise<boolean> {
  const items = readLocalMaterials();
  const index = items.findIndex((m) => m.id === id);
  if (index === -1) return false;

  // Soft delete: marks inactive so past orders and quotations preserve exact references
  items[index].is_active = false;
  items[index].updated_at = new Date().toISOString();

  if (isSupabaseLive()) {
    try {
      const supabase = createAdminClient();
      await supabase.from("materials").update({ is_active: false }).eq("id", id);
    } catch (e) {
      console.warn("Supabase delete material error:", e);
    }
  }

  writeLocalMaterials(items);
  return true;
}

// 6. RECORD NEW MATERIAL PURCHASE (Invoice / Spool Log)
export async function recordPurchase(data: {
  material_id: string;
  purchase_date?: string;
  supplier_name: string;
  brand?: string;
  purchase_price: number;
  weight_grams: number;
  invoice_number?: string;
  notes?: string;
}): Promise<MaterialPurchase> {
  const price = Number(data.purchase_price);
  const weight = Number(data.weight_grams);
  if (price <= 0 || weight <= 0) {
    throw new Error("Purchase price and weight in grams must be greater than zero.");
  }

  const costPerGram = Math.round((price / weight) * 10000) / 10000;
  const material = await getMaterialById(data.material_id);
  if (!material) {
    throw new Error("Specified material not found.");
  }

  const newStock = Number(material.current_stock_grams || 0) + weight;

  const now = new Date().toISOString();
  const purchaseRecord: MaterialPurchase = {
    id: `pur-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    material_id: data.material_id,
    purchase_date: data.purchase_date || now.slice(0, 10),
    supplier_name: data.supplier_name.trim(),
    brand: data.brand?.trim() || material.brand || "VIFORGE",
    purchase_price: price,
    weight_grams: weight,
    cost_per_gram: costPerGram,
    invoice_number: data.invoice_number?.trim() || null,
    notes: data.notes?.trim() || null,
    created_at: now,
    material: {
      ...material,
      current_stock_grams: newStock,
    },
  };

  // Update material inventory stock and latest spool cost per gram
  await updateMaterial(data.material_id, {
    current_stock_grams: newStock,
    purchase_price: price,
    spool_weight_grams: weight,
    cost_per_gram: costPerGram,
    supplier_name: data.supplier_name.trim(),
  });

  if (isSupabaseLive()) {
    try {
      const supabase = createAdminClient();
      const { data: sbPurchase, error } = await supabase
        .from("material_purchases")
        .insert({
          material_id: data.material_id,
          purchase_date: purchaseRecord.purchase_date,
          supplier_name: purchaseRecord.supplier_name,
          purchase_price: price,
          weight_grams: weight,
          cost_per_gram: costPerGram,
          invoice_number: purchaseRecord.invoice_number,
          notes: purchaseRecord.notes,
        })
        .select()
        .single();

      if (!error && sbPurchase) {
        purchaseRecord.id = sbPurchase.id;
      }
    } catch (e) {
      console.warn("Supabase record purchase error:", e);
    }
  }

  const purchases = readLocalPurchases();
  purchases.unshift(purchaseRecord);
  writeLocalPurchases(purchases);

  return purchaseRecord;
}

// 7. GET PURCHASES HISTORY
export async function getPurchases(materialId?: string): Promise<MaterialPurchase[]> {
  if (isSupabaseLive()) {
    try {
      const supabase = createAdminClient();
      let query = supabase
        .from("material_purchases")
        .select("*, material:materials(name, type, color, brand)")
        .order("purchase_date", { ascending: false });

      if (materialId) {
        query = query.eq("material_id", materialId);
      }

      const { data, error } = await query;
      if (!error && data) return data;
    } catch (e) {
      console.warn("Supabase get purchases error:", e);
    }
  }

  const purchases = readLocalPurchases();
  if (materialId) {
    return purchases.filter((p) => p.material_id === materialId);
  }
  return purchases;
}

export const getMaterialPurchases = getPurchases;

