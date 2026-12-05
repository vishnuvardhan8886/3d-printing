import { NextRequest, NextResponse } from "next/server";
import { apiError } from "@/lib/apiError";
import { checkIsAdmin } from "@/lib/auth";
import { recordQualityInspection, getInspectionsForJobCard, getJobCardById } from "@/lib/productionStore";

export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  if (!(await checkIsAdmin(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const inspections = await getInspectionsForJobCard(params.id);
    return NextResponse.json({
      success: true,
      jobCardId: params.id,
      count: inspections.length,
      inspections,
    });
  } catch (err: any) {
    return apiError(err);
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  if (!(await checkIsAdmin(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const body = await req.json();
    const { checklist, status, inspectorName, inspectionNotes, reworkInstructions } = body;

    if (!checklist || !status || !inspectorName) {
      return NextResponse.json(
        {
          success: false,
          error: "Checklist object, status ('passed' | 'failed' | 'rework_required'), and inspectorName are required.",
        },
        { status: 400 }
      );
    }

    const job = await getJobCardById(params.id);
    if (!job) {
      return NextResponse.json(
        { success: false, error: "Job card not found" },
        { status: 404 }
      );
    }

    const inspection = await recordQualityInspection({
      jobCardId: job.id,
      orderNumber: job.order_number,
      checklist,
      status,
      inspectorName,
      inspectionNotes,
      reworkInstructions,
    });

    return NextResponse.json({
      success: true,
      message: `Quality inspection recorded: ${status}`,
      inspection,
    });
  } catch (err: any) {
    return apiError(err, 400);
  }
}

