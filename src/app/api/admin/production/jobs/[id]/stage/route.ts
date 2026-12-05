import { NextRequest, NextResponse } from "next/server";
import { apiError } from "@/lib/apiError";
import { checkIsAdmin } from "@/lib/auth";
import { updateJobCardStage } from "@/lib/productionStore";
import { ProductionStage } from "@/types/database";

export const dynamic = "force-dynamic";

export async function PUT(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  if (!(await checkIsAdmin(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const body = await req.json();
    const { stage, staffName, notes, estimatedCompletionAt, printerId } = body;

    if (!stage) {
      return NextResponse.json(
        { success: false, error: "Target stage is required." },
        { status: 400 }
      );
    }

    const updated = await updateJobCardStage(params.id, stage as ProductionStage, {
      staffName: staffName || "Production Staff",
      notes,
      estimatedCompletionAt,
      printerId,
    });

    return NextResponse.json({
      success: true,
      message: `Job transitioned to '${stage}' successfully`,
      job: updated,
    });
  } catch (err: any) {
    return apiError(err, 400);
  }
}

