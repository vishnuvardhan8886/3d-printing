/**
 * VIFORGE 3D — Comprehensive 3D Printer Fleet Hardware Simulator
 * 
 * Provides interactive, stateful software simulation of all 3D printing hardware
 * prior to physical machine purchase.
 * 
 * CRITICAL RULE: Never report simulated printer data as real hardware telemetry.
 * All records strictly stamped with `is_simulated: true` and `simulation_badge`.
 */

import fs from "fs";
import path from "path";
import { recordFailedPrint } from "./productionStore";

export type SimulatedPrinterState = "idle" | "printing" | "paused" | "completed" | "failed" | "offline";

export type SimulatedFailureMode =
  | "bed_detachment"
  | "filament_runout"
  | "layer_shift"
  | "nozzle_clog"
  | "thermal_runaway";

export interface SimulatedPrinterRecord {
  printer_id: string;
  printer_name: string;
  model: string;
  state: SimulatedPrinterState;
  is_simulated: true;
  simulation_badge: string;
  connection_state: "online" | "offline";
  extruder_temp_c: number;
  extruder_target_temp_c: number;
  bed_temp_c: number;
  bed_target_temp_c: number;
  progress_percent: number;
  current_job_name: string | null;
  estimated_print_time_hours: number;
  time_elapsed_seconds: number;
  time_remaining_seconds: number;
  material_usage_grams_estimate: number;
  material_consumed_grams_estimate: number;
  layer_current: number;
  layer_total: number;
  active_failure: {
    mode: SimulatedFailureMode;
    reason: string;
    occurred_at_layer: number;
    timestamp: string;
  } | null;
  last_updated: string;
}

export interface SimulatedJobHistoryEntry {
  id: string;
  printer_id: string;
  printer_name: string;
  job_name: string;
  duration_seconds: number;
  material_grams: number;
  status: "completed" | "failed";
  failure_reason?: string | null;
  started_at: string;
  finished_at: string;
  is_simulated: true;
}

const DATA_DIR = path.join(process.cwd(), "src", "data");
const SIMULATION_FILE = path.join(DATA_DIR, "printer_simulation_state.json");
const HISTORY_FILE = path.join(DATA_DIR, "printer_simulated_history.json");

const SIMULATION_BADGE = "[HARDWARE SIMULATOR - PRE-PURCHASE WORKFLOW]";

