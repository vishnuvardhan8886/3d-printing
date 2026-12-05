import fs from "fs";
import path from "path";
import {
  MarketMaterialPrice,
  MarketPriceHistoryEntry,
  MarketPriceStatus,
  MarketPriceChangeType,
} from "@/types/database";
import { createAdminClient } from "@/lib/supabase/admin";

const DATA_DIR = path.join(process.cwd(), "src", "data");
const MARKET_PRICES_FILE = path.join(DATA_DIR, "market_prices.json");
const MARKET_HISTORY_FILE = path.join(DATA_DIR, "market_price_history.json");

const STALE_THRESHOLD_DAYS = 7;
const STALE_THRESHOLD_MS = STALE_THRESHOLD_DAYS * 24 * 60 * 60 * 1000;

function isSupabaseLive(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      !process.env.NEXT_PUBLIC_SUPABASE_URL.includes("placeholder") &&
      process.env.SUPABASE_SERVICE_ROLE_KEY &&
      !process.env.SUPABASE_SERVICE_ROLE_KEY.includes("placeholder")
  );
}

// Comprehensive initial baseline seed for Indian 3D printing polymer suppliers
const SEED_MARKET_PRICES: MarketMaterialPrice[] = [
  // PLA
  {
    id: "mmp-pla-numakers",
    material_type: "PLA",
    material_name: "Numakers Standard PLA",
    material_brand: "Numakers",
    supplier_name: "Numakers Polymers India",
    product_url: "https://numakers.com/products/pla-filament-1-75mm-1kg",
    spool_weight_grams: 1000,
    listed_price_inr: 799,
    delivery_charge_inr: 0,
    cost_per_gram: 0.799,
    previous_price_inr: 799,
    price_change_percent: 0,
    is_approved: true,
    approved_cost_per_gram: 0.799,
    approved_at: new Date(Date.now() - 2 * 86400000).toISOString(),
    approved_by: "system_admin",
    is_preferred: true,
    status: "current",
    last_checked_at: new Date(Date.now() - 4 * 3600000).toISOString(),
    created_at: new Date(Date.now() - 30 * 86400000).toISOString(),
    updated_at: new Date(Date.now() - 4 * 3600000).toISOString(),
  },
  {
    id: "mmp-pla-wol3d",
    material_type: "PLA",
    material_name: "WOL3D Pro PLA+",
    material_brand: "WOL3D",
    supplier_name: "WOL3D India",
    product_url: "https://wol3d.com/product/wol3d-pla-plus-1-75mm-1kg",
    spool_weight_grams: 1000,
    listed_price_inr: 849,
    delivery_charge_inr: 50,
    cost_per_gram: 0.849,
    previous_price_inr: 849,
    price_change_percent: 0,
    is_approved: true,
    approved_cost_per_gram: 0.849,
    approved_at: new Date(Date.now() - 3 * 86400000).toISOString(),
    approved_by: "system_admin",
    is_preferred: false,
    status: "current",
    last_checked_at: new Date(Date.now() - 6 * 3600000).toISOString(),
    created_at: new Date(Date.now() - 30 * 86400000).toISOString(),
    updated_at: new Date(Date.now() - 6 * 3600000).toISOString(),
  },
  {
    id: "mmp-pla-robu",
    material_type: "PLA",
    material_name: "Sunlu High Quality PLA",
    material_brand: "Sunlu",
    supplier_name: "Robu.in",
    product_url: "https://robu.in/product/sunlu-1-75mm-pla-filament-1kg-black",
    spool_weight_grams: 1000,
    listed_price_inr: 899,
    delivery_charge_inr: 60,
    cost_per_gram: 0.899,
    previous_price_inr: 920,
    price_change_percent: -2.28,
    is_approved: true,
    approved_cost_per_gram: 0.899,
    approved_at: new Date(Date.now() - 1 * 86400000).toISOString(),
    approved_by: "system_admin",
    is_preferred: false,
    status: "current",
    last_checked_at: new Date(Date.now() - 5 * 3600000).toISOString(),
    created_at: new Date(Date.now() - 30 * 86400000).toISOString(),
    updated_at: new Date(Date.now() - 5 * 3600000).toISOString(),
  },

  // PETG
  {
    id: "mmp-petg-numakers",
    material_type: "PETG",
    material_name: "Numakers Tough PETG",
    material_brand: "Numakers",
    supplier_name: "Numakers Polymers India",
    product_url: "https://numakers.com/products/petg-filament-1-75mm-1kg",
    spool_weight_grams: 1000,
    listed_price_inr: 849,
    delivery_charge_inr: 0,
    cost_per_gram: 0.849,
    previous_price_inr: 849,
    price_change_percent: 0,
    is_approved: true,
    approved_cost_per_gram: 0.849,
    approved_at: new Date(Date.now() - 2 * 86400000).toISOString(),
    approved_by: "system_admin",
    is_preferred: true,
    status: "current",
    last_checked_at: new Date(Date.now() - 4 * 3600000).toISOString(),
    created_at: new Date(Date.now() - 30 * 86400000).toISOString(),
    updated_at: new Date(Date.now() - 4 * 3600000).toISOString(),
  },
  {
    id: "mmp-petg-wol3d",
    material_type: "PETG",
    material_name: "WOL3D High-Impact PETG",
    material_brand: "WOL3D",
    supplier_name: "WOL3D India",
    product_url: "https://wol3d.com/product/wol3d-petg-1-75mm-1kg",
    spool_weight_grams: 1000,
    listed_price_inr: 899,
    delivery_charge_inr: 50,
    cost_per_gram: 0.899,
    previous_price_inr: 899,
    price_change_percent: 0,
    is_approved: true,
    approved_cost_per_gram: 0.899,
    approved_at: new Date(Date.now() - 5 * 86400000).toISOString(),
    approved_by: "system_admin",
    is_preferred: false,
    status: "current",
    last_checked_at: new Date(Date.now() - 6 * 3600000).toISOString(),
    created_at: new Date(Date.now() - 30 * 86400000).toISOString(),
    updated_at: new Date(Date.now() - 6 * 3600000).toISOString(),
  },
  {
    id: "mmp-petg-esun",
    material_type: "PETG",
    material_name: "eSUN PETG Solid",
    material_brand: "eSUN",
    supplier_name: "eSUN India",
    product_url: "https://esun3dfilament.in/products/esun-petg-filament-1-75mm-1kg",
    spool_weight_grams: 1000,
    listed_price_inr: 1099,
    delivery_charge_inr: 0,
    cost_per_gram: 1.099,
    previous_price_inr: 1099,
    price_change_percent: 0,
    is_approved: true,
    approved_cost_per_gram: 1.099,
    approved_at: new Date(Date.now() - 4 * 86400000).toISOString(),
    approved_by: "system_admin",
    is_preferred: false,
    status: "current",
    last_checked_at: new Date(Date.now() - 3 * 3600000).toISOString(),
    created_at: new Date(Date.now() - 30 * 86400000).toISOString(),
    updated_at: new Date(Date.now() - 3 * 3600000).toISOString(),
  },

  // ABS
  {
    id: "mmp-abs-wol3d",
    material_type: "ABS",
    material_name: "WOL3D High-Strength ABS",
    material_brand: "WOL3D",
    supplier_name: "WOL3D India",
    product_url: "https://wol3d.com/product/wol3d-abs-1-75mm-1kg",
    spool_weight_grams: 1000,
    listed_price_inr: 899,
    delivery_charge_inr: 50,
    cost_per_gram: 0.899,
    previous_price_inr: 899,
    price_change_percent: 0,
    is_approved: true,
    approved_cost_per_gram: 0.899,
    approved_at: new Date(Date.now() - 3 * 86400000).toISOString(),
    approved_by: "system_admin",
    is_preferred: true,
    status: "current",
    last_checked_at: new Date(Date.now() - 5 * 3600000).toISOString(),
    created_at: new Date(Date.now() - 30 * 86400000).toISOString(),
    updated_at: new Date(Date.now() - 5 * 3600000).toISOString(),
  },
  {
    id: "mmp-abs-esun",
    material_type: "ABS",
    material_name: "eSUN ABS+ Engineering Grade",
    material_brand: "eSUN",
    supplier_name: "eSUN India",
    product_url: "https://esun3dfilament.in/products/esun-abs-plus-filament-1-75mm-1kg",
    spool_weight_grams: 1000,
    listed_price_inr: 999,
    delivery_charge_inr: 0,
    cost_per_gram: 0.999,
    previous_price_inr: 999,
    price_change_percent: 0,
    is_approved: true,
    approved_cost_per_gram: 0.999,
    approved_at: new Date(Date.now() - 2 * 86400000).toISOString(),
    approved_by: "system_admin",
    is_preferred: false,
    status: "current",
    last_checked_at: new Date(Date.now() - 2 * 3600000).toISOString(),
    created_at: new Date(Date.now() - 30 * 86400000).toISOString(),
    updated_at: new Date(Date.now() - 2 * 3600000).toISOString(),
  },

  // ASA
  {
    id: "mmp-asa-esun",
    material_type: "ASA",
    material_name: "eSUN ASA UV-Resistant Outdoor",
    material_brand: "eSUN",
    supplier_name: "eSUN India",
    product_url: "https://esun3dfilament.in/products/esun-asa-filament-1-75mm-1kg",
    spool_weight_grams: 1000,
    listed_price_inr: 1399,
    delivery_charge_inr: 0,
    cost_per_gram: 1.399,
    previous_price_inr: 1399,
    price_change_percent: 0,
    is_approved: true,
    approved_cost_per_gram: 1.399,
    approved_at: new Date(Date.now() - 1 * 86400000).toISOString(),
    approved_by: "system_admin",
    is_preferred: true,
    status: "current",
    last_checked_at: new Date(Date.now() - 6 * 3600000).toISOString(),
    created_at: new Date(Date.now() - 30 * 86400000).toISOString(),
    updated_at: new Date(Date.now() - 6 * 3600000).toISOString(),
  },
  {
    id: "mmp-asa-wol3d",
    material_type: "ASA",
    material_name: "WOL3D Outdoor Grade ASA",
    material_brand: "WOL3D",
    supplier_name: "WOL3D India",
    product_url: "https://wol3d.com/product/wol3d-asa-1-75mm-1kg",
    spool_weight_grams: 1000,
    listed_price_inr: 1449,
    delivery_charge_inr: 50,
    cost_per_gram: 1.449,
    previous_price_inr: 1449,
    price_change_percent: 0,
    is_approved: false,
    approved_cost_per_gram: null,
    is_preferred: false,
    status: "current",
    last_checked_at: new Date(Date.now() - 8 * 3600000).toISOString(),
    created_at: new Date(Date.now() - 30 * 86400000).toISOString(),
    updated_at: new Date(Date.now() - 8 * 3600000).toISOString(),
  },

  // TPU
  {
    id: "mmp-tpu-numakers",
    material_type: "TPU",
    material_name: "Numakers Flex TPU 95A",
    material_brand: "Numakers",
    supplier_name: "Numakers Polymers India",
    product_url: "https://numakers.com/products/tpu-filament-1-75mm-1kg",
    spool_weight_grams: 1000,
    listed_price_inr: 1399,
    delivery_charge_inr: 0,
    cost_per_gram: 1.399,
    previous_price_inr: 1399,
    price_change_percent: 0,
    is_approved: true,
    approved_cost_per_gram: 1.399,
    approved_at: new Date(Date.now() - 3 * 86400000).toISOString(),
    approved_by: "system_admin",
    is_preferred: true,
    status: "current",
    last_checked_at: new Date(Date.now() - 5 * 3600000).toISOString(),
    created_at: new Date(Date.now() - 30 * 86400000).toISOString(),
    updated_at: new Date(Date.now() - 5 * 3600000).toISOString(),
  },
  {
    id: "mmp-tpu-esun",
    material_type: "TPU",
    material_name: "eSUN eTPU-95A High Elasticity",
    material_brand: "eSUN",
    supplier_name: "eSUN India",
    product_url: "https://esun3dfilament.in/products/esun-tpu-95a-filament-1-75mm-1kg",
    spool_weight_grams: 1000,
    listed_price_inr: 1499,
    delivery_charge_inr: 0,
    cost_per_gram: 1.499,
    previous_price_inr: 1499,
    price_change_percent: 0,
    is_approved: true,
    approved_cost_per_gram: 1.499,
    approved_at: new Date(Date.now() - 2 * 86400000).toISOString(),
    approved_by: "system_admin",
    is_preferred: false,
    status: "current",
    last_checked_at: new Date(Date.now() - 3 * 3600000).toISOString(),
    created_at: new Date(Date.now() - 30 * 86400000).toISOString(),
    updated_at: new Date(Date.now() - 3 * 3600000).toISOString(),
  },

  // Nylon
  {
    id: "mmp-nylon-esun",
    material_type: "Nylon",
    material_name: "eSUN ePA Engineering Polyamide",
    material_brand: "eSUN",
    supplier_name: "eSUN India",
    product_url: "https://esun3dfilament.in/products/esun-epa-nylon-filament-1-75mm-1kg",
    spool_weight_grams: 1000,
    listed_price_inr: 2299,
    delivery_charge_inr: 0,
    cost_per_gram: 2.299,
    previous_price_inr: 2299,
    price_change_percent: 0,
    is_approved: true,
    approved_cost_per_gram: 2.299,
    approved_at: new Date(Date.now() - 2 * 86400000).toISOString(),
    approved_by: "system_admin",
    is_preferred: true,
    status: "current",
    last_checked_at: new Date(Date.now() - 4 * 3600000).toISOString(),
    created_at: new Date(Date.now() - 30 * 86400000).toISOString(),
    updated_at: new Date(Date.now() - 4 * 3600000).toISOString(),
  },
  {
    id: "mmp-nylon-wol3d",
    material_type: "Nylon",
    material_name: "WOL3D High-Performance PA Nylon",
    material_brand: "WOL3D",
    supplier_name: "WOL3D India",
    product_url: "https://wol3d.com/product/wol3d-nylon-pa-1-75mm-1kg",
    spool_weight_grams: 1000,
    listed_price_inr: 2499,
    delivery_charge_inr: 50,
    cost_per_gram: 2.499,
    previous_price_inr: 2499,
    price_change_percent: 0,
    is_approved: false,
    approved_cost_per_gram: null,
    is_preferred: false,
    status: "current",
    last_checked_at: new Date(Date.now() - 7 * 3600000).toISOString(),
    created_at: new Date(Date.now() - 30 * 86400000).toISOString(),
    updated_at: new Date(Date.now() - 7 * 3600000).toISOString(),
  },

  // Resin
  {
    id: "mmp-resin-anycubic",
    material_type: "Resin",
    material_name: "Anycubic Standard UV 405nm Resin",
    material_brand: "Anycubic",
    supplier_name: "3D Print World",
    product_url: "https://3dprintworld.co.in/product/anycubic-standard-uv-resin-1kg",
    spool_weight_grams: 1000,
    listed_price_inr: 1499,
    delivery_charge_inr: 75,
    cost_per_gram: 1.499,
    previous_price_inr: 1549,
    price_change_percent: -3.23,
    is_approved: true,
    approved_cost_per_gram: 1.499,
    approved_at: new Date(Date.now() - 1 * 86400000).toISOString(),
    approved_by: "system_admin",
    is_preferred: true,
    status: "current",
    last_checked_at: new Date(Date.now() - 2 * 3600000).toISOString(),
    created_at: new Date(Date.now() - 30 * 86400000).toISOString(),
    updated_at: new Date(Date.now() - 2 * 3600000).toISOString(),
  },
  {
    id: "mmp-resin-esun",
    material_type: "Resin",
    material_name: "eSUN Standard Photopolymer LCD Resin",
    material_brand: "eSUN",
    supplier_name: "eSUN India",
    product_url: "https://esun3dfilament.in/products/esun-standard-resin-1kg",
    spool_weight_grams: 1000,
    listed_price_inr: 1399,
    delivery_charge_inr: 0,
    cost_per_gram: 1.399,
    previous_price_inr: 1399,
    price_change_percent: 0,
    is_approved: true,
    approved_cost_per_gram: 1.399,
    approved_at: new Date(Date.now() - 2 * 86400000).toISOString(),
    approved_by: "system_admin",
    is_preferred: false,
    status: "current",
    last_checked_at: new Date(Date.now() - 5 * 3600000).toISOString(),
    created_at: new Date(Date.now() - 30 * 86400000).toISOString(),
    updated_at: new Date(Date.now() - 5 * 3600000).toISOString(),
  },
];

