import { NextRequest, NextResponse } from "next/server";
import { checkIsAdmin } from "@/lib/auth";
import { GET as healthGet } from "../system/health/route";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  if (!(await checkIsAdmin(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return healthGet(req);
}