function getBaselinePrinters(): SimulatedPrinterRecord[] {
  const now = new Date().toISOString();
  return [
    {
      printer_id: "prn-01",
      printer_name: "Bambu Lab X1-Carbon #1",
      model: "Bambu Lab X1-Carbon",
      state: "printing",
      is_simulated: true,
      simulation_badge: SIMULATION_BADGE,
      connection_state: "online",
      extruder_temp_c: 220,
      extruder_target_temp_c: 220,
      bed_temp_c: 60,
      bed_target_temp_c: 60,
      progress_percent: 68,
      current_job_name: "FR-JOB-MiniVase-SilkPLA.gcode",
      estimated_print_time_hours: 3.5,
      time_elapsed_seconds: 8568,
      time_remaining_seconds: 4032,
      material_usage_grams_estimate: 110,
      material_consumed_grams_estimate: 74.8,
      layer_current: 245,
      layer_total: 360,
      active_failure: null,
      last_updated: now,
    },
    {
      printer_id: "prn-02",
      printer_name: "Bambu Lab X1-Carbon #2",
      model: "Bambu Lab X1-Carbon",
      state: "idle",
      is_simulated: true,
      simulation_badge: SIMULATION_BADGE,
      connection_state: "online",
      extruder_temp_c: 24,
      extruder_target_temp_c: 0,
      bed_temp_c: 23,
      bed_target_temp_c: 0,
      progress_percent: 0,
      current_job_name: null,
      estimated_print_time_hours: 0,
      time_elapsed_seconds: 0,
      time_remaining_seconds: 0,
      material_usage_grams_estimate: 0,
      material_consumed_grams_estimate: 0,
      layer_current: 0,
      layer_total: 0,
      active_failure: null,
      last_updated: now,
    },
    {
      printer_id: "prn-03",
      printer_name: "Prusa MK4 #1",
      model: "Prusa MK4",
      state: "paused",
      is_simulated: true,
      simulation_badge: SIMULATION_BADGE,
      connection_state: "online",
      extruder_temp_c: 215,
      extruder_target_temp_c: 215,
      bed_temp_c: 60,
      bed_target_temp_c: 60,
      progress_percent: 42,
      current_job_name: "FR-JOB-PhoneStand-EcoPLA.gcode",
      estimated_print_time_hours: 2.8,
      time_elapsed_seconds: 4233,
      time_remaining_seconds: 5847,
      material_usage_grams_estimate: 88,
      material_consumed_grams_estimate: 36.96,
      layer_current: 126,
      layer_total: 300,
      active_failure: null,
      last_updated: now,
    },
    {
      printer_id: "prn-04",
      printer_name: "Creality K1 Max #1",
      model: "Creality K1 Max",
      state: "failed",
      is_simulated: true,
      simulation_badge: SIMULATION_BADGE,
      connection_state: "online",
      extruder_temp_c: 45,
      extruder_target_temp_c: 0,
      bed_temp_c: 35,
      bed_target_temp_c: 0,
      progress_percent: 14,
      current_job_name: "FR-JOB-DeskOrganizer-PETG.gcode",
      estimated_print_time_hours: 5.2,
      time_elapsed_seconds: 2620,
      time_remaining_seconds: 16100,
      material_usage_grams_estimate: 210,
      material_consumed_grams_estimate: 29.4,
      layer_current: 42,
      layer_total: 300,
      active_failure: {
        mode: "bed_detachment",
        reason: "First layer detachment / Spaghetti detected by AI camera at layer 42",
        occurred_at_layer: 42,
        timestamp: new Date(Date.now() - 3600000).toISOString(),
      },
      last_updated: now,
    },
    {
      printer_id: "prn-05",
      printer_name: "Elegoo Saturn 4 Ultra #1",
      model: "Saturn 4 Ultra (Resin MSLA)",
      state: "offline",
      is_simulated: true,
      simulation_badge: SIMULATION_BADGE,
      connection_state: "offline",
      extruder_temp_c: 0,
      extruder_target_temp_c: 0,
      bed_temp_c: 0,
      bed_target_temp_c: 0,
      progress_percent: 0,
      current_job_name: null,
      estimated_print_time_hours: 0,
      time_elapsed_seconds: 0,
      time_remaining_seconds: 0,
      material_usage_grams_estimate: 0,
      material_consumed_grams_estimate: 0,
      layer_current: 0,
      layer_total: 0,
      active_failure: null,
      last_updated: now,
    },
  ];
}

function getBaselineHistory(): SimulatedJobHistoryEntry[] {
  const now = Date.now();
  return [
    {
      id: "sim-hist-001",
      printer_id: "prn-01",
      printer_name: "Bambu Lab X1-Carbon #1",
      job_name: "FR-JOB-SpiralVase-001.gcode",
      duration_seconds: 12600,
      material_grams: 110,
      status: "completed",
      started_at: new Date(now - 172800000).toISOString(),
      finished_at: new Date(now - 159800000).toISOString(),
      is_simulated: true,
    },
    {
      id: "sim-hist-002",
      printer_id: "prn-03",
      printer_name: "Prusa MK4 #1",
      job_name: "FR-JOB-PenHolder-002.gcode",
      duration_seconds: 14400,
      material_grams: 95,
      status: "completed",
      started_at: new Date(now - 86400000).toISOString(),
      finished_at: new Date(now - 72000000).toISOString(),
      is_simulated: true,
    },
    {
      id: "sim-hist-003",
      printer_id: "prn-04",
      printer_name: "Creality K1 Max #1",
      job_name: "FR-JOB-DeskOrganizer-PETG.gcode",
      duration_seconds: 2620,
      material_grams: 29.4,
      status: "failed",
      failure_reason: "First layer detachment / Spaghetti detected by AI camera at layer 42",
      started_at: new Date(now - 7200000).toISOString(),
      finished_at: new Date(now - 4580000).toISOString(),
      is_simulated: true,
    },
  ];
}

