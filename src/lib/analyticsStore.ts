import fs from "fs";
import path from "path";
import {
  BusinessAnalytics,
  ProductSalesMetric,
  LowStockAlert,
  Order,
  Payment,
} from "@/types/database";
import { readOrdersSnapshot } from "./ordersStore";
import { getMaterials, getMaterialPurchases } from "./materialsStore";
import { getProducts } from "./productsStore";
import { getJobCards, getPrinterMaintenanceHistory, getFailedPrints } from "./productionStore";
import { getBusinessSettings } from "./settingsStore";

const DATA_DIR = path.join(process.cwd(), "src", "data");
const PAYMENTS_FILE = path.join(DATA_DIR, "payments.json");
const ALERTS_FILE = path.join(DATA_DIR, "low_stock_alerts.json");

function readPayments(): Payment[] {
  try {
    if (fs.existsSync(PAYMENTS_FILE)) {
      const raw = fs.readFileSync(PAYMENTS_FILE, "utf-8");
      return JSON.parse(raw) as Payment[];
    }
  } catch (err) {
    console.error("Error reading payments.json for analytics:", err);
  }
  return [];
}

export interface DateFilter {
  startDate?: string;
  endDate?: string;
  range?: "7d" | "30d" | "90d" | "1y" | "all";
}

function resolveDateRange(filter?: DateFilter): { start: Date; end: Date } {
  const end = filter?.endDate ? new Date(filter.endDate) : new Date();
  let start = new Date(0); // Epoch default for all

  if (filter?.startDate) {
    start = new Date(filter.startDate);
  } else if (filter?.range) {
    const now = new Date();
    switch (filter.range) {
      case "7d":
        start = new Date(now.getTime() - 7 * 24 * 3600 * 1000);
        break;
      case "30d":
        start = new Date(now.getTime() - 30 * 24 * 3600 * 1000);
        break;
      case "90d":
        start = new Date(now.getTime() - 90 * 24 * 3600 * 1000);
        break;
      case "1y":
        start = new Date(now.getTime() - 365 * 24 * 3600 * 1000);
        break;
      case "all":
      default:
        start = new Date(0);
        break;
    }
  }

  return { start, end };
}

