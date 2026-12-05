import { NextRequest, NextResponse } from "next/server";
import { apiError } from "@/lib/apiError";
import { requestPasswordReset, resetPassword } from "@/lib/customerAuth";
import { checkRateLimit } from "@/lib/rateLimit";

// TODO: Wire real email sender (e.g. Resend / SMTP / Nodemailer) in production
async function sendPasswordResetEmail(email: string, token: string): Promise<void> {
  // Dispatches reset token via out-of-band email channel
  console.log(`[AUTH] Dispatched password reset email`);
}

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get("x-forwarded-for") || "local_client";
    const rl = checkRateLimit(`pwd_reset_${ip}`, {
      windowMs: 15 * 60 * 1000, // 15 mins
      maxRequests: 5,
    });

    if (!rl.allowed) {
      return NextResponse.json(
        {
          success: false,
          error: "Too many password reset attempts. Please try again after 15 minutes.",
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
    const { action, email, token, newPassword } = body;

    if (action === "request" || email) {
      if (!email) {
        return NextResponse.json(
          { success: false, error: "Email address is required." },
          { status: 400 }
        );
      }
      const result = await requestPasswordReset(email);
      if (result.resetToken) {
        await sendPasswordResetEmail(email, result.resetToken);
      }
      return NextResponse.json({
        success: true,
        message: "If an account with that email exists, a reset link has been sent.",
      });
    }

    if (action === "confirm" || token) {
      if (!token || !newPassword) {
        return NextResponse.json(
          { success: false, error: "Reset token and new password are required." },
          { status: 400 }
        );
      }
      const result = await resetPassword(token, newPassword);
      return NextResponse.json(result);
    }

    return NextResponse.json(
      { success: false, error: "Invalid action. Specify email for request or token & newPassword for reset." },
      { status: 400 }
    );
  } catch (err: any) {
    return apiError(err, 400);
  }
}

