import { NextRequest, NextResponse } from "next/server";
import { apiError } from "@/lib/apiError";
import { checkIsAdmin } from "@/lib/auth";
import { getJobCardById, updateJobCardSlicerParams } from "@/lib/productionStore";

export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  if (!(await checkIsAdmin(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const job = await getJobCardById(params.id);
    if (!job) {
      return NextResponse.json(
        { success: false, error: "Job card not found" },
        { status: 404 }
      );
    }
    return NextResponse.json({ success: true, job });
  } catch (err: any) {
    return apiError(err);
  }
}

export async function PUT(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  if (!(await checkIsAdmin(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const body = await req.json();
    const updated = await updateJobCardSlicerParams(params.id, body);
    return NextResponse.json({
      success: true,
      message: "Job card parameters updated",
      job: updated,
    });
  } catch (err: any) {
    return apiError(err, 400);
  }
}

