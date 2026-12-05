import fs from "fs";
import path from "path";
import { CostCalculationResult, MaterialCostItemResult } from "@/lib/pricingCalculator";
import { createAdminClient } from "@/lib/supabase/admin";

const DATA_DIR = path.join(process.cwd(), "src", "data");
const SNAPSHOTS_FILE = path.join(DATA_DIR, "cost_snapshots.json");

function isSupabaseLive(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      !process.env.NEXT_PUBLIC_SUPABASE_URL.includes("placeholder") &&
      process.env.SUPABASE_SERVICE_ROLE_KEY &&
      !process.env.SUPABASE_SERVICE_ROLE_KEY.includes("placeholder")
  );
}

export interface CostSnapshotInput {
  entityType: "order" | "quote" | "product";
  entityId: string;
  itemId?: string;
  productId?: string;
  productName: string;
  costCalculation: CostCalculationResult;
  sellingPrice: number;
  priceSourceType?: "market_reference" | "actual_inventory";
  priceSourceLabel?: string;
  priceSourceDate?: string;
  isStaleWarning?: boolean;
}

export interface CostSnapshot {
  id: string;
  entityType: "order" | "quote" | "product";
  entityId: string;
  itemId?: string;
  productId?: string;
  productName: string;
  materialsBreakdown: MaterialCostItemResult[];
  totalMaterialCost: number;
  totalMaterialGrams: number;
  electricityCost: number;
  machineCost: number;
  labourCost: number;
  finishingCost: number;
  packagingCost: number;
  otherExpenses: number;
  totalProductionCost: number;
  profitMarkupPercent: number;
  profitAmount: number;
  sellingPrice: number;
  profitMarginPercent: number;
  priceSourceType?: "market_reference" | "actual_inventory";
  priceSourceLabel?: string;
  priceSourceDate?: string;
  isStaleWarning?: boolean;
  createdAt: string;
}

function readLocalSnapshots(): CostSnapshot[] {
  try {
    if (!fs.existsSync(SNAPSHOTS_FILE)) {
      if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
      fs.writeFileSync(SNAPSHOTS_FILE, JSON.stringify([], null, 2), "utf-8");
      return [];
    }
    const raw = fs.readFileSync(SNAPSHOTS_FILE, "utf-8");
    return JSON.parse(raw);
  } catch (err) {
    console.error("Error reading cost snapshots file:", err);
    return [];
  }
}

function writeLocalSnapshots(items: CostSnapshot[]) {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(SNAPSHOTS_FILE, JSON.stringify(items, null, 2), "utf-8");
  } catch (err) {
    console.error("Error writing cost snapshots file:", err);
  }
}

// 1. SAVE IMMUTABLE COST BREAKDOWN SNAPSHOT
export async function saveCostSnapshot(input: CostSnapshotInput): Promise<CostSnapshot> {
  const calc = input.costCalculation;
  const now = new Date().toISOString();

  const snapshot: CostSnapshot = {
    id: `snap-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    entityType: input.entityType,
    entityId: input.entityId,
    itemId: input.itemId,
    productId: input.productId,
    productName: input.productName,
    materialsBreakdown: calc.materialsBreakdown || [],
    totalMaterialCost: calc.materialCost,
    totalMaterialGrams: calc.totalMaterialGrams,
    electricityCost: calc.electricityCost,
    machineCost: calc.machineCost,
    labourCost: calc.labourCost,
    finishingCost: calc.finishingCost,
    packagingCost: calc.packagingCost,
    otherExpenses: calc.otherExpenses,
    totalProductionCost: calc.totalProductionCost,
    profitMarkupPercent: calc.profitMarkupPercent,
    profitAmount: calc.profitAmount,
    sellingPrice: input.sellingPrice,
    profitMarginPercent: calc.profitMarginPercent,
    priceSourceType: input.priceSourceType,
    priceSourceLabel: input.priceSourceLabel,
    priceSourceDate: input.priceSourceDate,
    isStaleWarning: input.isStaleWarning,
    createdAt: now,
  };

  if (isSupabaseLive() && input.entityType === "order") {
    try {
      const supabase = createAdminClient();
      await supabase.from("order_cost_snapshots").insert({
        order_id: input.entityId,
        order_item_id: input.itemId || null,
        product_id: input.productId || null,
        product_name: input.productName,
        materials_breakdown: snapshot.materialsBreakdown,
        total_material_cost: snapshot.totalMaterialCost,
        electricity_cost: snapshot.electricityCost,
        machine_cost: snapshot.machineCost,
        labour_cost: snapshot.labourCost,
        finishing_cost: snapshot.finishingCost,
        packaging_cost: snapshot.packagingCost,
        other_expenses: snapshot.otherExpenses,
        total_production_cost: snapshot.totalProductionCost,
        profit_markup_percent: snapshot.profitMarkupPercent,
        profit_amount: snapshot.profitAmount,
        selling_price: snapshot.sellingPrice,
      });
    } catch (e) {
      console.warn("Supabase save order cost snapshot error:", e);
    }
  }

  const list = readLocalSnapshots();
  list.unshift(snapshot);
  writeLocalSnapshots(list);

  return snapshot;
}

// 2. GET IMMUTABLE COST SNAPSHOT
export async function getCostSnapshot(
  entityType: "order" | "quote" | "product",
  entityId: string
): Promise<CostSnapshot | null> {
  const list = readLocalSnapshots();
  const match = list.find((s) => s.entityType === entityType && s.entityId === entityId);
  return match || null;
}

// 3. GET ALL SNAPSHOTS FOR AN ENTITY (e.g. all items in an order)
export async function getCostSnapshotsForEntity(
  entityType: "order" | "quote" | "product",
  entityId: string
): Promise<CostSnapshot[]> {
  const list = readLocalSnapshots();
  return list.filter((s) => s.entityType === entityType && s.entityId === entityId);
}