const SEED_HISTORY: MarketPriceHistoryEntry[] = [
  {
    id: "mph-1",
    market_price_id: "mmp-pla-numakers",
    supplier_name: "Numakers Polymers India",
    material_type: "PLA",
    material_brand: "Numakers",
    listed_price_inr: 799,
    spool_weight_grams: 1000,
    cost_per_gram: 0.799,
    previous_price_inr: null,
    price_change_percent: 0,
    status: "current",
    change_type: "approved",
    notes: "Verified baseline Indian retail price with free shipping.",
    recorded_by: "system_admin",
    created_at: new Date(Date.now() - 2 * 86400000).toISOString(),
  },
  {
    id: "mph-2",
    market_price_id: "mmp-pla-robu",
    supplier_name: "Robu.in",
    material_type: "PLA",
    material_brand: "Sunlu",
    listed_price_inr: 899,
    spool_weight_grams: 1000,
    cost_per_gram: 0.899,
    previous_price_inr: 920,
    price_change_percent: -2.28,
    status: "current",
    change_type: "scheduled_check",
    notes: "Daily price check detected promotional discount of ₹21.",
    recorded_by: "cron_scheduler",
    created_at: new Date(Date.now() - 1 * 86400000).toISOString(),
  },
  {
    id: "mph-3",
    market_price_id: "mmp-petg-numakers",
    supplier_name: "Numakers Polymers India",
    material_type: "PETG",
    material_brand: "Numakers",
    listed_price_inr: 849,
    spool_weight_grams: 1000,
    cost_per_gram: 0.849,
    previous_price_inr: null,
    price_change_percent: 0,
    status: "current",
    change_type: "approved",
    notes: "Approved as preferred reference rate for PETG quotations.",
    recorded_by: "system_admin",
    created_at: new Date(Date.now() - 2 * 86400000).toISOString(),
  },
];

