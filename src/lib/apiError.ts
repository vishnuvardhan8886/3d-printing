import { NextResponse } from "next/server";

// TODO(security): Add safeJson(req) + zod schema validation across API routes
export function apiError(err: unknown, status = 500) {
  console.error(err); // full detail server-side only
  const msg = status >= 500 ? "Internal server error" : "Request failed";
  return NextResponse.json({ success: false, error: msg }, { status });
}
