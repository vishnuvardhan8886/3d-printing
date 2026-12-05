import { NextRequest, NextResponse } from "next/server";
import { apiError } from "@/lib/apiError";
import { calculateDynamicQuotation, QuotationCalculationInput } from "@/lib/quotationCostEngine";
import { checkIsAdmin } from "@/lib/adminAuth";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    if (!body.materialType) {
      return NextResponse.json(
        { success: false, error: "materialType is required (e.g. 'PLA', 'PETG', 'ABS')" },
        { status: 400 }
      );
    }

    if (body.grams === undefined || Number(body.grams) <= 0) {
      return NextResponse.json(
        { success: false, error: "grams must be a positive number" },
        { status: 400 }
      );
    }

    const input: QuotationCalculationInput = {
      materialType: body.materialType,
      grams: Number(body.grams),
      wastagePercent: body.wastagePercent !== undefined ? Number(body.wastagePercent) : undefined,
      printTimeHours: body.printTimeHours ? Number(body.printTimeHours) : 0,
      electricityCost: body.electricityCost ? Number(body.electricityCost) : 0,
      machineCost: body.machineCost ? Number(body.machineCost) : 0,
      labourCost: body.labourCost ? Number(body.labourCost) : 0,
      finishingCost: body.finishingCost ? Number(body.finishingCost) : 0,
      packagingCost: body.packagingCost ? Number(body.packagingCost) : 0,
      otherExpenses: body.otherExpenses ? Number(body.otherExpenses) : 0,
      profitMarkupPercent: body.profitMarkupPercent !== undefined ? Number(body.profitMarkupPercent) : undefined,
      deliveryFee: body.deliveryFee ? Number(body.deliveryFee) : 0,
      advancePercentage: body.advancePercentage !== undefined ? Number(body.advancePercentage) : undefined,
      manualOverridePrice: body.manualOverridePrice !== undefined && body.manualOverridePrice !== null ? Number(body.manualOverridePrice) : null,
      quantity: body.quantity ? Number(body.quantity) : 1,
      customerName: body.customerName,
      customerEmail: body.customerEmail,
      modelName: body.modelName,
      quoteId: body.quoteId,
      saveSnapshot: Boolean(body.saveSnapshot),
    };

    const quoteResult = await calculateDynamicQuotation(input);

    // If caller is not an authenticated admin, return only customer-safe fields
    const isAdmin = await checkIsAdmin(req);
    const forCustomer = req.headers.get("x-customer-view") === "true";

    if (!isAdmin || forCustomer) {
      return NextResponse.json({
        success: true,
        quote: quoteResult.customerView,
      });
    }

    // Default admin response with both breakdowns
    return NextResponse.json({
      success: true,
      quote: quoteResult.adminBreakdown,
      customer_preview: quoteResult.customerView,
    });
  } catch (error: any) {
    console.error("POST /api/quotations/calculate error:", error);
    return apiError(error);
  }
}

