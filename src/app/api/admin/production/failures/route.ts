import { NextRequest, NextResponse } from "next/server";
import { apiError } from "@/lib/apiError";
import { checkIsAdmin } from "@/lib/auth";
import { recordFailedPrint, getFailedPrints } from "@/lib/productionStore";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  if (!(await checkIsAdmin(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const { searchParams } = new URL(req.url);
    const orderNumber = searchParams.get("orderNumber") || undefined;
    const materialType = searchParams.get("materialType") || undefined;

    const failures = await getFailedPrints({ orderNumber, materialType });
    return NextResponse.json({
      success: true,
      count: failures.length,
      failures,
    });
  } catch (err: any) {
    return apiError(err);
  }
}

export async function POST(req: NextRequest) {
  if (!(await checkIsAdmin(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const body = await req.json();
    const {
      orderNumber,
      jobCardId,
      printerId,
      printerName,
      materialType,
      materialId,
      wastedGrams,
      failureReason,
      staffNotes,
      reprintRequired,
      createdBy,
    } = body;

    if (!orderNumber || !materialType || !wastedGrams || !failureReason) {
      return NextResponse.json(
        {
          success: false,
          error: "orderNumber, materialType, wastedGrams, and failureReason are required.",
        },
        { status: 400 }
      );
    }

    const failure = await recordFailedPrint({
      orderNumber,
      jobCardId,
      printerId,
      printerName,
      materialType,
      materialId,
      wastedGrams: Number(wastedGrams),
      failureReason,
      staffNotes,
      reprintRequired,
      createdBy: createdBy || "Staff Member",
    });

    return NextResponse.json(
      {
        success: true,
        message: "Failed print & wastage recorded. Scrap inventory updated.",
        failure,
      },
      { status: 201 }
    );
  } catch (err: any) {
    return apiError(err, 400);
  }
}