// --- Local File Storage Helpers ---

function readLocalPrices(): MarketMaterialPrice[] {
  try {
    if (!fs.existsSync(MARKET_PRICES_FILE)) {
      if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
      fs.writeFileSync(MARKET_PRICES_FILE, JSON.stringify(SEED_MARKET_PRICES, null, 2), "utf-8");
      return [...SEED_MARKET_PRICES];
    }
    const raw = fs.readFileSync(MARKET_PRICES_FILE, "utf-8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : [...SEED_MARKET_PRICES];
  } catch (err) {
    console.error("Error reading market prices file:", err);
    return [...SEED_MARKET_PRICES];
  }
}

function writeLocalPrices(items: MarketMaterialPrice[]) {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(MARKET_PRICES_FILE, JSON.stringify(items, null, 2), "utf-8");
  } catch (err) {
    console.error("Error writing market prices file:", err);
  }
}

function readLocalHistory(): MarketPriceHistoryEntry[] {
  try {
    if (!fs.existsSync(MARKET_HISTORY_FILE)) {
      if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
      fs.writeFileSync(MARKET_HISTORY_FILE, JSON.stringify(SEED_HISTORY, null, 2), "utf-8");
      return [...SEED_HISTORY];
    }
    const raw = fs.readFileSync(MARKET_HISTORY_FILE, "utf-8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [...SEED_HISTORY];
  } catch (err) {
    console.error("Error reading market history file:", err);
    return [...SEED_HISTORY];
  }
}

function writeLocalHistory(items: MarketPriceHistoryEntry[]) {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(MARKET_HISTORY_FILE, JSON.stringify(items, null, 2), "utf-8");
  } catch (err) {
    console.error("Error writing market history file:", err);
  }
}