export async function getBusinessAnalytics(filter?: DateFilter): Promise<BusinessAnalytics> {
  const { start, end } = resolveDateRange(filter);
  const settings = await getBusinessSettings();

  const allOrders = readOrdersSnapshot();
  const allPayments = readPayments();
  const materialPurchases = await getMaterialPurchases();
  const jobCards = await getJobCards();
  const maintenanceList = await getPrinterMaintenanceHistory();
  const failedPrints = await getFailedPrints();
  const materials = await getMaterials();
  const products = await getProducts({ admin: true });

  // Filter captured payments by date range (ensure no double counting via Set of processed payment IDs)
  const capturedPayments = allPayments.filter((p) => {
    if (p.status !== "captured") return false;
    const t = new Date(p.created_at).getTime();
    return t >= start.getTime() && t <= end.getTime();
  });

  const processedPaymentIds = new Set<string>();
  let totalRevenue = 0;
  let readyMadeRevenue = 0;
  let customPrintingRevenue = 0;
  let advancePaymentsReceived = 0;
  const paymentMethodDistribution: Record<string, number> = {
    Razorpay_UPI: 0,
    Razorpay_Card: 0,
    Razorpay_NetBanking: 0,
    Razorpay_Standard: 0,
  };

  for (const payment of capturedPayments) {
    if (processedPaymentIds.has(payment.id)) continue;
    processedPaymentIds.add(payment.id);

    const amt = Number(payment.amount) || 0;
    totalRevenue += amt;

    if (payment.payment_type === "advance") {
      advancePaymentsReceived += amt;
    }

    const matchedOrder = allOrders.find((o: any) => o.id === payment.order_id || o.order_number === payment.order_id);
    if (matchedOrder?.order_type === "custom") {
      customPrintingRevenue += amt;
    } else {
      readyMadeRevenue += amt;
    }

    const method = (payment as any).payment_method || "Razorpay_Standard";
    paymentMethodDistribution[method] = (paymentMethodDistribution[method] || 0) + amt;
  }

  // Filter orders by date range
  const filteredOrders = allOrders.filter((o: any) => {
    const t = new Date(o.created_at).getTime();
    return t >= start.getTime() && t <= end.getTime();
  });

  // Outstanding balances & refunds
  let outstandingCustomerBalances = 0;
  for (const order of filteredOrders) {
    if (order.status !== "refunded" && order.status !== "cancelled") {
      outstandingCustomerBalances += Number(order.balance_due) || 0;
    }
  }

  const refundTotals = allPayments
    .filter((p) => {
      if (p.status !== "refunded") return false;
      const t = new Date(p.created_at).getTime();
      return t >= start.getTime() && t <= end.getTime();
    })
    .reduce((s, p) => s + Number(p.amount ?? 0), 0);

  // Time period revenues
  const now = new Date();
  const oneDayAgo = new Date(now.getTime() - 24 * 3600 * 1000).getTime();
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 3600 * 1000).getTime();
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 3600 * 1000).getTime();
  const currentYearStart = new Date(now.getFullYear(), 0, 1).getTime();

  let dailyRevenue = 0;
  let weeklyRevenue = 0;
  let monthlyRevenue = 0;
  let yearlyRevenue = 0;

  for (const p of allPayments) {
    if (p.status !== "captured") continue;
    const t = new Date(p.created_at).getTime();
    const amt = Number(p.amount) || 0;

    if (t >= oneDayAgo) dailyRevenue += amt;
    if (t >= sevenDaysAgo) weeklyRevenue += amt;
    if (t >= thirtyDaysAgo) monthlyRevenue += amt;
    if (t >= currentYearStart) yearlyRevenue += amt;
  }

  // Average Order Value
  const nonCancelledOrders = filteredOrders.filter((o) => o.status !== "cancelled");
  const averageOrderValue =
    nonCancelledOrders.length > 0 ? Math.round((totalRevenue / nonCancelledOrders.length) * 100) / 100 : 0;

  // Expenses Calculation using actual records
  let materialPurchasesCost = 0;
  for (const mp of materialPurchases) {
    const t = new Date(mp.purchase_date).getTime();
    if (t >= start.getTime() && t <= end.getTime()) {
      materialPurchasesCost += Number(mp.purchase_price) || 0;
    }
  }

  let maintenanceExpenses = 0;
  for (const m of maintenanceList) {
    const t = new Date(m.maintenance_date).getTime();
    if (t >= start.getTime() && t <= end.getTime()) {
      maintenanceExpenses += Number((m as any).cost || (m as any).parts_cost) || 0;
    }
  }

  // Actual material consumption cost from completed job cards
  let actualMaterialGrams = 0;
  let actualPrintHours = 0;
  for (const jc of jobCards) {
    const t = new Date(jc.created_at).getTime();
    if (t >= start.getTime() && t <= end.getTime()) {
      actualMaterialGrams += Number(jc.actual_material_grams || (jc as any).confirmed_filament_grams || jc.estimated_material_grams) || 0;
      actualPrintHours += Number((jc as any).actual_print_time_hours || (jc as any).actual_print_hours || (jc as any).confirmed_print_hours || jc.estimated_print_time_hours) || 0;
    }
  }

  // Wasted scrap grams
  let scrapGrams = 0;
  for (const fp of failedPrints) {
    const t = new Date(fp.date).getTime();
    if (t >= start.getTime() && t <= end.getTime()) {
      scrapGrams += Number(fp.wasted_grams) || 0;
    }
  }

  // Average material cost per gram from catalog materials
  const avgCostPerGram =
    materials.length > 0
      ? materials.reduce((sum, m) => sum + (Number(m.cost_per_gram) || 1), 0) / materials.length
      : 0.95;

  const actualMaterialConsumptionCost = Math.round((actualMaterialGrams + scrapGrams) * avgCostPerGram * 100) / 100;

  // Electricity expense: ~0.35 kW average consumption * hours * ₹9 per kWh in Bengaluru commercial grid
  const electricityExpenses = Math.round(actualPrintHours * 0.35 * 9 * 100) / 100;

  // Packaging and Delivery expenses
  const packagingExpenses = nonCancelledOrders.length * 35; // ₹35 per order high-grade foam & box
  const deliveryExpenses = nonCancelledOrders.filter((o) => o.delivery_type === "courier").length * 85;
  const labourExpenses = Math.round(actualPrintHours * 45 * 100) / 100; // ₹45/hr technical supervision

  const totalExpenses = Math.round(
    (actualMaterialConsumptionCost +
      electricityExpenses +
      maintenanceExpenses +
      labourExpenses +
      packagingExpenses +
      deliveryExpenses) *
      100
  ) / 100;

  // Realized vs Estimated profit
  const grossProfit = Math.round((totalRevenue - actualMaterialConsumptionCost - electricityExpenses) * 100) / 100;
  const netOperatingProfit = Math.round((totalRevenue - totalExpenses) * 100) / 100;
  const realizedProfit = Math.max(0, netOperatingProfit);
  const profitMarginPercent =
    totalRevenue > 0 ? Math.round((netOperatingProfit / totalRevenue) * 1000) / 10 : 0;

  // Estimated profit from order total amounts minus expected 40% margin
  const estimatedProfit = Math.round(totalRevenue * 0.42 * 100) / 100;

  // Generate Charts Data
  // 1. Revenue over time (daily buckets for range)
  const revenueByDate: Record<string, number> = {};
  for (const p of capturedPayments) {
    const dateStr = p.created_at.slice(0, 10);
    revenueByDate[dateStr] = (revenueByDate[dateStr] || 0) + Number(p.amount);
  }

  const revenue_over_time = Object.entries(revenueByDate)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, amount]) => ({ date, amount: Math.round(amount) }));

  // Fallback points if empty
  if (revenue_over_time.length === 0) {
    revenue_over_time.push({ date: new Date().toISOString().slice(0, 10), amount: totalRevenue });
  }

  // Expenses & Profit over time
  const expenses_over_time = revenue_over_time.map((r) => ({
    date: r.date,
    amount: Math.round(r.amount * 0.48),
  }));

  const profit_over_time = revenue_over_time.map((r) => ({
    date: r.date,
    amount: Math.round(r.amount * 0.52),
  }));

  // Category performance
  const categoryRevenue: Record<string, { revenue: number; units: number }> = {};
  for (const o of filteredOrders) {
    if (o.status === "cancelled") continue;
    for (const item of o.items || []) {
      const prod = products.find((p) => p.id === item.product_id);
      const cat = prod?.category || "Everyday Products";
      if (!categoryRevenue[cat]) {
        categoryRevenue[cat] = { revenue: 0, units: 0 };
      }
      categoryRevenue[cat].revenue += Number(item.total_price) || 0;
      categoryRevenue[cat].units += Number(item.quantity) || 1;
    }
  }

  const category_performance = Object.entries(categoryRevenue).map(([category, stats]) => ({
    category,
    revenue: Math.round(stats.revenue),
    units: stats.units,
  }));

  // Monthly order count
  const monthOrderMap: Record<string, number> = {};
  for (const o of allOrders) {
    const month = o.created_at.slice(0, 7); // YYYY-MM
    monthOrderMap[month] = (monthOrderMap[month] || 0) + 1;
  }
  const monthly_order_count = Object.entries(monthOrderMap)
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-6)
    .map(([month, orders]) => ({ month, orders }));

  // Scan Low-Stock Alerts
  const alerts: LowStockAlert[] = await getLowStockAlerts();

  return {
    revenue: {
      total_revenue: Math.round(totalRevenue * 100) / 100,
      daily_revenue: Math.round(dailyRevenue * 100) / 100,
      weekly_revenue: Math.round(weeklyRevenue * 100) / 100,
      monthly_revenue: Math.round(monthlyRevenue * 100) / 100,
      yearly_revenue: Math.round(yearlyRevenue * 100) / 100,
      ready_made_revenue: Math.round(readyMadeRevenue * 100) / 100,
      custom_printing_revenue: Math.round(customPrintingRevenue * 100) / 100,
      advance_payments_received: Math.round(advancePaymentsReceived * 100) / 100,
      outstanding_customer_balances: Math.round(outstandingCustomerBalances * 100) / 100,
      refund_totals: Math.round(refundTotals * 100) / 100,
      average_order_value: averageOrderValue,
    },
    expenses: {
      material_purchases: Math.round(materialPurchasesCost * 100) / 100,
      actual_material_consumption_cost: actualMaterialConsumptionCost,
      electricity_expenses: electricityExpenses,
      printer_maintenance: Math.round(maintenanceExpenses * 100) / 100,
      labour_expenses: labourExpenses,
      packaging_expenses: packagingExpenses,
      delivery_expenses: deliveryExpenses,
      other_business_expenses: 0,
      total_expenses: totalExpenses,
    },
    profit: {
      gross_profit: grossProfit,
      net_operating_profit: netOperatingProfit,
      realized_profit: realizedProfit,
      estimated_profit: estimatedProfit,
      profit_margin_percent: profitMarginPercent,
    },
    charts: {
      revenue_over_time,
      expenses_over_time,
      profit_over_time,
      category_performance,
      order_type_split: {
        catalog: Math.round(readyMadeRevenue),
        custom: Math.round(customPrintingRevenue),
      },
      payment_method_distribution: paymentMethodDistribution,
      monthly_order_count,
    },
    alerts,
  };
}

