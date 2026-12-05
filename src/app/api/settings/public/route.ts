import { NextResponse } from "next/server";
import { getBusinessSettings } from "@/lib/settingsStore";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const s = await getBusinessSettings();
    return NextResponse.json({
      success: true,
      whatsapp_number: s.whatsapp_number ?? null,
      site_url: (s as any).site_url ?? null,
    });
  } catch {
    return NextResponse.json({ success: false }, { status: 500 });
  }
}
