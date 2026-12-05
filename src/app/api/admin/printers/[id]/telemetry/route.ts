import { NextRequest, NextResponse } from "next/server";
import { apiError } from "@/lib/apiError";
import { checkIsAdmin } from "@/lib/auth";
import { getPrinterById } from "@/lib/productionStore";
import { getPrinterTelemetry, PrinterProtocol } from "@/lib/printerIntegration";
import { getSimulatedPrinterById } from "@/lib/printerSimulator";

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  if (!(await checkIsAdmin(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const printer = await getPrinterById(params.id);
    if (!printer) {
      return NextResponse.json(
        { success: false, error: "Printer not found" },
        { status: 404 }
      );
    }

    const envKey = `PRINTER_${printer.id.replace(/-/g, "_").toUpperCase()}_URL`;
    const hasLiveUrl = Boolean(process.env[envKey]);

    // If no real hardware connection configured, use stateful simulator telemetry
    if (!hasLiveUrl) {
      const simulated = getSimulatedPrinterById(printer.id);
      if (simulated) {
        return NextResponse.json({
          success: true,
          printer: {
            id: printer.id,
            name: printer.name,
            model: printer.model,
            status:
              simulated.state === "printing"
                ? "printing"
                : simulated.state === "offline"
                ? "offline"
                : simulated.state === "failed"
                ? "maintenance"
                : "available",
          },
          telemetry: {
            printerId: printer.id,
            protocol: "manual_studio",
            connectionStatus: simulated.connection_state,
            isSimulated: true,
            state:
              simulated.state === "printing"
                ? "printing"
                : simulated.state === "offline"
                ? "offline"
                : simulated.state === "failed"
                ? "error"
                : "operational",
            extruderTempC: simulated.extruder_temp_c,
            extruderTargetTempC: simulated.extruder_target_temp_c,
            hotendTemp: simulated.extruder_temp_c,
            hotendTargetTemp: simulated.extruder_target_temp_c,
            bedTempC: simulated.bed_temp_c,
            bedTargetTempC: simulated.bed_target_temp_c,
            bedTemp: simulated.bed_temp_c,
            bedTargetTemp: simulated.bed_target_temp_c,
            progressPercent: simulated.progress_percent,
            currentJobName: simulated.current_job_name,
            timeRemainingSeconds: simulated.time_remaining_seconds,
            totalDurationSeconds:
              simulated.time_elapsed_seconds + simulated.time_remaining_seconds,
            layerCurrent: simulated.layer_current,
            layerTotal: simulated.layer_total,
            simulationBadge: "[HARDWARE SIMULATOR - PRE-PURCHASE WORKFLOW]",
            lastUpdated: simulated.last_updated,
          },
        });
      }
    }

    // Determine protocol based on printer model or configuration
    let protocol: PrinterProtocol = "manual_studio";
    if (printer.model.toLowerCase().includes("bambu")) {
      protocol = "bambu_lab";
    } else if (
      printer.model.toLowerCase().includes("klipper") ||
      printer.model.toLowerCase().includes("voron")
    ) {
      protocol = "moonraker";
    }

    const telemetry = await getPrinterTelemetry({
      printerId: printer.id,
      protocol,
      endpointUrl: process.env[envKey],
      apiKey: process.env[`PRINTER_${printer.id.replace(/-/g, "_").toUpperCase()}_KEY`],
    });

    return NextResponse.json({
      success: true,
      printer: {
        id: printer.id,
        name: printer.name,
        model: printer.model,
        status: printer.status,
      },
      telemetry,
    });
  } catch (err: any) {
    return apiError(err);
  }
}