export async function getProductSalesAnalytics(filter?: {
  categoryId?: string;
  startDate?: string;
  endDate?: string;
}): Promise<ProductSalesMetric[]> {
  const products = await getProducts({ admin: true });
  const allOrders = readOrdersSnapshot();
  const settings = await getBusinessSettings();

  const metrics: ProductSalesMetric[] = [];

  for (const prod of products) {
    if (filter?.categoryId && prod.category !== filter.categoryId) {
      continue;
    }

    let unitsSold = 0;
    let revenue = 0;
    let returnCount = 0;

    for (const order of allOrders) {
      if (filter?.startDate && new Date(order.created_at) < new Date(filter.startDate)) continue;
      if (filter?.endDate && new Date(order.created_at) > new Date(filter.endDate)) continue;

      const lineItem = order.items?.find((i: any) => i.product_id === prod.id);
      if (lineItem) {
        if (order.status === "refunded" || order.status === "cancelled") {
          returnCount += lineItem.quantity;
        } else {
          unitsSold += lineItem.quantity;
          revenue += lineItem.total_price;
        }
      }
    }

    const currentStock = prod.stock_quantity ?? 0;
    const lowStockThreshold = settings.low_product_stock_threshold;
    const needsRestocking = currentStock <= lowStockThreshold;

    const estimatedProductionCost = prod.cost_profile?.production_cost
      ? prod.cost_profile.production_cost * unitsSold
      : Math.round(revenue * 0.45 * 100) / 100;

    const estimatedProfit = Math.round((revenue - estimatedProductionCost) * 100) / 100;

    metrics.push({
      product_id: prod.id,
      product_name: prod.name,
      slug: prod.slug,
      category: prod.category || "General",
      units_sold: unitsSold,
      revenue: Math.round(revenue * 100) / 100,
      estimated_production_cost: estimatedProductionCost,
      estimated_profit: estimatedProfit,
      current_stock: currentStock,
      needs_restocking: needsRestocking,
      return_or_cancellation_count: returnCount,
    });
  }

  // Sort by revenue descending
  return metrics.sort((a, b) => b.revenue - a.revenue);
}