// Check and normalize staleness
export function computeEffectiveStatus(item: MarketMaterialPrice): MarketPriceStatus {
  if (item.status === "unavailable") return "unavailable";
  if (item.status === "needs_review") return "needs_review";

  const lastChecked = new Date(item.last_checked_at).getTime();
  if (isNaN(lastChecked) || Date.now() - lastChecked > STALE_THRESHOLD_MS) {
    return "stale";
  }
  return item.status || "current";
}

// --- Public Service APIs ---

export interface MarketPriceFilters {
  material_type?: string;
  status?: string;
  approved_only?: boolean;
  supplier?: string;
  search?: string;
}

export interface CreateMarketPriceInput {
  material_type: string;
  material_name: string;
  material_brand: string;
  supplier_name: string;
  product_url: string;
  spool_weight_grams?: number;
  listed_price_inr: number;
  delivery_charge_inr?: number;
  is_approved?: boolean;
  is_preferred?: boolean;
  notes?: string;
  created_by?: string;
}

export interface CorrectPriceInput {
  listed_price_inr: number;
  spool_weight_grams?: number;
  delivery_charge_inr?: number;
  notes?: string;
  corrected_by?: string;
}

// 1. GET ALL MARKET PRICES
export async function getAllMarketPrices(filters?: MarketPriceFilters): Promise<MarketMaterialPrice[]> {
  let list: MarketMaterialPrice[] = [];

  if (isSupabaseLive()) {
    try {
      const supabase = createAdminClient();
      let query = supabase.from("market_material_prices").select("*").order("material_type", { ascending: true });
      if (filters?.material_type && filters.material_type !== "all") {
        query = query.eq("material_type", filters.material_type);
      }
      if (filters?.approved_only) {
        query = query.eq("is_approved", true);
      }
      const { data, error } = await query;
      if (!error && data && data.length > 0) {
        list = data;
      } else {
        list = readLocalPrices();
      }
    } catch {
      list = readLocalPrices();
    }
  } else {
    list = readLocalPrices();
  }

  // Calculate dynamic staleness
  list = list.map((item) => ({
    ...item,
    status: computeEffectiveStatus(item),
  }));

  // Apply filters
  if (filters?.material_type && filters.material_type !== "all") {
    const targetType = filters.material_type.trim().toUpperCase();
    list = list.filter((m) => m.material_type.toUpperCase() === targetType);
  }

  if (filters?.status && filters.status !== "all") {
    list = list.filter((m) => m.status === filters.status);
  }

  if (filters?.approved_only) {
    list = list.filter((m) => m.is_approved);
  }

  if (filters?.supplier && filters.supplier !== "all") {
    const s = filters.supplier.toLowerCase();
    list = list.filter((m) => m.supplier_name.toLowerCase().includes(s));
  }

  if (filters?.search) {
    const q = filters.search.toLowerCase().trim();
    list = list.filter(
      (m) =>
        m.material_name.toLowerCase().includes(q) ||
        m.material_brand.toLowerCase().includes(q) ||
        m.supplier_name.toLowerCase().includes(q) ||
        m.material_type.toLowerCase().includes(q)
    );
  }

  return list;
}

