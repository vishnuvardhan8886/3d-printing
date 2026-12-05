import { NextRequest, NextResponse } from "next/server";
import { apiError } from "@/lib/apiError";
import { createAdminClient } from "@/lib/supabase/admin";
import { checkIsAdmin } from "@/lib/auth";

export async function GET() {
  try {
    const supabase = createAdminClient();
    const { data: settings, error } = await supabase
      .from("pricing_settings")
      .select("*")
      .order("setting_key");

    if (error || !settings || settings.length === 0) {
      // Default fallback studio parameters
      const defaults = [
        { setting_key: "electricity_rate_per_kwh", setting_name: "Electricity Tariff Rate", value: 9.5, unit: "₹/kWh" },
        { setting_key: "printer_power_consumption_kw", setting_name: "Average 3D Printer Power", value: 0.15, unit: "kW" },
        { setting_key: "machine_depreciation_per_hour", setting_name: "Machine Depreciation & Maintenance", value: 25.0, unit: "₹/hour" },
        { setting_key: "labour_rate_per_hour", setting_name: "Technician Handling & Slicing", value: 150.0, unit: "₹/hour" },
        { setting_key: "default_finishing_fee", setting_name: "Base Finishing & Support Removal", value: 25.0, unit: "₹/job" },
        { setting_key: "default_packaging_fee", setting_name: "Eco-Packaging & Box Cost", value: 35.0, unit: "₹/order" },
        { setting_key: "default_wastage_percent", setting_name: "Material Purge & Support Wastage", value: 6.0, unit: "%" },
        { setting_key: "default_profit_markup_percent", setting_name: "Default Studio Profit Markup", value: 40.0, unit: "%" },
      ];
      return NextResponse.json({ settings: defaults });
    }

    return NextResponse.json({ settings });
  } catch (err: any) {
    return apiError(err);
  }
}

export async function PUT(request: NextRequest) {
  try {
    const isAdmin = await checkIsAdmin(request);
    if (!isAdmin) {
      return NextResponse.json({ error: "Unauthorized: Admin privileges required." }, { status: 403 });
    }

    const body = await request.json();
    const { settings } = body; // Array of { setting_key, value }

    if (!Array.isArray(settings)) {
      return NextResponse.json({ error: "Invalid settings payload" }, { status: 400 });
    }

    const supabase = createAdminClient();
    for (const item of settings) {
      await supabase
        .from("pricing_settings")
        .update({ value: Number(item.value), updated_at: new Date().toISOString() })
        .eq("setting_key", item.setting_key);
    }

    return NextResponse.json({ success: true, message: "Settings updated successfully" });
  } catch (err: any) {
    return apiError(err);
  }
}