export function readSimulatedPrinters(): SimulatedPrinterRecord[] {
  try {
    if (!fs.existsSync(SIMULATION_FILE)) {
      if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
      const baseline = getBaselinePrinters();
      fs.writeFileSync(SIMULATION_FILE, JSON.stringify(baseline, null, 2), "utf-8");
      return baseline;
    }
    const raw = fs.readFileSync(SIMULATION_FILE, "utf-8");
    return JSON.parse(raw);
  } catch {
    return getBaselinePrinters();
  }
}

export function writeSimulatedPrinters(printers: SimulatedPrinterRecord[]) {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(SIMULATION_FILE, JSON.stringify(printers, null, 2), "utf-8");
  } catch (err) {
    console.error("Error writing simulated printers file:", err);
  }
}

export function readSimulatedHistory(): SimulatedJobHistoryEntry[] {
  try {
    if (!fs.existsSync(HISTORY_FILE)) {
      if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
      const baseline = getBaselineHistory();
      fs.writeFileSync(HISTORY_FILE, JSON.stringify(baseline, null, 2), "utf-8");
      return baseline;
    }
    const raw = fs.readFileSync(HISTORY_FILE, "utf-8");
    return JSON.parse(raw);
  } catch {
    return getBaselineHistory();
  }
}

export function writeSimulatedHistory(history: SimulatedJobHistoryEntry[]) {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(HISTORY_FILE, JSON.stringify(history, null, 2), "utf-8");
  } catch (err) {
    console.error("Error writing simulated history file:", err);
  }
}

export function getSimulatedPrinterById(printerId: string): SimulatedPrinterRecord | null {
  const printers = readSimulatedPrinters();
  return printers.find((p) => p.printer_id === printerId) || null;
}

export async function setPrinterSimulatedState(
  printerId: string,
  state: SimulatedPrinterState
): Promise<SimulatedPrinterRecord | null> {
  const printers = readSimulatedPrinters();
  const printer = printers.find((p) => p.printer_id === printerId);
  if (!printer) return null;

  printer.state = state;
  printer.last_updated = new Date().toISOString();

  if (state === "idle") {
    printer.extruder_temp_c = 24;
    printer.extruder_target_temp_c = 0;
    printer.bed_temp_c = 24;
    printer.bed_target_temp_c = 0;
    printer.progress_percent = 0;
    printer.current_job_name = null;
    printer.active_failure = null;
    printer.connection_state = "online";
  } else if (state === "printing") {
    printer.extruder_temp_c = 220;
    printer.extruder_target_temp_c = 220;
    printer.bed_temp_c = 60;
    printer.bed_target_temp_c = 60;
    printer.connection_state = "online";
    if (!printer.current_job_name) {
      printer.current_job_name = `FR-JOB-Simulated-${Date.now().toString().slice(-4)}.gcode`;
    }
    if (printer.progress_percent === 0) printer.progress_percent = 15;
    printer.active_failure = null;
  } else if (state === "paused") {
    printer.connection_state = "online";
  } else if (state === "offline") {
    printer.connection_state = "offline";
    printer.extruder_temp_c = 0;
    printer.extruder_target_temp_c = 0;
    printer.bed_temp_c = 0;
    printer.bed_target_temp_c = 0;
    printer.active_failure = null;
  } else if (state === "completed") {
    printer.progress_percent = 100;
    printer.extruder_target_temp_c = 0;
    printer.bed_target_temp_c = 0;
    printer.time_remaining_seconds = 0;

    // Log completed job to history
    if (printer.current_job_name) {
      const history = readSimulatedHistory();
      history.unshift({
        id: `sim-hist-${Date.now()}`,
        printer_id: printer.printer_id,
        printer_name: printer.printer_name,
        job_name: printer.current_job_name,
        duration_seconds: printer.time_elapsed_seconds || 10800,
        material_grams: printer.material_usage_grams_estimate || 90,
        status: "completed",
        started_at: new Date(Date.now() - (printer.time_elapsed_seconds || 10800) * 1000).toISOString(),
        finished_at: new Date().toISOString(),
        is_simulated: true,
      });
      writeSimulatedHistory(history);
    }
  }

  writeSimulatedPrinters(printers);
  return printer;
}