export const getMarketMaterialPrices = getAllMarketPrices;

// 2. GET SINGLE MARKET PRICE BY ID
export async function getMarketPriceById(id: string): Promise<MarketMaterialPrice | null> {
  const all = await getAllMarketPrices();
  return all.find((m) => m.id === id) || null;
}

// 3. CREATE TRACKED MARKET ITEM
export async function createMarketPrice(input: CreateMarketPriceInput): Promise<MarketMaterialPrice> {
  const now = new Date().toISOString();
  const spoolWeight = Math.max(1, Number(input.spool_weight_grams) || 1000);
  const listedPrice = Math.max(0, Number(input.listed_price_inr) || 0);
  const deliveryCharge = Math.max(0, Number(input.delivery_charge_inr) || 0);
  const costPerGram = Math.round((listedPrice / spoolWeight) * 1000) / 1000;
  const isApproved = Boolean(input.is_approved);

  const id = `mmp-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;

  const newItem: MarketMaterialPrice = {
    id,
    material_type: input.material_type.trim().toUpperCase(),
    material_name: input.material_name.trim(),
    material_brand: input.material_brand.trim(),
    supplier_name: input.supplier_name.trim(),
    product_url: input.product_url.trim(),
    spool_weight_grams: spoolWeight,
    listed_price_inr: listedPrice,
    delivery_charge_inr: deliveryCharge,
    cost_per_gram: costPerGram,
    previous_price_inr: null,
    price_change_percent: 0,
    is_approved: isApproved,
    approved_cost_per_gram: isApproved ? costPerGram : null,
    approved_at: isApproved ? now : null,
    approved_by: isApproved ? input.created_by || "system_admin" : null,
    is_preferred: Boolean(input.is_preferred),
    status: "current",
    last_checked_at: now,
    created_at: now,
    updated_at: now,
  };

  const list = readLocalPrices();
  if (newItem.is_preferred) {
    // Demote any other preferred for this material type
    list.forEach((m) => {
      if (m.material_type === newItem.material_type) m.is_preferred = false;
    });
  }
  list.unshift(newItem);
  writeLocalPrices(list);

  // Record history
  await recordPriceHistory({
    id: `mph-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    market_price_id: newItem.id,
    supplier_name: newItem.supplier_name,
    material_type: newItem.material_type,
    material_brand: newItem.material_brand,
    listed_price_inr: newItem.listed_price_inr,
    spool_weight_grams: newItem.spool_weight_grams,
    cost_per_gram: newItem.cost_per_gram,
    previous_price_inr: null,
    price_change_percent: 0,
    status: newItem.status,
    change_type: "supplier_added",
    notes: input.notes || "New supplier price tracked",
    recorded_by: input.created_by || "system_admin",
    created_at: now,
  });

  return newItem;
}

