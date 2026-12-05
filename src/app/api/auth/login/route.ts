import { NextRequest, NextResponse } from "next/server";
import { apiError } from "@/lib/apiError";
import { loginCustomer } from "@/lib/customerAuth";
import { checkRateLimit } from "@/lib/rateLimit";
import { SignJWT } from "jose";

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get("x-forwarded-for") || "local_client";
    const rl = checkRateLimit(`login_${ip}`, {
      windowMs: 15 * 60 * 1000, // 15 mins
      maxRequests: 10,
    });

    if (!rl.allowed) {
      return NextResponse.json(
        {
          success: false,
          error: "Too many login attempts. Please wait 15 minutes before trying again.",
        },
        {
          status: 429,
          headers: {
            "Retry-After": String(Math.ceil(rl.resetMs / 1000)),
          },
        }
      );
    }

    const body = await req.json();

    if (!body.email || !body.password) {
      return NextResponse.json(
        { success: false, error: "Email and password are required." },
        { status: 400 }
      );
    }

    const { user, token } = await loginCustomer({
      email: body.email,
      password: body.password,
    });

    let adminToken: string | undefined;
    if (user.role === "admin" && process.env.ADMIN_JWT_SECRET) {
      const secretKey = new TextEncoder().encode(process.env.ADMIN_JWT_SECRET);
      adminToken = await new SignJWT({
        sub: user.id,
        email: user.email,
        role: "admin",
      })
        .setProtectedHeader({ alg: "HS256" })
        .setIssuedAt()
        .setExpirationTime("24h")
        .sign(secretKey);
    }

    const response = NextResponse.json({
      success: true,
      user,
      token,
      ...(adminToken ? { adminToken } : {}),
      message: "Login successful.",
    });

    // TODO(security): add explicit CSRF token for cookie-authenticated mutations
    response.cookies.set("customer_token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 30 * 24 * 3600,
      path: "/",
    });

    if (adminToken) {
      response.cookies.set("admin_session", adminToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: 24 * 3600,
        path: "/",
      });
    }

    return response;
  } catch (err: any) {
    console.error("POST /api/auth/login error:", err);
    return apiError(err, 401);
  }
}

