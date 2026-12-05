import { NextRequest, NextResponse } from "next/server";
import { apiError } from "@/lib/apiError";
import { checkIsAdmin } from "@/lib/auth";
import { getPrinterMaintenanceHistory, recordPrinterMaintenance } from "@/lib/productionStore";

export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  if (!(await checkIsAdmin(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const history = await getPrinterMaintenanceHistory(params.id);
    return NextResponse.json({
      success: true,
      printerId: params.id,
      count: history.length,
      history,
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
    const { type, notes, technician_name } = body;

    if (!type || !notes || !technician_name) {
      return NextResponse.json(
        { success: false, error: "Type, notes and technician_name are required." },
        { status: 400 }
      );
    }

    const entry = await recordPrinterMaintenance(params.id, {
      type,
      notes,
      technician_name,
    });

    return NextResponse.json(
      { success: true, message: "Maintenance log recorded", entry },
      { status: 201 }
    );
  } catch (err: any) {
    return apiError(err, 400);
  }
}

