import { checkIsAdmin, getCurrentProfile, getCurrentUser } from "./auth";
import { getCustomerByToken } from "./customerAuth";
import { jwtVerify } from "jose";
import { safeEqual } from "./safeEqual";

export { checkIsAdmin, getCurrentProfile, getCurrentUser };

/**
 * Verifies an administrative token from cookie or header.
 * Used by admin middleware and server-side layout guards.
 */
export async function verifyAdminToken(token?: string | null): Promise<boolean> {
  if (!token) return false;
  try {
    // 1. Verify signed Admin JWT
    const jwtSecret = process.env.ADMIN_JWT_SECRET;
    if (jwtSecret) {
      try {
        const secret = new TextEncoder().encode(jwtSecret);
        const { payload } = await jwtVerify(token, secret);
        if (payload.role !== "admin") return false;
        if (typeof payload.exp === "number" && payload.exp * 1000 < Date.now()) {
          return false;
        }
        return true;
      } catch {
        // Fall through to API key / local session checks
      }
    }

    // 2. Elevated admin API key check
    if (process.env.ADMIN_API_KEY && safeEqual(token, process.env.ADMIN_API_KEY)) {
      return true;
    }
    // 3. Check local session customer role
    const customer = await getCustomerByToken(token);
    if (customer && customer.role === "admin") {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}
