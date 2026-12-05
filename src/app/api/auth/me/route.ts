import { NextRequest, NextResponse } from "next/server";
import { apiError } from "@/lib/apiError";
import { getCustomerByToken } from "@/lib/customerAuth";
import { getCurrentProfile } from "@/lib/auth";

export async function GET(req: NextRequest) {
  try {
    // 1. Check Bearer header or cookie
    const authHeader = req.headers.get("authorization");
    const cookieToken = req.cookies.get("customer_token")?.value;
    const token = authHeader?.startsWith("Bearer ") ? authHeader.substring(7) : cookieToken;

    if (token) {
      const customer = await getCustomerByToken(token);
      if (customer) {
        return NextResponse.json({ success: true, user: customer });
      }
    }

    // 2. Check Supabase server session
    const profile = await getCurrentProfile();
    if (profile) {
      return NextResponse.json({ success: true, user: profile });
    }

    return NextResponse.json(
      { success: false, error: "Not authenticated" },
      { status: 401 }
    );
  } catch (err: any) {
    return apiError(err);
  }
}

