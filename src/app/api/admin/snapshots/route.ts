import { NextRequest, NextResponse } from "next/server";
import { apiError } from "@/lib/apiError";
import { saveCostSnapshot, getCostSnapshot, getCostSnapshotsForEntity } from "@/lib/costSnapshot";
import { checkIsAdmin } from "@/lib/auth";

export async function GET(request: NextRequest) {
  try {
    if (!(await checkIsAdmin(request))) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const entityType = searchParams.get("type") as "order" | "quote" | "product" | null;
    const entityId = searchParams.get("id");

    if (!entityType || !entityId) {
      return NextResponse.json({ error: "Entity type and ID required" }, { status: 400 });
    }

    const snapshot = await getCostSnapshot(entityType, entityId);
    return NextResponse.json({ snapshot });
  } catch (err: any) {
    return apiError(err);
  }
}

export async function POST(request: NextRequest) {
  try {
    if (!(await checkIsAdmin(request))) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const snapshot = await saveCostSnapshot(body);

    return NextResponse.json({ snapshot }, { status: 201 });
  } catch (err: any) {
    return apiError(err);
  }
}

