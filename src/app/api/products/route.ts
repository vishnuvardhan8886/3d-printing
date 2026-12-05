import { NextRequest, NextResponse } from "next/server";
import { apiError } from "@/lib/apiError";
import { getProducts, createProduct } from "@/lib/productsStore";
import { checkIsAdmin } from "@/lib/auth";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);

    const category = searchParams.get("category") || undefined;
    const search = searchParams.get("search") || undefined;
    const requestedAdmin = searchParams.get("admin") === "true";
    // Server-side authorization check: only verified admins can view draft/unapproved products and internal cost structures
    const isAdmin = requestedAdmin ? await checkIsAdmin(request) : false;
    const featured = searchParams.get("featured") === "true";
    const sort = searchParams.get("sort") || undefined;

    const products = await getProducts({
      admin: isAdmin,
      category,
      search,
      featured,
      sort,
    });

    return NextResponse.json({ products });
  } catch (err: any) {
    return apiError(err);
  }
}

export async function POST(request: NextRequest) {
  try {
    const isAdmin = await checkIsAdmin(request);
    if (!isAdmin) {
      return NextResponse.json(
        { error: "Unauthorized: Administrator privileges required to create products." },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { name, price, material } = body;

    if (!name || price === undefined || !material) {
      return NextResponse.json(
        { error: "Product name, selling price, and material are required." },
        { status: 400 }
      );
    }

    if (Number(price) < 0) {
      return NextResponse.json(
        { error: "Selling price cannot be negative." },
        { status: 400 }
      );
    }

    const product = await createProduct(body);

    return NextResponse.json({ product }, { status: 201 });
  } catch (err: any) {
    return apiError(err);
  }
}