// 4. MANUAL PRICE CORRECTION
export async function correctMarketPrice(
  id: string,
  input: CorrectPriceInput
): Promise<MarketMaterialPrice | null> {
  const list = readLocalPrices();
  const index = list.findIndex((m) => m.id === id);
  if (index === -1) return null;

  const current = list[index];
  const oldPrice = current.listed_price_inr;
  const newPrice = Math.max(0, Number(input.listed_price_inr));
  const spoolWeight = input.spool_weight_grams ? Math.max(1, Number(input.spool_weight_grams)) : current.spool_weight_grams;
  const deliveryCharge = input.delivery_charge_inr !== undefined ? Math.max(0, Number(input.delivery_charge_inr)) : current.delivery_charge_inr;

  const newCostPerGram = Math.round((newPrice / spoolWeight) * 1000) / 1000;
  const changePercent = oldPrice > 0 ? Math.round(((newPrice - oldPrice) / oldPrice) * 10000) / 100 : 0;
  const now = new Date().toISOString();

  const updated: MarketMaterialPrice = {
    ...current,
    listed_price_inr: newPrice,
    spool_weight_grams: spoolWeight,
    delivery_charge_inr: deliveryCharge,
    cost_per_gram: newCostPerGram,
    approved_cost_per_gram: current.is_approved ? newCostPerGram : current.approved_cost_per_gram,
    previous_price_inr: oldPrice,
    price_change_percent: changePercent,
    status: "current",
    last_checked_at: now,
    updated_at: now,
    last_error: null,
  };

  list[index] = updated;
  writeLocalPrices(list);

  // Record history
  await recordPriceHistory({
    id: `mph-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    market_price_id: updated.id,
    supplier_name: updated.supplier_name,
    material_type: updated.material_type,
    material_brand: updated.material_brand,
    listed_price_inr: newPrice,
    spool_weight_grams: spoolWeight,
    cost_per_gram: newCostPerGram,
    previous_price_inr: oldPrice,
    price_change_percent: changePercent,
    status: updated.status,
    change_type: "admin_correction",
    notes: input.notes || `Price corrected by admin from ₹${oldPrice} to ₹${newPrice}`,
    recorded_by: input.corrected_by || "system_admin",
    created_at: now,
  });

  return updated;
}

// 5. APPROVE PRICE
export async function approveMarketPrice(id: string, approved_by?: string): Promise<MarketMaterialPrice | null> {
  const list = readLocalPrices();
  const index = list.findIndex((m) => m.id === id);
  if (index === -1) return null;

  const current = list[index];
  const now = new Date().toISOString();

  current.is_approved = true;
  current.approved_cost_per_gram = current.cost_per_gram;
  current.approved_at = now;
  current.approved_by = approved_by || "system_admin";
  current.updated_at = now;

  list[index] = current;
  writeLocalPrices(list);

  await recordPriceHistory({
    id: `mph-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    market_price_id: current.id,
    supplier_name: current.supplier_name,
    material_type: current.material_type,
    material_brand: current.material_brand,
    listed_price_inr: current.listed_price_inr,
    spool_weight_grams: current.spool_weight_grams,
    cost_per_gram: current.cost_per_gram,
    previous_price_inr: current.previous_price_inr,
    price_change_percent: current.price_change_percent,
    status: current.status,
    change_type: "approved",
    notes: `Price approved for quotation at ₹${current.cost_per_gram}/g`,
    recorded_by: approved_by || "system_admin",
    created_at: now,
  });

  return current;
}

