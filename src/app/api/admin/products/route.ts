import { NextRequest, NextResponse } from "next/server";
import { apiError } from "@/lib/apiError";
import { getProducts } from "@/lib/productsStore";
import { checkIsAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const isAdmin = await checkIsAdmin(req);
    if (!isAdmin) {
      return NextResponse.json({ success: false, error: "Unauthorized: Administrator privileges required." }, { status: 403 });
    }

    const products = await getProducts({ admin: true });
    return NextResponse.json({ success: true, products });
  } catch (err: any) {
    return apiError(err);
  }
}
