import { NextRequest, NextResponse } from "next/server";
import { apiError } from "@/lib/apiError";
import {
  readSimulatedPrinters,
  readSimulatedHistory,
  setPrinterSimulatedState,
  triggerSimulatedFailure,
  updateSimulatedProgress,
  resetSimulatorToBaseline,
  SimulatedPrinterState,
  SimulatedFailureMode,
} from "@/lib/printerSimulator";
import { checkIsAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    if (!(await checkIsAdmin(req))) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const printers = readSimulatedPrinters();
    const history = readSimulatedHistory();

    return NextResponse.json({
      success: true,
      simulation_active: true,
      disclaimer: "Workshop 3D printer hardware simulation active. No physical hardware connected.",
      printers,
      history,
      supported_failure_modes: [
        { mode: "bed_detachment", label: "Bed Detachment / Spaghetti Detection" },
        { mode: "filament_runout", label: "Filament Runout Sensor" },
        { mode: "layer_shift", label: "X/Y Stepper Motor Layer Shift" },
        { mode: "nozzle_clog", label: "Extruder Blockage / Nozzle Clog" },
        { mode: "thermal_runaway", label: "Thermal Runaway Protection" },
      ],
      supported_states: ["idle", "printing", "paused", "completed", "failed", "offline"],
    });
  } catch (err: any) {
    return apiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    if (!(await checkIsAdmin(req))) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { action, printerId } = body;

    if (action === "reset") {
      const resetPrinters = resetSimulatorToBaseline();
      return NextResponse.json({
        success: true,
        message: "Workshop simulator reset to baseline pre-purchase configuration.",
        printers: resetPrinters,
      });
    }

    if (!printerId) {
      return NextResponse.json(
        { success: false, error: "printerId is required for this action." },
        { status: 400 }
      );
    }

    if (action === "set_state") {
      const { state } = body;
      const updated = await setPrinterSimulatedState(printerId, state as SimulatedPrinterState);
      if (!updated) {
        return NextResponse.json({ success: false, error: "Printer not found" }, { status: 404 });
      }
      return NextResponse.json({
        success: true,
        message: `Printer '${updated.printer_name}' state transitioned to '${state}'.`,
        printer: updated,
      });
    }

    if (action === "simulate_failure") {
      const { mode, customReason } = body;
      const result = await triggerSimulatedFailure(printerId, mode as SimulatedFailureMode, customReason);
      if (!result) {
        return NextResponse.json({ success: false, error: "Printer not found" }, { status: 404 });
      }
      return NextResponse.json({
        success: true,
        message: `Simulated print failure '${mode}' recorded for '${result.printer.printer_name}'.`,
        printer: result.printer,
        failureLog: result.failureLog,
      });
    }

    if (action === "update_progress") {
      const { progressPercent } = body;
      const updated = updateSimulatedProgress(printerId, Number(progressPercent));
      if (!updated) {
        return NextResponse.json({ success: false, error: "Printer not found" }, { status: 404 });
      }
      return NextResponse.json({
        success: true,
        message: `Updated progress to ${updated.progress_percent}% for '${updated.printer_name}'.`,
        printer: updated,
      });
    }

    return NextResponse.json(
      { success: false, error: `Unsupported simulation action: '${action}'.` },
      { status: 400 }
    );
  } catch (err: any) {
    return apiError(err);
  }
}