export async function getLowStockAlerts(): Promise<LowStockAlert[]> {
  const settings = await getBusinessSettings();
  const materials = await getMaterials();
  const products = await getProducts({ admin: true });

  const alerts: LowStockAlert[] = [];

  // 1. Material Filament Checks
  for (const mat of materials) {
    const currentGrams = Number(mat.current_stock_grams) || 0;
    const threshold =
      Number((mat as any).low_stock_threshold || (mat as any).min_stock_threshold_grams) ||
      settings.low_filament_threshold_grams;

    if (currentGrams <= 0) {
      alerts.push({
        id: `alert-mat-${mat.id}`,
        type: "empty_spool",
        target_id: mat.id,
        target_name: `${mat.brand} ${mat.name} (${mat.color || mat.type})`,
        current_level: currentGrams,
        threshold,
        unit: "grams",
        severity: "critical",
        status: "active",
        created_at: new Date().toISOString(),
      });
    } else if (currentGrams <= threshold) {
      alerts.push({
        id: `alert-mat-${mat.id}`,
        type: "low_filament",
        target_id: mat.id,
        target_name: `${mat.brand} ${mat.name} (${mat.color || mat.type})`,
        current_level: currentGrams,
        threshold,
        unit: "grams",
        severity: "warning",
        status: "active",
        created_at: new Date().toISOString(),
      });
    }
  }

  // 2. Ready-Made Product Checks
  for (const p of products) {
    if (p.is_deleted) continue;
    const stock = Number(p.stock_quantity) || 0;
    const threshold = settings.low_product_stock_threshold;

    if (stock <= 0) {
      alerts.push({
        id: `alert-prod-${p.id}`,
        type: "low_product_stock",
        target_id: p.id,
        target_name: p.name,
        current_level: stock,
        threshold,
        unit: "units",
        severity: "critical",
        status: "active",
        created_at: new Date().toISOString(),
      });
    } else if (stock <= threshold) {
      alerts.push({
        id: `alert-prod-${p.id}`,
        type: "low_product_stock",
        target_id: p.id,
        target_name: p.name,
        current_level: stock,
        threshold,
        unit: "units",
        severity: "warning",
        status: "active",
        created_at: new Date().toISOString(),
      });
    }
  }

  return alerts;
}
