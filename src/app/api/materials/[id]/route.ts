import { NextRequest, NextResponse } from "next/server";
import { apiError } from "@/lib/apiError";
import { getMaterialById, updateMaterial, deleteMaterial } from "@/lib/materialsStore";
import { checkIsAdmin } from "@/lib/auth";

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const material = await getMaterialById(params.id);

    if (!material) {
      return NextResponse.json({ error: "Material not found" }, { status: 404 });
    }

    return NextResponse.json({ material });
  } catch (err: any) {
    return apiError(err);
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    if (!(await checkIsAdmin(request))) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const updated = await updateMaterial(params.id, body);

    if (!updated) {
      return NextResponse.json({ error: "Material not found" }, { status: 404 });
    }

    return NextResponse.json({ material: updated });
  } catch (err: any) {
    return apiError(err);
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    if (!(await checkIsAdmin(request))) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const success = await deleteMaterial(params.id);

    if (!success) {
      return NextResponse.json({ error: "Material not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true, message: "Material deactivated successfully" });
  } catch (err: any) {
    return apiError(err);
  }
}
