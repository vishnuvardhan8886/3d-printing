import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";

/**
 * ARCHITECTURAL DEPLOYMENT REQUIREMENT:
 * This in-memory token bucket rate limiter strictly requires a single-instance deployment
 * (e.g. single VPS container, Docker, single long-lived Node.js runtime, AWS ECS 1 task, Railway/Fly single instance).
 *
 * TODO: Replace this in-memory Map with @upstash/ratelimit + UPSTASH_REDIS_REST_URL/TOKEN
 * for distributed/serverless (Vercel) deployments.
 *
 * NOTE: Next.js 14.2.35 RSC advisories (GHSA-h25m-26qc-wcjf) require an upgrade to Next.js 15+;
 * tracked as an accepted risk with compensating edge controls until the Next 15 migration.
 */
interface RateBucket {
  tokens: number;
  lastRefill: number;
}
const rateLimitMap = new Map<string, RateBucket>();

// In-memory token bucket rate limiter for sensitive endpoints
function checkMiddlewareRateLimit(key: string, capacity: number, refillRatePerSec: number): boolean {
  const now = Date.now();
  let bucket = rateLimitMap.get(key);
  if (!bucket) {
    bucket = { tokens: capacity - 1, lastRefill: now };
    rateLimitMap.set(key, bucket);
    return true;
  }
  const elapsedSec = (now - bucket.lastRefill) / 1000;
  bucket.tokens = Math.min(capacity, bucket.tokens + elapsedSec * refillRatePerSec);
  bucket.lastRefill = now;
  if (bucket.tokens >= 1) {
    bucket.tokens -= 1;
    return true;
  }
  return false;
}

async function verifyAdminJwt(token: string | null | undefined): Promise<boolean> {
  if (!token) return false;
  const secret = process.env.ADMIN_JWT_SECRET;
  if (!secret) return false;

  try {
    const secretKey = new TextEncoder().encode(secret);
    const { payload } = await jwtVerify(token, secretKey);
    if (payload.role !== "admin") return false;
    if (typeof payload.exp !== "number" || payload.exp * 1000 < Date.now()) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Never redirect the login page itself to prevent infinite redirect loops
  if (pathname === "/admin/login" || pathname.startsWith("/admin/login/")) {
    return NextResponse.next();
  }

  const isApiAdmin =
    pathname.startsWith("/api/admin") ||
    pathname === "/api/materials/market-prices/refresh";
  const isAdminPage = pathname.startsWith("/admin");

  // 1. Admin authentication runs BEFORE rate limiting on admin paths
  if (isApiAdmin || isAdminPage) {
    const devBypass =
      process.env.NODE_ENV === "development" &&
      process.env.ALLOW_DEV_AUTH === "true";

    if (!devBypass) {
      const adminSession =
        req.cookies.get("admin_session")?.value ||
        req.cookies.get("admin_token")?.value;

      const authHeader = req.headers.get("authorization");
      const bearerToken = authHeader?.startsWith("Bearer ")
        ? authHeader.substring(7).trim()
        : null;

      const token = adminSession || bearerToken;
      const isValidAdmin = await verifyAdminJwt(token);

      if (!isValidAdmin) {
        if (isApiAdmin) {
          return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }
        const loginUrl = new URL("/admin/login", req.url);
        loginUrl.searchParams.set("redirect", pathname);
        return NextResponse.redirect(loginUrl, 307);
      }
    }
  }

  // 2. Rate Limiting for sensitive public API routes
  if (pathname.startsWith("/api/") && !isApiAdmin) {
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
    let limitRule: { capacity: number; refillRate: number } | null = null;

    if (pathname === "/api/auth/reset-password") {
      limitRule = { capacity: 5, refillRate: 5 / 900 }; // 5 per 15 min
    } else if (pathname === "/api/auth/login") {
      limitRule = { capacity: 10, refillRate: 10 / 900 }; // 10 per 15 min
    } else if (pathname === "/api/checkout/create-order") {
      limitRule = { capacity: 15, refillRate: 15 / 900 }; // 15 per 15 min
    } else if (pathname === "/api/requests" && req.method === "POST") {
      limitRule = { capacity: 5, refillRate: 5 / 60 }; // 5 per min (upload)
    } else if (/^\/api\/orders\/[^/]+\/invoice$/.test(pathname) && req.method === "GET") {
      limitRule = { capacity: 10, refillRate: 10 / 60 }; // 10 per min (PDF/invoice)
    } else if (pathname.startsWith("/api/orders/") && pathname.endsWith("/cancel")) {
      limitRule = { capacity: 10, refillRate: 10 / 900 }; // 10 per 15 min
    } else if (pathname.startsWith("/api/quotes/") && pathname.endsWith("/accept")) {
      limitRule = { capacity: 10, refillRate: 10 / 60 }; // 10 per min (order creation)
    } else if (pathname.startsWith("/api/quotes/") && pathname.endsWith("/reject")) {
      limitRule = { capacity: 10, refillRate: 10 / 60 }; // 10 per min
    } else if (pathname === "/api/support/tickets" && req.method === "POST") {
      limitRule = { capacity: 10, refillRate: 10 / 900 }; // 10 per 15 min
    }

    if (limitRule) {
      const allowed = checkMiddlewareRateLimit(
        `${pathname}_${ip}`,
        limitRule.capacity,
        limitRule.refillRate
      );
      if (!allowed) {
        return NextResponse.json(
          { success: false, error: "Too many requests. Please slow down and try again later." },
          { status: 429, headers: { "Retry-After": "60" } }
        );
      }
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/api/:path*"],
};
