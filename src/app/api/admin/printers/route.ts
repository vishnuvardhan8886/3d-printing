import { NextRequest, NextResponse } from "next/server";
import { apiError } from "@/lib/apiError";
import { checkIsAdmin } from "@/lib/auth";
import { getPrinters, createPrinter } from "@/lib/productionStore";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  if (!(await checkIsAdmin(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const printers = await getPrinters();
    return NextResponse.json({
      success: true,
      count: printers.length,
      printers,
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
    if (!body.name || !body.model) {
      return NextResponse.json(
        { success: false, error: "Printer name and model are required." },
        { status: 400 }
      );
    }

    const printer = await createPrinter(body);
    return NextResponse.json(
      { success: true, message: "Printer added successfully", printer },
      { status: 201 }
    );
  } catch (err: any) {
    return apiError(err, 400);
  }
}