// 6. REJECT PRICE
export async function rejectMarketPrice(
  id: string,
  reason?: string,
  rejected_by?: string
): Promise<MarketMaterialPrice | null> {
  const list = readLocalPrices();
  const index = list.findIndex((m) => m.id === id);
  if (index === -1) return null;

  const current = list[index];
  const now = new Date().toISOString();

  current.is_approved = false;
  current.status = "needs_review";
  current.updated_at = now;

  list[index] = current;
  writeLocalPrices(list);

  await recordPriceHistory({
    id: `mph-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    market_price_id: current.id,
    supplier_name: current.supplier_name,
    material_type: current.material_type,
    material_brand: current.material_brand,
    listed_price_inr: current.listed_price_inr,
    spool_weight_grams: current.spool_weight_grams,
    cost_per_gram: current.cost_per_gram,
    previous_price_inr: current.previous_price_inr,
    price_change_percent: current.price_change_percent,
    status: "needs_review",
    change_type: "rejected",
    notes: reason || "Price rejected by admin, marked for review",
    recorded_by: rejected_by || "system_admin",
    created_at: now,
  });

  return current;
}

// 7. SET PREFERRED SUPPLIER FOR MATERIAL
export async function setPreferredSupplier(id: string): Promise<MarketMaterialPrice | null> {
  const list = readLocalPrices();
  const target = list.find((m) => m.id === id);
  if (!target) return null;

  // Unset preferred for other items with the same material_type
  list.forEach((m) => {
    if (m.material_type === target.material_type) {
      m.is_preferred = m.id === id;
    }
  });

  target.is_preferred = true;
  target.updated_at = new Date().toISOString();
  writeLocalPrices(list);
  return target;
}

// 8. DELETE TRACKED ITEM
export async function deleteMarketPrice(id: string): Promise<boolean> {
  const list = readLocalPrices();
  const filtered = list.filter((m) => m.id !== id);
  if (filtered.length === list.length) return false;

  writeLocalPrices(filtered);

  // Remove history
  const history = readLocalHistory().filter((h) => h.market_price_id !== id);
  writeLocalHistory(history);

  return true;
}

// 9. RECORD PRICE HISTORY
export async function recordPriceHistory(entry: MarketPriceHistoryEntry): Promise<MarketPriceHistoryEntry> {
  const history = readLocalHistory();
  history.unshift(entry);
  writeLocalHistory(history);
  return entry;
}

// 10. GET PRICE HISTORY LOG
export async function getMarketPriceHistory(
  market_price_id?: string,
  limit: number = 50
): Promise<MarketPriceHistoryEntry[]> {
  const list = readLocalHistory();
  if (market_price_id) {
    return list.filter((h) => h.market_price_id === market_price_id).slice(0, limit);
  }
  return list.slice(0, limit);
}

// 11. DYNAMIC QUOTATION HELPER: GET APPROVED MARKET RATE FOR MATERIAL
export interface ApprovedRateResult {
  materialType: string;
  costPerGram: number;
  supplierName: string;
  materialBrand: string;
  isApproved: boolean;
  isStale: boolean;
  status: MarketPriceStatus;
  lastCheckedAt: string;
  priceSourceLabel: string;
  isFallback: boolean;
}

export async function getApprovedRateForMaterial(
  materialType: string
): Promise<ApprovedRateResult | null> {
  const all = await getAllMarketPrices();
  const normalized = materialType.trim().toUpperCase();

  const candidates = all.filter((m) => m.material_type.toUpperCase() === normalized);
  if (candidates.length === 0) return null;

  // Priority 1: Approved + Preferred
  let selected = candidates.find((m) => m.is_approved && m.is_preferred && m.status !== "unavailable");

  // Priority 2: Any Approved
  if (!selected) {
    selected = candidates.find((m) => m.is_approved && m.status !== "unavailable");
  }

  // Priority 3: Any Preferred
  if (!selected) {
    selected = candidates.find((m) => m.is_preferred && m.status !== "unavailable");
  }

  // Priority 4: Lowest cost available
  if (!selected) {
    selected = [...candidates]
      .filter((m) => m.status !== "unavailable")
      .sort((a, b) => a.cost_per_gram - b.cost_per_gram)[0];
  }

  if (!selected) {
    // If all are unavailable, return the first one with unavailable flag
    selected = candidates[0];
  }

  const effectiveStatus = computeEffectiveStatus(selected);
  const isStale = effectiveStatus === "stale";
  const rate = selected.approved_cost_per_gram || selected.cost_per_gram;

  return {
    materialType: selected.material_type,
    costPerGram: rate,
    supplierName: selected.supplier_name,
    materialBrand: selected.material_brand,
    isApproved: selected.is_approved,
    isStale,
    status: effectiveStatus,
    lastCheckedAt: selected.last_checked_at,
    priceSourceLabel: `Market Reference: ${selected.supplier_name} (${selected.material_brand} ${selected.material_type} @ ₹${rate}/g)`,
    isFallback: !selected.is_approved,
  };
}

// 12. SUMMARY STATS FOR ADMIN DASHBOARD
export async function getMarketPriceSummaryStats() {
  const items = await getAllMarketPrices();
  const suppliers = new Set(items.map((i) => i.supplier_name));
  const polymers = new Set(items.map((i) => i.material_type));

  let currentCount = 0;
  let staleCount = 0;
  let unavailableCount = 0;
  let reviewCount = 0;
  let approvedCount = 0;

  let latestCheckTimestamp = "";

  for (const item of items) {
    const status = computeEffectiveStatus(item);
    if (status === "current") currentCount++;
    else if (status === "stale") staleCount++;
    else if (status === "unavailable") unavailableCount++;
    else if (status === "needs_review") reviewCount++;

    if (item.is_approved) approvedCount++;

    if (!latestCheckTimestamp || new Date(item.last_checked_at) > new Date(latestCheckTimestamp)) {
      latestCheckTimestamp = item.last_checked_at;
    }
  }

  return {
    totalTracked: items.length,
    activeSuppliersCount: suppliers.size,
    polymersCount: polymers.size,
    currentCount,
    staleCount,
    unavailableCount,
    reviewCount,
    approvedCount,
    latestCheckTimestamp: latestCheckTimestamp || new Date().toISOString(),
    nextScheduledRun: getNextScheduledRunIso(),
  };
}

function getNextScheduledRunIso(): string {
  const d = new Date();
  d.setUTCHours(24, 0, 0, 0); // Next 00:00 UTC (05:30 IST)
  return d.toISOString();
}
