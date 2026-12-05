import { NextRequest, NextResponse } from "next/server";
import { apiError } from "@/lib/apiError";
import { checkIsAdmin } from "@/lib/auth";
import { getPrinterById, updatePrinter, deletePrinter } from "@/lib/productionStore";

export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  if (!(await checkIsAdmin(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const printer = await getPrinterById(params.id);
    if (!printer) {
      return NextResponse.json(
        { success: false, error: "Printer not found" },
        { status: 404 }
      );
    }
    return NextResponse.json({ success: true, printer });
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
    const updated = await updatePrinter(params.id, body);
    return NextResponse.json({
      success: true,
      message: "Printer updated successfully",
      printer: updated,
    });
  } catch (err: any) {
    return apiError(err, 400);
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  if (!(await checkIsAdmin(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const success = await deletePrinter(params.id);
    if (!success) {
      return NextResponse.json(
        { success: false, error: "Printer not found or cannot be deleted" },
        { status: 404 }
      );
    }
    return NextResponse.json({ success: true, message: "Printer deleted successfully" });
  } catch (err: any) {
    return apiError(err, 400);
  }
}

