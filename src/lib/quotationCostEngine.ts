import { calculateProductCost, CostCalculationResult } from "./pricingCalculator";
import { getApprovedRateForMaterial, ApprovedRateResult } from "./marketPriceStore";
import { saveCostSnapshot, getCostSnapshot, CostSnapshot } from "./costSnapshot";

export interface QuotationCalculationInput {
  materialType: string;
  grams: number;
  wastagePercent?: number;
  printTimeHours?: number;
  electricityCost?: number;
  machineCost?: number;
  labourCost?: number;
  finishingCost?: number;
  packagingCost?: number;
  otherExpenses?: number;
  profitMarkupPercent?: number;
  deliveryFee?: number;
  advancePercentage?: number; // Default 50%
  manualOverridePrice?: number | null;
  quantity?: number;
  customerName?: string;
  customerEmail?: string;
  modelName?: string;
  quoteId?: string;
  saveSnapshot?: boolean;
}

export interface AdminQuoteBreakdown {
  quoteId: string;
  customerName: string;
  modelName: string;
  materialType: string;
  quantity: number;
  // Dynamic market price rate used
  costPerGramUsed: number;
  marketRateInfo: {
    supplierName: string;
    materialBrand: string;
    isApproved: boolean;
    isPreferred: boolean;
    isStale: boolean;
    status: string;
    lastCheckedAt: string;
    priceSourceLabel: string;
  };
  warnings: string[];
  // Costing calculation
  totalMaterialGrams: number;
  effectiveMaterialGrams: number;
  materialCost: number;
  electricityCost: number;
  machineCost: number;
  labourCost: number;
  finishingCost: number;
  packagingCost: number;
  otherExpenses: number;
  totalProductionCost: number;
  profitMarkupPercent: number;
  profitAmount: number;
  suggestedSellingPrice: number;
  manualOverridePrice: number | null;
  finalSellingPrice: number;
  deliveryFee: number;
  totalQuotedAmount: number;
  advancePercentage: number;
  advanceAmountRequired: number;
  balanceAmountDue: number;
  isOverridden: boolean;
  snapshotId?: string;
  createdAt: string;
}

export interface CustomerSanitizedQuote {
  quoteId: string;
  customerName: string;
  modelName: string;
  materialType: string;
  quantity: number;
  sellingPrice: number;
  deliveryFee: number;
  totalAmount: number;
  advancePercentage: number;
  advanceAmountRequired: number;
  balanceAmountDue: number;
  validDays: number;
  status: "draft" | "quoted" | "accepted";
  createdAt: string;
}

export interface QuotationResponse {
  adminBreakdown: AdminQuoteBreakdown;
  customerView: CustomerSanitizedQuote;
}

