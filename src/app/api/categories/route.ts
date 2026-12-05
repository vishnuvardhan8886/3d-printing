import { NextRequest, NextResponse } from "next/server";
import { apiError } from "@/lib/apiError";
import { getCategories, createCategory } from "@/lib/categoriesStore";
import { checkIsAdmin } from "@/lib/auth";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const includeInactive = searchParams.get("all") === "true";

    const categories = await getCategories(includeInactive);
    return NextResponse.json({ categories });
  } catch (err: any) {
    return apiError(err);
  }
}

export async function POST(request: NextRequest) {
  try {
    const isAdmin = await checkIsAdmin(request);
    if (!isAdmin) {
      return NextResponse.json({ error: "Unauthorized: Admin privileges required." }, { status: 403 });
    }

    const body = await request.json();
    const { name, slug } = body;

    if (!name || !slug) {
      return NextResponse.json(
        { error: "Name and slug are required" },
        { status: 400 }
      );
    }

    const category = await createCategory(body);
    return NextResponse.json({ category }, { status: 201 });
  } catch (err: any) {
    return apiError(err);
  }
}