export async function triggerSimulatedFailure(
  printerId: string,
  mode: SimulatedFailureMode,
  customReason?: string
): Promise<{ printer: SimulatedPrinterRecord; failureLog: any } | null> {
  const printers = readSimulatedPrinters();
  const printer = printers.find((p) => p.printer_id === printerId);
  if (!printer) return null;

  const defaultReasons: Record<SimulatedFailureMode, string> = {
    bed_detachment: "First layer adhesion failure: part detached from textured PEI build plate (spaghetti detected)",
    filament_runout: "Optical runout sensor triggered: filament spool completely exhausted",
    layer_shift: "X-axis belt tooth skipped: 3.2mm horizontal layer displacement detected",
    nozzle_clog: "Extruder stepper clicking: hardened debris blockage in 0.4mm nozzle tip",
    thermal_runaway: "Heater cartridge deviation: nozzle temp dropped 15°C below target during active extrusion",
  };

  const reason = customReason || defaultReasons[mode];
  const now = new Date().toISOString();

  printer.state = "failed";
  printer.extruder_target_temp_c = 0;
  printer.bed_target_temp_c = 0;
  printer.active_failure = {
    mode,
    reason,
    occurred_at_layer: printer.layer_current || 42,
    timestamp: now,
  };
  printer.last_updated = now;

  writeSimulatedPrinters(printers);

  // Record into production failed_prints log
  let failureRecord = null;
  try {
    const mappedReason =
      mode === "bed_detachment"
        ? ("bed_adhesion" as const)
        : mode === "layer_shift"
          ? ("layer_shift" as const)
          : mode === "nozzle_clog"
            ? ("nozzle_clog" as const)
            : mode === "filament_runout"
              ? ("material_defect" as const)
              : ("other" as const);

    failureRecord = await recordFailedPrint({
      orderNumber: "SIM-ORD-WORKSHOP",
      jobCardId: `job-${printer.printer_id}`,
      printerId: printer.printer_id,
      printerName: printer.printer_name,
      materialType: "PLA",
      wastedGrams: printer.material_consumed_grams_estimate || 25,
      failureReason: mappedReason,
      staffNotes: reason,
      createdBy: "Hardware Telemetry Simulator",
    });
  } catch {
    // Continue
  }

  // Also record in simulated history
  const history = readSimulatedHistory();
  history.unshift({
    id: `sim-hist-${Date.now()}`,
    printer_id: printer.printer_id,
    printer_name: printer.printer_name,
    job_name: printer.current_job_name || "Unknown Job",
    duration_seconds: printer.time_elapsed_seconds || 1800,
    material_grams: printer.material_consumed_grams_estimate || 25,
    status: "failed",
    failure_reason: reason,
    started_at: new Date(Date.now() - (printer.time_elapsed_seconds || 1800) * 1000).toISOString(),
    finished_at: now,
    is_simulated: true,
  });
  writeSimulatedHistory(history);

  return { printer, failureLog: failureRecord };
}

export function updateSimulatedProgress(
  printerId: string,
  progressPercent: number
): SimulatedPrinterRecord | null {
  const printers = readSimulatedPrinters();
  const printer = printers.find((p) => p.printer_id === printerId);
  if (!printer) return null;

  const validProgress = Math.min(100, Math.max(0, Number(progressPercent)));
  printer.progress_percent = validProgress;
  printer.layer_current = Math.round((validProgress / 100) * (printer.layer_total || 300));
  printer.material_consumed_grams_estimate =
    Math.round(((validProgress / 100) * (printer.material_usage_grams_estimate || 100)) * 10) / 10;
  printer.last_updated = new Date().toISOString();

  writeSimulatedPrinters(printers);
  return printer;
}

export function resetSimulatorToBaseline(): SimulatedPrinterRecord[] {
  const baseline = getBaselinePrinters();
  writeSimulatedPrinters(baseline);
  return baseline;
}

