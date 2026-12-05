import { NextRequest, NextResponse } from "next/server";
import { apiError } from "@/lib/apiError";
import { registerCustomer } from "@/lib/customerAuth";
import { checkRateLimit } from "@/lib/rateLimit";
import { sendNotification } from "@/lib/notifications";

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get("x-forwarded-for") || "local_client";
    const rl = checkRateLimit(`register_${ip}`, {
      windowMs: 60 * 60 * 1000, // 1 hour
      maxRequests: 15,
    });

    if (!rl.allowed) {
      return NextResponse.json(
        {
          success: false,
          error: "Too many registration attempts. Please try again later.",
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

    if (!body.email || !body.password || !body.full_name) {
      return NextResponse.json(
        { success: false, error: "Email, password and full name are required." },
        { status: 400 }
      );
    }

    if (body.password.length < 6) {
      return NextResponse.json(
        { success: false, error: "Password must be at least 6 characters." },
        { status: 400 }
      );
    }

    const { user, token } = await registerCustomer({
      email: body.email,
      password: body.password,
      full_name: body.full_name,
      phone: body.phone,
    });

    // Send welcome notification (non-blocking)
    sendNotification({
      event: "customer_registration",
      recipientEmail: body.email,
      recipientName: body.full_name,
    }).catch((err) => console.error("Registration email dispatch error:", err));

    const response = NextResponse.json({
      success: true,
      user,
      token,
      message: "Customer account created successfully.",
    });

    // TODO(security): add explicit CSRF token for cookie-authenticated mutations
    response.cookies.set("customer_token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 30 * 24 * 3600,
      path: "/",
    });

    return response;
  } catch (err: any) {
    console.error("POST /api/auth/register error:", err);
    return apiError(err, 400);
  }
}

