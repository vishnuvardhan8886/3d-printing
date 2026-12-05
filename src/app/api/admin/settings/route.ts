import { NextRequest, NextResponse } from "next/server";
import { apiError } from "@/lib/apiError";
import { getBusinessSettings, updateBusinessSettings } from "@/lib/settingsStore";
import { checkIsAdmin } from "@/lib/auth";

export async function GET(req: NextRequest) {
  try {
    if (!(await checkIsAdmin(req))) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const settings = await getBusinessSettings();
    return NextResponse.json({ success: true, settings });
  } catch (err: any) {
    return apiError(err);
  }
}

// TODO(security): add zod schema allowlist for PUT body
export async function PUT(req: NextRequest) {
  try {
    if (!(await checkIsAdmin(req))) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const updated = await updateBusinessSettings(body);

    return NextResponse.json({ success: true, settings: updated });
  } catch (err: any) {
    return apiError(err, 400);
  }
}

