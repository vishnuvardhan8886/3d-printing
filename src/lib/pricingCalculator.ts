export interface MaterialUsageItem {
  id?: string;
  name?: string;
  type?: string;
  brand?: string | null;
  costPerGram: number;
  grams: number;
  wastagePercent?: number; // Optional per-material wastage override
  role?: string;
}

export interface CostCalculationInput {
  materialCostPerGram?: number;
  materialGrams?: number;
  materials?: MaterialUsageItem[]; // Multi-material support
  wastagePercent: number; // e.g. 5 for 5%
  printTimeHours: number;
  electricityCost: number;
  machineCost: number;
  labourCost: number;
  finishingCost: number;
  packagingCost: number;
  otherExpenses: number;
  profitMarkupPercent: number; // e.g. 40 for 40%
  quantity?: number;
}

export interface MaterialCostItemResult {
  id?: string;
  name: string;
  brand?: string | null;
  type?: string;
  costPerGram: number;
  grams: number;
  effectiveGrams: number;
  cost: number;
  role?: string;
}

export interface CostCalculationResult {
  totalMaterialGrams: number;
  effectiveMaterialGrams: number;
  materialCost: number;
  materialsBreakdown: MaterialCostItemResult[];
  electricityCost: number;
  machineCost: number;
  labourCost: number;
  finishingCost: number;
  packagingCost: number;
  otherExpenses: number;
  totalProductionCost: number;
  profitAmount: number;
  suggestedSellingPrice: number;
  profitMarkupPercent: number; // Profit / Cost * 100
  profitMarginPercent: number; // Profit / Price * 100
  unitPrice: number;
  totalBatchPrice: number;
}

export function calculateProductCost(input: CostCalculationInput): CostCalculationResult {
  const qty = Math.max(1, input.quantity || 1);
  const defaultWastage = Math.max(0, input.wastagePercent || 0);

  let totalRawGrams = 0;
  let totalEffectiveGrams = 0;
  let totalMaterialCost = 0;
  const breakdown: MaterialCostItemResult[] = [];

  if (input.materials && input.materials.length > 0) {
    // Multi-material calculation
    for (const item of input.materials) {
      const grams = Math.max(0, Number(item.grams) || 0);
      const costPerGram = Math.max(0, Number(item.costPerGram) || 0);
      const itemWastage = item.wastagePercent !== undefined ? Math.max(0, Number(item.wastagePercent)) : defaultWastage;
      const effectiveGrams = Math.round(grams * (1 + itemWastage / 100) * 100) / 100;
      const itemCost = Math.round(effectiveGrams * costPerGram * 100) / 100;

      totalRawGrams += grams;
      totalEffectiveGrams += effectiveGrams;
      totalMaterialCost += itemCost;

      breakdown.push({
        id: item.id,
        name: item.name || "Material",
        brand: item.brand,
        type: item.type,
        costPerGram,
        grams,
        effectiveGrams,
        cost: itemCost,
        role: item.role,
      });
    }
  } else {
    // Single material fallback
    const rawGrams = Math.max(0, Number(input.materialGrams) || 0);
    const costPerGram = Math.max(0, Number(input.materialCostPerGram) || 0);
    const effectiveGrams = Math.round(rawGrams * (1 + defaultWastage / 100) * 100) / 100;
    const materialCost = Math.round(effectiveGrams * costPerGram * 100) / 100;

    totalRawGrams = rawGrams;
    totalEffectiveGrams = effectiveGrams;
    totalMaterialCost = materialCost;

    breakdown.push({
      name: "Primary Material",
      costPerGram,
      grams: rawGrams,
      effectiveGrams,
      cost: materialCost,
    });
  }

  // 3. Sum of all production costs (Decimal-safe)
  const totalProductionCost = Math.round(
    (totalMaterialCost +
      Number(input.electricityCost || 0) +
      Number(input.machineCost || 0) +
      Number(input.labourCost || 0) +
      Number(input.finishingCost || 0) +
      Number(input.packagingCost || 0) +
      Number(input.otherExpenses || 0)) *
      100
  ) / 100;

  // 4. Profit markup (Percentage of Cost)
  const markupRatio = Math.max(0, Number(input.profitMarkupPercent) || 0) / 100;
  const profitAmount = Math.round(totalProductionCost * markupRatio * 100) / 100;

  // 5. Suggested Selling Price
  const suggestedSellingPrice = Math.round((totalProductionCost + profitAmount) * 100) / 100;

  // 6. Profit Margin % (Percentage of Selling Price)
  const profitMarginPercent = suggestedSellingPrice > 0
    ? Math.round((profitAmount / suggestedSellingPrice) * 10000) / 100
    : 0;

  return {
    totalMaterialGrams: Math.round(totalRawGrams * 100) / 100,
    effectiveMaterialGrams: Math.round(totalEffectiveGrams * 100) / 100,
    materialCost: Math.round(totalMaterialCost * 100) / 100,
    materialsBreakdown: breakdown,
    electricityCost: Math.round(Number(input.electricityCost || 0) * 100) / 100,
    machineCost: Math.round(Number(input.machineCost || 0) * 100) / 100,
    labourCost: Math.round(Number(input.labourCost || 0) * 100) / 100,
    finishingCost: Math.round(Number(input.finishingCost || 0) * 100) / 100,
    packagingCost: Math.round(Number(input.packagingCost || 0) * 100) / 100,
    otherExpenses: Math.round(Number(input.otherExpenses || 0) * 100) / 100,
    totalProductionCost,
    profitAmount,
    suggestedSellingPrice,
    profitMarkupPercent: Number(input.profitMarkupPercent) || 0,
    profitMarginPercent,
    unitPrice: suggestedSellingPrice,
    totalBatchPrice: Math.round(suggestedSellingPrice * qty * 100) / 100,
  };
}
