import { NextRequest, NextResponse } from "next/server";
import { apiError } from "@/lib/apiError";
import { calculateProductCost, CostCalculationInput } from "@/lib/pricingCalculator";
import { checkIsAdmin } from "@/lib/adminAuth";

export async function POST(request: NextRequest) {
  try {
    const body: CostCalculationInput = await request.json();

    const calculation = calculateProductCost(body);

    const isAdmin = await checkIsAdmin(request);
    if (!isAdmin) {
      return NextResponse.json({
        calculation: {
          totalMaterialGrams: calculation.totalMaterialGrams,
          unitPrice: calculation.unitPrice,
          suggestedSellingPrice: calculation.suggestedSellingPrice,
          totalBatchPrice: calculation.totalBatchPrice,
        },
      });
    }

    return NextResponse.json({ calculation });
  } catch (err: any) {
    return apiError(err);
  }
}