export async function calculateDynamicQuotation(
  input: QuotationCalculationInput
): Promise<QuotationResponse> {
  const quoteId =
    input.quoteId || `QUO-${Date.now()}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
  const customerName = input.customerName || "Valued Customer";
  const modelName = input.modelName || "Custom 3D Print Model";
  const quantity = Math.max(1, input.quantity || 1);
  const wastagePercent = input.wastagePercent !== undefined ? Math.max(0, input.wastagePercent) : 5;
  const advancePercentage = input.advancePercentage !== undefined ? Math.max(0, Math.min(100, input.advancePercentage)) : 50;
  const deliveryFee = Math.max(0, Number(input.deliveryFee) || 0);

  const warnings: string[] = [];

  // 1. Fetch approved market reference rate for material
  const marketRate: ApprovedRateResult | null = await getApprovedRateForMaterial(input.materialType);

  let costPerGram = 0.85; // Fallback safe standard PLA baseline if DB is empty
  let marketInfo = {
    supplierName: "Market Default Baseline",
    materialBrand: "Standard",
    isApproved: false,
    isPreferred: false,
    isStale: false,
    status: "needs_review",
    lastCheckedAt: new Date().toISOString(),
    priceSourceLabel: "System Default Baseline (₹0.85/g)",
  };

  if (!marketRate) {
    warnings.push(`No market pricing configured for material '${input.materialType}'. Using baseline ₹0.85/g.`);
  } else {
    costPerGram = marketRate.costPerGram;
    marketInfo = {
      supplierName: marketRate.supplierName,
      materialBrand: marketRate.materialBrand,
      isApproved: marketRate.isApproved,
      isPreferred: true,
      isStale: marketRate.isStale,
      status: marketRate.status,
      lastCheckedAt: marketRate.lastCheckedAt,
      priceSourceLabel: marketRate.priceSourceLabel,
    };

    if (marketRate.status === "unavailable") {
      warnings.push(`Warning: Market price for '${input.materialType}' from ${marketRate.supplierName} is currently marked UNAVAILABLE. Admin price review recommended.`);
    }

    if (marketRate.isStale) {
      warnings.push(`Warning: Market price for '${input.materialType}' is STALE (older than 7 days, last checked on ${marketRate.lastCheckedAt.split("T")[0]}). Consider refreshing market prices.`);
    }

    if (!marketRate.isApproved) {
      warnings.push(`Notice: Latest price for '${input.materialType}' has not been formally approved by admin.`);
    }
  }

  // 2. Perform production costing math
  const costCalc: CostCalculationResult = calculateProductCost({
    materialCostPerGram: costPerGram,
    materialGrams: input.grams,
    wastagePercent,
    printTimeHours: input.printTimeHours || 0,
    electricityCost: input.electricityCost || 0,
    machineCost: input.machineCost || 0,
    labourCost: input.labourCost || 0,
    finishingCost: input.finishingCost || 0,
    packagingCost: input.packagingCost || 0,
    otherExpenses: input.otherExpenses || 0,
    profitMarkupPercent: input.profitMarkupPercent !== undefined ? input.profitMarkupPercent : 40,
    quantity,
  });

  // 3. Admin Price Override support
  const isOverridden = input.manualOverridePrice !== undefined && input.manualOverridePrice !== null;
  const finalSellingPrice = isOverridden
    ? Math.max(0, Number(input.manualOverridePrice))
    : costCalc.totalBatchPrice;

  const totalQuotedAmount = Math.round((finalSellingPrice + deliveryFee) * 100) / 100;
  const advanceAmountRequired = Math.round((totalQuotedAmount * (advancePercentage / 100)) * 100) / 100;
  const balanceAmountDue = Math.round((totalQuotedAmount - advanceAmountRequired) * 100) / 100;

  const now = new Date().toISOString();
  let snapshotId: string | undefined = undefined;

  // 4. Record frozen snapshot if requested
  if (input.saveSnapshot) {
    const snap = await saveCostSnapshot({
      entityType: "quote",
      entityId: quoteId,
      productName: modelName,
      costCalculation: costCalc,
      sellingPrice: finalSellingPrice,
      priceSourceType: "market_reference",
      priceSourceLabel: marketInfo.priceSourceLabel,
      priceSourceDate: marketInfo.lastCheckedAt,
      isStaleWarning: marketInfo.isStale,
    });
    snapshotId = snap.id;
  }

  // 5. Admin Breakdown (Full internal audit)
  const adminBreakdown: AdminQuoteBreakdown = {
    quoteId,
    customerName,
    modelName,
    materialType: input.materialType,
    quantity,
    costPerGramUsed: costPerGram,
    marketRateInfo: marketInfo,
    warnings,
    totalMaterialGrams: costCalc.totalMaterialGrams,
    effectiveMaterialGrams: costCalc.effectiveMaterialGrams,
    materialCost: costCalc.materialCost,
    electricityCost: costCalc.electricityCost,
    machineCost: costCalc.machineCost,
    labourCost: costCalc.labourCost,
    finishingCost: costCalc.finishingCost,
    packagingCost: costCalc.packagingCost,
    otherExpenses: costCalc.otherExpenses,
    totalProductionCost: costCalc.totalProductionCost,
    profitMarkupPercent: costCalc.profitMarkupPercent,
    profitAmount: costCalc.profitAmount,
    suggestedSellingPrice: costCalc.totalBatchPrice,
    manualOverridePrice: input.manualOverridePrice !== undefined ? input.manualOverridePrice : null,
    finalSellingPrice,
    deliveryFee,
    totalQuotedAmount,
    advancePercentage,
    advanceAmountRequired,
    balanceAmountDue,
    isOverridden,
    snapshotId,
    createdAt: now,
  };

  // 6. Customer View (STRICT PRIVACY: zero cost/markup leakage)
  const customerView: CustomerSanitizedQuote = {
    quoteId,
    customerName,
    modelName,
    materialType: input.materialType,
    quantity,
    sellingPrice: finalSellingPrice,
    deliveryFee,
    totalAmount: totalQuotedAmount,
    advancePercentage,
    advanceAmountRequired,
    balanceAmountDue,
    validDays: 14,
    status: "quoted",
    createdAt: now,
  };

  return {
    adminBreakdown,
    customerView,
  };
}

export async function getQuoteCostSnapshot(quoteId: string): Promise<CostSnapshot | null> {
  return getCostSnapshot("quote", quoteId);
}

