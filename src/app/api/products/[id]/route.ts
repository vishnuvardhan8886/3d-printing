import { NextRequest, NextResponse } from "next/server";
import { apiError } from "@/lib/apiError";
import { getProductByIdOrSlug, updateProduct, deleteProduct, duplicateProduct } from "@/lib/productsStore";
import { checkIsAdmin } from "@/lib/auth";

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { searchParams } = new URL(request.url);
    const requestedAdmin = searchParams.get("admin") === "true";
    const isAdmin = requestedAdmin ? await checkIsAdmin(request) : false;

    const product = await getProductByIdOrSlug(params.id, isAdmin);

    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    return NextResponse.json({ product });
  } catch (err: any) {
    return apiError(err);
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const isAdmin = await checkIsAdmin(request);
    if (!isAdmin) {
      return NextResponse.json({ error: "Unauthorized: Admin privileges required." }, { status: 403 });
    }

    const body = await request.json();

    // Check if duplicate action requested
    if (body.action === "duplicate") {
      const duplicated = await duplicateProduct(params.id);
      if (!duplicated) {
        return NextResponse.json({ error: "Product to duplicate not found" }, { status: 404 });
      }
      return NextResponse.json({ product: duplicated, message: "Product duplicated successfully" }, { status: 201 });
    }

    const updated = await updateProduct(params.id, body);

    if (!updated) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    return NextResponse.json({ product: updated });
  } catch (err: any) {
    if (err.message?.includes("Cannot publish product until all 6 approval checklist items")) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    return apiError(err);
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const isAdmin = await checkIsAdmin(request);
    if (!isAdmin) {
      return NextResponse.json({ error: "Unauthorized: Admin privileges required." }, { status: 403 });
    }

    const success = await deleteProduct(params.id);

    if (!success) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    return NextResponse.json({
      message: "Product safely removed from catalog (historical records preserved).",
    });
  } catch (err: any) {
    return apiError(err);
  }
}
