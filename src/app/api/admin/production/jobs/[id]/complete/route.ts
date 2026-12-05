import { NextRequest, NextResponse } from "next/server";
import { apiError } from "@/lib/apiError";
import { checkIsAdmin } from "@/lib/auth";
import { completeJobCard } from "@/lib/productionStore";

export const dynamic = "force-dynamic";

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  if (!(await checkIsAdmin(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const body = await req.json();
    const { actualMaterialGrams, actualPrintTimeHours, staffName, notes } = body;

    if (!actualMaterialGrams || Number(actualMaterialGrams) <= 0) {
      return NextResponse.json(
        {
          success: false,
          error: "Actual confirmed material consumption in grams is required.",
        },
        { status: 400 }
      );
    }

    const result = await completeJobCard(params.id, {
      actualMaterialGrams: Number(actualMaterialGrams),
      actualPrintTimeHours: Number(actualPrintTimeHours) || 0,
      staffName: staffName || "Production Staff",
      notes,
    });

    return NextResponse.json({
      success: true,
      message: "Job card marked completed. Actual material stock deducted.",
      jobCard: result.jobCard,
      materialDeductedGrams: result.materialDeducted,
    });
  } catch (err: any) {
    return apiError(err, 400);
  }
}

