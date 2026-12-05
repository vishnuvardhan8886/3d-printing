import { NextRequest, NextResponse } from "next/server";
import { apiError } from "@/lib/apiError";
import { checkIsAdmin } from "@/lib/auth";
import { getJobCards, createJobCard } from "@/lib/productionStore";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  if (!(await checkIsAdmin(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const { searchParams } = new URL(req.url);
    const stage = searchParams.get("stage") || undefined;
    const printerId = searchParams.get("printerId") || undefined;
    const orderNumber = searchParams.get("orderNumber") || undefined;
    const search = searchParams.get("search") || undefined;
    const delayedOnly = searchParams.get("delayed") === "true";

    const jobs = await getJobCards({
      stage,
      printerId,
      orderNumber,
      search,
      delayedOnly,
    });

    return NextResponse.json({
      success: true,
      count: jobs.length,
      jobs,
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

    if (!body.orderNumber || !body.customerName || !body.modelName || !body.materialType) {
      return NextResponse.json(
        {
          success: false,
          error: "orderNumber, customerName, modelName, and materialType are required to create a job card.",
        },
        { status: 400 }
      );
    }

    const job = await createJobCard(body);
    return NextResponse.json(
      { success: true, message: "Job card created successfully", job },
      { status: 201 }
    );
  } catch (err: any) {
    return apiError(err, 400);
  }
}

