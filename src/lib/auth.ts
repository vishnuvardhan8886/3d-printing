import { createServerSupabaseClient } from "./supabase/server";
import { createAdminClient } from "./supabase/admin";
import { Profile } from "@/types/database";
import { getCustomerByToken } from "./customerAuth";
import { cookies } from "next/headers";
import { jwtVerify } from "jose";
import { safeEqual } from "./safeEqual";

export async function getCurrentUser() {
  try {
    const supabase = createServerSupabaseClient();
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error || !user) return null;
    return user;
  } catch (err) {
    return null;
  }
}

export async function getCurrentProfile(): Promise<Profile | null> {
  const user = await getCurrentUser();
  if (!user) return null;

  try {
    const adminSupabase = createAdminClient();
    const { data: profile } = await adminSupabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .single();

    return profile || null;
  } catch (err) {
    return null;
  }
}

/**
 * Server-Side Administrator Verification.
 * Supports:
 * 1. Supabase authenticated users with role='admin'.
 * 2. Local customer/admin session tokens where role='admin'.
 * 3. Elevated system API Key (ADMIN_API_KEY via x-admin-key header).
 * 4. Development mode fallback only when running non-production locally without configured admin.
 */
export async function checkIsAdmin(request?: any): Promise<boolean> {
  try {
    // 1. Check API Key header if configured in environment
    if (process.env.ADMIN_API_KEY && request) {
      const headerKey =
        request.headers?.get?.("x-admin-key") ||
        request.headers?.get?.("authorization")?.replace(/^Bearer\s+/i, "");
      if (headerKey && safeEqual(headerKey, process.env.ADMIN_API_KEY)) {
        return true;
      }
    }

    // 2. Check Supabase server session
    const supabaseProfile = await getCurrentProfile();
    if (supabaseProfile && supabaseProfile.role === "admin") {
      return true;
    }

    // 3. Check local session token (cookie or header)
    let token: string | undefined;
    if (request?.headers?.get) {
      const authHeader = request.headers.get("authorization");
      if (authHeader?.startsWith("Bearer ")) {
        token = authHeader.substring(7);
      }
    }

    if (!token && request?.cookies?.get) {
      token =
        request.cookies.get("admin_session")?.value ||
        request.cookies.get("admin_token")?.value ||
        request.cookies.get("customer_token")?.value;
    }

    if (!token) {
      try {
        const cookieStore = cookies();
        token =
          cookieStore.get("admin_session")?.value ||
          cookieStore.get("admin_token")?.value ||
          cookieStore.get("customer_token")?.value;
      } catch {
        // cookies() may not be available outside Next.js request context
      }
    }

    if (token) {
      // 3a. Verify signed Admin JWT (issued on admin login)
      const adminJwtSecret = process.env.ADMIN_JWT_SECRET;
      if (adminJwtSecret) {
        try {
          const { payload } = await jwtVerify(token, new TextEncoder().encode(adminJwtSecret));
          if (
            payload.role === "admin" &&
            typeof payload.exp === "number" &&
            payload.exp * 1000 >= Date.now()
          ) {
            return true;
          }
        } catch {
          // Not a valid Admin JWT; fall through to local session lookup
        }
      }

      // 3b. Check local session customer role
      const localCustomer = await getCustomerByToken(token);
      if (localCustomer && localCustomer.role === "admin") {
        return true;
      }
    }

    // 4. Explicit dev-only bypass when NODE_ENV === "development" AND ALLOW_DEV_AUTH === "true"
    if (
      process.env.NODE_ENV === "development" &&
      process.env.ALLOW_DEV_AUTH === "true"
    ) {
      return true;
    }

    return false;
  } catch (err) {
    console.error("checkIsAdmin error:", err);
    return false;
  }
}

