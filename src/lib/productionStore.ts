import fs from "fs";
import path from "path";
import crypto from "crypto";
import {
  Printer,
  PrinterStatus,
  PrinterMaintenance,
  JobCard,
  ProductionStage,
  JobCardStageHistoryEntry,
  QualityChecklist,
  QualityInspection,
  FailedPrint,
  ProductionAnalytics,
  Shipment,
  ShipmentDeliveryStatus,
} from "@/types/database";
import { sendNotification } from "./notifications";
import { getOrderById, updateOrderStatus, updateOrderShipment } from "./ordersStore";
import { getMaterials, updateMaterialStock } from "./materialsStore";
import { createAdminClient } from "@/lib/supabase/admin";

const DATA_DIR = path.join(process.cwd(), "src", "data");
const PRINTERS_FILE = path.join(DATA_DIR, "printers.json");
const MAINTENANCE_FILE = path.join(DATA_DIR, "printer_maintenance.json");
const JOB_CARDS_FILE = path.join(DATA_DIR, "job_cards.json");
const QUALITY_INSPECTIONS_FILE = path.join(DATA_DIR, "quality_inspections.json");
const FAILED_PRINTS_FILE = path.join(DATA_DIR, "failed_prints.json");
const SHIPMENTS_FILE = path.join(DATA_DIR, "shipments.json");

function isSupabaseLive(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    !process.env.NEXT_PUBLIC_SUPABASE_URL.includes("placeholder") &&
    process.env.SUPABASE_SERVICE_ROLE_KEY &&
    !process.env.SUPABASE_SERVICE_ROLE_KEY.includes("placeholder")
  );
}

// -----------------------------------------------------------------------------
// 10-STAGE PRODUCTION WORKFLOW TRANSITIONS
// -----------------------------------------------------------------------------
export const VALID_PRODUCTION_STAGE_TRANSITIONS: Record<ProductionStage, ProductionStage[]> = {
  payment_confirmed: ["production_queue"],
  production_queue: ["design_prep"],
  design_prep: ["slicing"],
  slicing: ["printing"],
  printing: ["post_processing"],
  post_processing: ["quality_inspection"],
  quality_inspection: ["packaging", "design_prep", "slicing", "printing"], // Rework allows returning to prep/slice/print
  packaging: ["ready_for_dispatch"],
  ready_for_dispatch: ["completed"],
  completed: [],
};

export function isValidStageTransition(current: ProductionStage, next: ProductionStage): boolean {
  if (current === next) return true;
  const allowed = VALID_PRODUCTION_STAGE_TRANSITIONS[current];
  return allowed ? allowed.includes(next) : false;
}

// -----------------------------------------------------------------------------
// BASELINE HARDWARE FLEET SEED DATA
// -----------------------------------------------------------------------------
const SEED_PRINTERS: Printer[] = [
  {
    id: "prn-01",
    name: "Bambu Lab X1-Carbon #1",
    model: "Bambu Lab X1-Carbon",
    serial_number: "BL-X1C-0104",
    status: "available",
    build_volume_x: 256,
    build_volume_y: 256,
    build_volume_z: 256,
    nozzle_diameter_mm: 0.4,
    nozzle_type: "Hardened Steel",
    current_job_id: null,
    total_print_hours: 142.5,
    maintenance_notes: "Regular carbon rod isopropyl wipe performed.",
    created_at: new Date(Date.now() - 60 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: "prn-02",
    name: "Bambu Lab X1-Carbon #2",
    model: "Bambu Lab X1-Carbon",
    serial_number: "BL-X1C-0209",
    status: "available",
    build_volume_x: 256,
    build_volume_y: 256,
    build_volume_z: 256,
    nozzle_diameter_mm: 0.6,
    nozzle_type: "Hardened Steel",
    current_job_id: null,
    total_print_hours: 86.0,
    maintenance_notes: "Equipped with 0.6mm abrasive nozzle for rapid functional prototypes.",
    created_at: new Date(Date.now() - 45 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: "prn-03",
    name: "Prusa MK4 #1",
    model: "Prusa MK4",
    serial_number: "PR-MK4-0044",
    status: "available",
    build_volume_x: 250,
    build_volume_y: 210,
    build_volume_z: 220,
    nozzle_diameter_mm: 0.4,
    nozzle_type: "Brass Nextruder",
    current_job_id: null,
    total_print_hours: 210.0,
    maintenance_notes: "Nextruder loadcell calibrated.",
    created_at: new Date(Date.now() - 90 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: "prn-04",
    name: "Creality K1 Max #1",
    model: "Creality K1 Max",
    serial_number: "CR-K1M-0012",
    status: "available",
    build_volume_x: 300,
    build_volume_y: 300,
    build_volume_z: 300,
    nozzle_diameter_mm: 0.4,
    nozzle_type: "High-Flow Bi-Metal",
    current_job_id: null,
    total_print_hours: 65.5,
    maintenance_notes: "Large build plate for oversized architectural models.",
    created_at: new Date(Date.now() - 30 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: "prn-05",
    name: "Elegoo Saturn 4 Ultra #1",
    model: "Saturn 4 Ultra (Resin MSLA)",
    serial_number: "EL-S4U-0078",
    status: "available",
    build_volume_x: 218,
    build_volume_y: 122,
    build_volume_z: 220,
    nozzle_diameter_mm: 0.05,
    nozzle_type: "12K Mono LCD Optical Light Source",
    current_job_id: null,
    total_print_hours: 48.0,
    maintenance_notes: "FEP film release layer inspected, vat clean.",
    created_at: new Date(Date.now() - 20 * 86400000).toISOString(),
    updated_at: new Date().toISOString(),
  },
];

// -----------------------------------------------------------------------------
// LOCAL FILE STORAGE HELPERS
// -----------------------------------------------------------------------------
function readLocalFile<T>(filePath: string, fallback: T[]): T[] {
  try {
    if (!fs.existsSync(filePath)) {
      if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
      fs.writeFileSync(filePath, JSON.stringify(fallback, null, 2), "utf-8");
      return fallback;
    }
    const raw = fs.readFileSync(filePath, "utf-8");
    return JSON.parse(raw);
  } catch (err) {
    console.error(`Error reading ${filePath}:`, err);
    return fallback;
  }
}

function writeLocalFile<T>(filePath: string, data: T[]) {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), "utf-8");
  } catch (err) {
    console.error(`Error writing ${filePath}:`, err);
  }
}

// -----------------------------------------------------------------------------
// 1. PRINTER FLEET MANAGEMENT
// -----------------------------------------------------------------------------
export async function getPrinters(): Promise<Printer[]> {
  return readLocalFile<Printer>(PRINTERS_FILE, SEED_PRINTERS);
}

export async function getPrinterById(id: string): Promise<Printer | null> {
  const printers = await getPrinters();
  return printers.find((p) => p.id === id) || null;
}

export async function createPrinter(data: Partial<Printer>): Promise<Printer> {
  const printers = await getPrinters();
  const now = new Date().toISOString();
  const newPrinter: Printer = {
    id: `prn-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    name: data.name || "Custom 3D Printer",
    model: data.model || "CoreXY FDM Printer",
    serial_number: data.serial_number || `SN-${Date.now()}`,
    status: data.status || "available",
    build_volume_x: Number(data.build_volume_x) || 256,
    build_volume_y: Number(data.build_volume_y) || 256,
    build_volume_z: Number(data.build_volume_z) || 256,
    nozzle_diameter_mm: Number(data.nozzle_diameter_mm) || 0.4,
    nozzle_type: data.nozzle_type || "Hardened Steel",
    current_job_id: null,
    total_print_hours: 0,
    maintenance_notes: data.maintenance_notes || null,
    created_at: now,
    updated_at: now,
  };

  printers.push(newPrinter);
  writeLocalFile(PRINTERS_FILE, printers);
  return newPrinter;
}

export async function updatePrinter(id: string, updates: Partial<Printer>): Promise<Printer> {
  const printers = await getPrinters();
  const index = printers.findIndex((p) => p.id === id);
  if (index === -1) {
    throw new Error(`Printer not found: ${id}`);
  }

  const updated: Printer = {
    ...printers[index],
    ...updates,
    updated_at: new Date().toISOString(),
  };

  printers[index] = updated;
  writeLocalFile(PRINTERS_FILE, printers);
  return updated;
}

export async function deletePrinter(id: string): Promise<boolean> {
  const printers = await getPrinters();
  const filtered = printers.filter((p) => p.id !== id);
  if (filtered.length === printers.length) return false;
  writeLocalFile(PRINTERS_FILE, filtered);
  return true;
}

export async function recordPrinterMaintenance(
  printerId: string,
  data: {
    type: PrinterMaintenance["type"];
    notes: string;
    technician_name: string;
  }
): Promise<PrinterMaintenance> {
  const printer = await getPrinterById(printerId);
  if (!printer) {
    throw new Error(`Printer not found: ${printerId}`);
  }

  const logs = readLocalFile<PrinterMaintenance>(MAINTENANCE_FILE, []);
  const entry: PrinterMaintenance = {
    id: `maint-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    printer_id: printerId,
    maintenance_date: new Date().toISOString(),
    type: data.type,
    notes: data.notes,
    technician_name: data.technician_name,
    created_at: new Date().toISOString(),
  };

  logs.unshift(entry);
  writeLocalFile(MAINTENANCE_FILE, logs);

  await updatePrinter(printerId, {
    maintenance_notes: `Last service (${data.type}): ${data.notes} by ${data.technician_name}`,
  });

  return entry;
}

export async function getPrinterMaintenanceHistory(printerId?: string): Promise<PrinterMaintenance[]> {
  const logs = readLocalFile<PrinterMaintenance>(MAINTENANCE_FILE, []);
  if (printerId) {
    return logs.filter((l) => l.printer_id === printerId);
  }
  return logs;
}

// -----------------------------------------------------------------------------
// 2. 3D PRINTING JOB CARDS
// -----------------------------------------------------------------------------
export interface JobCardFilters {
  stage?: string;
  printerId?: string;
  orderNumber?: string;
  search?: string;
  delayedOnly?: boolean;
}

export async function getJobCards(filters?: JobCardFilters): Promise<JobCard[]> {
  let list = readLocalFile<JobCard>(JOB_CARDS_FILE, []);

  if (filters?.stage && filters.stage !== "all") {
    list = list.filter((j) => j.stage === filters.stage);
  }

  if (filters?.printerId && filters.printerId !== "all") {
    list = list.filter((j) => j.printer_id === filters.printerId);
  }

  if (filters?.orderNumber) {
    list = list.filter((j) => j.order_number.toLowerCase().includes(filters.orderNumber!.toLowerCase()));
  }

  if (filters?.search) {
    const q = filters.search.toLowerCase().trim();
    list = list.filter(
      (j) =>
        j.job_number.toLowerCase().includes(q) ||
        j.order_number.toLowerCase().includes(q) ||
        j.model_name.toLowerCase().includes(q) ||
        j.customer_name.toLowerCase().includes(q)
    );
  }

  if (filters?.delayedOnly) {
    const now = new Date().toISOString();
    list = list.filter(
      (j) => j.stage !== "completed" && j.estimated_completion_at && j.estimated_completion_at < now
    );
  }

  return list;
}

export async function getJobCardById(id: string): Promise<JobCard | null> {
  const list = await getJobCards();
  return list.find((j) => j.id === id || j.job_number === id) || null;
}

export async function getJobCardByOrderNumber(orderNumber: string): Promise<JobCard | null> {
  const list = await getJobCards();
  return list.find((j) => j.order_number === orderNumber) || null;
}

export interface CreateJobCardInput {
  orderId: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  modelName: string;
  modelFileUrl?: string | null;
  materialType: string;
  color: string;
  quantity: number;
  printerId?: string | null;
  nozzleSizeMm?: number;
  layerHeightMm?: number;
  infillPercentage?: number;
  printTempC?: number;
  bedTempC?: number;
  slicerSoftware?: string;
  estimatedMaterialGrams?: number;
  estimatedPrintTimeHours?: number;
  assignedStaff?: string;
  estimatedCompletionAt?: string;
  productionNotes?: string;
}

export async function createJobCard(input: CreateJobCardInput): Promise<JobCard> {
  const cards = await getJobCards();
  const nextSeq = cards.length + 101;
  const jobNumber = `FR-JOB-${String(nextSeq).padStart(5, "0")}`;
  const now = new Date().toISOString();

  let printerName: string | null = null;
  if (input.printerId) {
    const printer = await getPrinterById(input.printerId);
    if (printer) {
      printerName = printer.name;
    }
  }

  const initialHistory: JobCardStageHistoryEntry = {
    id: `jsh-${Date.now()}-1`,
    job_card_id: `job-${Date.now()}`,
    stage: "production_queue",
    staff_name: input.assignedStaff || "Admin Staff",
    notes: "Job card created and queued for slicing & machine allocation.",
    estimated_completion_at: input.estimatedCompletionAt || null,
    actual_completion_at: null,
    created_at: now,
  };

  const newCard: JobCard = {
    id: initialHistory.job_card_id,
    job_number: jobNumber,
    order_id: input.orderId,
    order_number: input.orderNumber,
    customer_name: input.customerName,
    customer_email: input.customerEmail,
    model_name: input.modelName,
    model_file_url: input.modelFileUrl || null,
    material_type: input.materialType,
    color: input.color,
    quantity: Math.max(1, input.quantity || 1),
    printer_id: input.printerId || null,
    printer_name: printerName,
    nozzle_size_mm: input.nozzleSizeMm || 0.4,
    layer_height_mm: input.layerHeightMm || 0.2,
    infill_percentage: input.infillPercentage ?? 20,
    print_temp_c: input.printTempC || 215,
    bed_temp_c: input.bedTempC || 60,
    slicer_software: input.slicerSoftware || "OrcaSlicer",
    estimated_material_grams: Number(input.estimatedMaterialGrams) || 0,
    estimated_print_time_hours: Number(input.estimatedPrintTimeHours) || 0,
    actual_material_grams: null,
    actual_print_time_hours: null,
    stage: "production_queue",
    assigned_staff: input.assignedStaff || "Production Lead",
    started_at: null,
    estimated_completion_at: input.estimatedCompletionAt || null,
    completed_at: null,
    production_notes: input.productionNotes || null,
    stage_history: [initialHistory],
    created_at: now,
    updated_at: now,
  };

  cards.unshift(newCard);
  writeLocalFile(JOB_CARDS_FILE, cards);
  return newCard;
}

export async function updateJobCardStage(
  jobCardId: string,
  newStage: ProductionStage,
  params: {
    staffName: string;
    notes?: string;
    estimatedCompletionAt?: string;
    printerId?: string;
  }
): Promise<JobCard> {
  const cards = await getJobCards();
  const index = cards.findIndex((j) => j.id === jobCardId || j.job_number === jobCardId);
  if (index === -1) {
    throw new Error(`Job card not found: ${jobCardId}`);
  }

  const card = cards[index];
  const oldStage = card.stage;

  if (!isValidStageTransition(oldStage, newStage)) {
    throw new Error(
      `Invalid stage transition from '${oldStage}' to '${newStage}'. Allowed: ${(
        VALID_PRODUCTION_STAGE_TRANSITIONS[oldStage] || []
      ).join(", ")}`
    );
  }

  const now = new Date().toISOString();
  card.stage = newStage;
  card.updated_at = now;
  if (params.staffName) card.assigned_staff = params.staffName;
  if (params.estimatedCompletionAt) card.estimated_completion_at = params.estimatedCompletionAt;

  // Handle printer assignment
  const targetPrinterId = params.printerId || card.printer_id;
  if (targetPrinterId && targetPrinterId !== card.printer_id) {
    const printer = await getPrinterById(targetPrinterId);
    if (printer) {
      card.printer_id = printer.id;
      card.printer_name = printer.name;
    }
  }

  // Update printer status based on stage
  if (newStage === "printing") {
    card.started_at = card.started_at || now;
    if (card.printer_id) {
      await updatePrinter(card.printer_id, {
        status: "printing",
        current_job_id: card.job_number,
      });
    }

    // Notify customer that precision 3D printing has commenced
    await sendNotification({
      event: "production_started",
      recipientEmail: card.customer_email,
      recipientName: card.customer_name,
      orderNumber: card.order_number,
    });

    // Advance linked order to printing status
    try {
      await updateOrderStatus(card.order_number, "printing", "Extrusion started on printer");
    } catch {
      // Order status may already be printing
    }
  } else if (newStage === "post_processing") {
    // Printing finished -> Free printer
    if (card.printer_id) {
      await updatePrinter(card.printer_id, {
        status: "available",
        current_job_id: null,
      });
    }

    // Customer notification
    await sendNotification({
      event: "printing_completed",
      recipientEmail: card.customer_email,
      recipientName: card.customer_name,
      orderNumber: card.order_number,
    });

    try {
      await updateOrderStatus(card.order_number, "post_processing", "3D printing completed, in post-processing");
    } catch {
      // Continue
    }
  } else if (newStage === "quality_inspection") {
    try {
      await updateOrderStatus(card.order_number, "quality_check", "Sent for 8-point quality inspection");
    } catch {
      // Continue
    }
  } else if (newStage === "ready_for_dispatch") {
    try {
      await updateOrderStatus(card.order_number, "ready_for_dispatch", "Packaged and staged in dispatch hub");
    } catch {
      // Continue
    }
  }

  // Append audit history
  card.stage_history = card.stage_history || [];
  card.stage_history.push({
    id: `jsh-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    job_card_id: card.id,
    stage: newStage,
    staff_name: params.staffName || "Staff Member",
    notes: params.notes || `Transitioned from ${oldStage} to ${newStage}`,
    estimated_completion_at: params.estimatedCompletionAt || card.estimated_completion_at || null,
    actual_completion_at: now,
    created_at: now,
  });

  cards[index] = card;
  writeLocalFile(JOB_CARDS_FILE, cards);
  return card;
}

export async function updateJobCardSlicerParams(
  jobCardId: string,
  params: {
    nozzleSizeMm?: number;
    layerHeightMm?: number;
    infillPercentage?: number;
    printTempC?: number;
    bedTempC?: number;
    slicerSoftware?: string;
    estimatedMaterialGrams?: number;
    estimatedPrintTimeHours?: number;
    printerId?: string;
    productionNotes?: string;
  }
): Promise<JobCard> {
  const cards = await getJobCards();
  const index = cards.findIndex((j) => j.id === jobCardId || j.job_number === jobCardId);
  if (index === -1) {
    throw new Error(`Job card not found: ${jobCardId}`);
  }

  const card = cards[index];

  if (params.printerId) {
    const printer = await getPrinterById(params.printerId);
    if (printer) {
      card.printer_id = printer.id;
      card.printer_name = printer.name;
    }
  }

  if (params.nozzleSizeMm !== undefined) card.nozzle_size_mm = params.nozzleSizeMm;
  if (params.layerHeightMm !== undefined) card.layer_height_mm = params.layerHeightMm;
  if (params.infillPercentage !== undefined) card.infill_percentage = params.infillPercentage;
  if (params.printTempC !== undefined) card.print_temp_c = params.printTempC;
  if (params.bedTempC !== undefined) card.bed_temp_c = params.bedTempC;
  if (params.slicerSoftware !== undefined) card.slicer_software = params.slicerSoftware;
  if (params.estimatedMaterialGrams !== undefined) card.estimated_material_grams = params.estimatedMaterialGrams;
  if (params.estimatedPrintTimeHours !== undefined) card.estimated_print_time_hours = params.estimatedPrintTimeHours;
  if (params.productionNotes !== undefined) card.production_notes = params.productionNotes;

  card.updated_at = new Date().toISOString();
  cards[index] = card;
  writeLocalFile(JOB_CARDS_FILE, cards);
  return card;
}

// -----------------------------------------------------------------------------
// 3. QUALITY INSPECTION
// -----------------------------------------------------------------------------
export async function recordQualityInspection(input: {
  jobCardId: string;
  orderNumber: string;
  checklist: QualityChecklist;
  status: "passed" | "failed" | "rework_required";
  inspectorName: string;
  inspectionNotes?: string;
  reworkInstructions?: string;
}): Promise<QualityInspection> {
  const cards = await getJobCards();
  const cardIndex = cards.findIndex((j) => j.id === input.jobCardId || j.job_number === input.jobCardId);
  if (cardIndex === -1) {
    throw new Error(`Job card not found: ${input.jobCardId}`);
  }

  const card = cards[cardIndex];
  const inspections = readLocalFile<QualityInspection>(QUALITY_INSPECTIONS_FILE, []);
  const now = new Date().toISOString();

  const inspection: QualityInspection = {
    id: `qi-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    job_card_id: card.id,
    order_number: input.orderNumber,
    checklist: input.checklist,
    status: input.status,
    inspector_name: input.inspectorName,
    inspection_notes: input.inspectionNotes || null,
    rework_instructions: input.reworkInstructions || null,
    inspected_at: now,
  };

  inspections.unshift(inspection);
  writeLocalFile(QUALITY_INSPECTIONS_FILE, inspections);

  if (input.status === "passed") {
    // Quality check passed: move to packaging
    await updateJobCardStage(card.id, "packaging", {
      staffName: input.inspectorName,
      notes: `Quality inspection PASSED by ${input.inspectorName}. Ready for protective packing.`,
    });

    await sendNotification({
      event: "quality_inspection_passed",
      recipientEmail: card.customer_email,
      recipientName: card.customer_name,
      orderNumber: card.order_number,
    });
  } else if (input.status === "rework_required") {
    // Quality check flagged rework: loop back to design prep, slicing, or printing
    await updateJobCardStage(card.id, "printing", {
      staffName: input.inspectorName,
      notes: `Rework Required: ${input.reworkInstructions || "Surface imperfection detected"}. Reprinter queued.`,
    });
  }

  return inspection;
}

export async function getInspectionsForJobCard(jobCardId: string): Promise<QualityInspection[]> {
  const inspections = readLocalFile<QualityInspection>(QUALITY_INSPECTIONS_FILE, []);
  return inspections.filter((i) => i.job_card_id === jobCardId);
}

// -----------------------------------------------------------------------------
// 4. PRODUCTION JOB COMPLETION & ACTUAL MATERIAL STOCK DEDUCTION
// -----------------------------------------------------------------------------
export async function completeJobCard(
  jobCardId: string,
  data: {
    actualMaterialGrams: number;
    actualPrintTimeHours: number;
    staffName: string;
    notes?: string;
  }
): Promise<{ jobCard: JobCard; materialDeducted: number }> {
  const cards = await getJobCards();
  const index = cards.findIndex((j) => j.id === jobCardId || j.job_number === jobCardId);
  if (index === -1) {
    throw new Error(`Job card not found: ${jobCardId}`);
  }

  const card = cards[index];

  if (!data.actualMaterialGrams || data.actualMaterialGrams <= 0) {
    throw new Error("Actual material consumption in grams must be a positive number.");
  }

  const now = new Date().toISOString();
  card.actual_material_grams = Number(data.actualMaterialGrams);
  card.actual_print_time_hours = Number(data.actualPrintTimeHours) || card.estimated_print_time_hours;
  card.stage = "completed";
  card.completed_at = now;
  card.updated_at = now;

  // 1. Update printer lifetime hours & free up printer
  if (card.printer_id) {
    const printer = await getPrinterById(card.printer_id);
    if (printer) {
      await updatePrinter(card.printer_id, {
        status: "available",
        current_job_id: null,
        total_print_hours: Math.round((printer.total_print_hours + card.actual_print_time_hours) * 10) / 10,
      });
    }
  }

  // 2. Deduct CONFIRMED material grams from physical inventory
  // (Find matching material in inventory by material_type)
  const allMaterials = await getMaterials();
  const matchedMaterial = allMaterials.find(
    (m) =>
      m.type.toLowerCase() === card.material_type.toLowerCase() &&
      (!card.color || m.color.toLowerCase().includes(card.color.toLowerCase()) || m.is_active)
  ) || allMaterials[0];

  if (matchedMaterial) {
    const newStock = Math.max(0, matchedMaterial.current_stock_grams - card.actual_material_grams);
    await updateMaterialStock(
      matchedMaterial.id,
      newStock,
      `Actual production consumption for ${card.order_number} (${card.model_name})`
    );
  }

  // 3. Record stage history
  card.stage_history = card.stage_history || [];
  card.stage_history.push({
    id: `jsh-${Date.now()}`,
    job_card_id: card.id,
    stage: "completed",
    staff_name: data.staffName || "Staff Member",
    notes: `Production completed. Confirmed consumption: ${card.actual_material_grams}g, Duration: ${card.actual_print_time_hours}h. ${data.notes || ""}`,
    actual_completion_at: now,
    created_at: now,
  });

  cards[index] = card;
  writeLocalFile(JOB_CARDS_FILE, cards);

  return { jobCard: card, materialDeducted: card.actual_material_grams };
}

// -----------------------------------------------------------------------------
// 5. FAILED PRINTS & WASTAGE AUDIT (Internal Only)
// -----------------------------------------------------------------------------
export async function recordFailedPrint(input: {
  orderNumber: string;
  jobCardId?: string;
  printerId?: string;
  printerName?: string;
  materialType: string;
  materialId?: string;
  wastedGrams: number;
  failureReason: FailedPrint["failure_reason"];
  staffNotes?: string;
  reprintRequired?: boolean;
  createdBy: string;
}): Promise<FailedPrint> {
  if (!input.wastedGrams || input.wastedGrams <= 0) {
    throw new Error("Wasted grams must be a positive number.");
  }

  const failures = readLocalFile<FailedPrint>(FAILED_PRINTS_FILE, []);
  const now = new Date().toISOString();

  let resolvedPrinterName = input.printerName;
  if (!resolvedPrinterName && input.printerId) {
    const p = await getPrinterById(input.printerId);
    if (p) resolvedPrinterName = p.name;
  }

  const failure: FailedPrint = {
    id: `fail-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    order_number: input.orderNumber,
    job_card_id: input.jobCardId || null,
    printer_id: input.printerId || null,
    printer_name: resolvedPrinterName || "Unknown Printer",
    material_type: input.materialType,
    material_id: input.materialId || null,
    wasted_grams: Number(input.wastedGrams),
    failure_reason: input.failureReason,
    staff_notes: input.staffNotes || null,
    reprint_required: input.reprintRequired ?? true,
    date: now,
    created_by: input.createdBy || "Staff",
  };

  failures.unshift(failure);
  writeLocalFile(FAILED_PRINTS_FILE, failures);

  // Deduct scrap grams from material stock as spoilage
  const allMaterials = await getMaterials();
  const matched = allMaterials.find(
    (m) => m.id === input.materialId || m.type.toLowerCase() === input.materialType.toLowerCase()
  );
  if (matched) {
    const newStock = Math.max(0, matched.current_stock_grams - failure.wasted_grams);
    await updateMaterialStock(
      matched.id,
      newStock,
      `Wastage / Scrap from failed print (${failure.failure_reason}) on ${input.orderNumber}`
    );
  }

  return failure;
}

export async function getFailedPrints(filters?: {
  orderNumber?: string;
  materialType?: string;
}): Promise<FailedPrint[]> {
  let list = readLocalFile<FailedPrint>(FAILED_PRINTS_FILE, []);
  if (filters?.orderNumber) {
    list = list.filter((f) => f.order_number.toLowerCase().includes(filters.orderNumber!.toLowerCase()));
  }
  if (filters?.materialType) {
    list = list.filter((f) => f.material_type.toLowerCase() === filters.materialType!.toLowerCase());
  }
  return list;
}

// -----------------------------------------------------------------------------
// 6. SHIPMENTS & DELIVERY HUB
// -----------------------------------------------------------------------------
export async function getShipments(filters?: {
  deliveryType?: string;
  deliveryStatus?: string;
}): Promise<Shipment[]> {
  let list = readLocalFile<Shipment>(SHIPMENTS_FILE, []);
  if (filters?.deliveryType && filters.deliveryType !== "all") {
    list = list.filter((s) => s.delivery_type === filters.deliveryType);
  }
  if (filters?.deliveryStatus && filters.deliveryStatus !== "all") {
    list = list.filter((s) => s.delivery_status === filters.deliveryStatus);
  }
  return list;
}

export async function updateShipmentDelivery(
  orderIdOrNumber: string,
  data: {
    shippingProvider?: string;
    trackingNumber?: string;
    dispatchDate?: string;
    expectedDeliveryDate?: string;
    deliveryStatus?: ShipmentDeliveryStatus;
    pickupConfirmationCode?: string;
    deliveryNotes?: string;
    trackingUrl?: string;
  }
): Promise<Shipment> {
  const shipments = readLocalFile<Shipment>(SHIPMENTS_FILE, []);
  const order = await getOrderById(orderIdOrNumber);

  if (!order) {
    throw new Error(`Order not found: ${orderIdOrNumber}`);
  }

  let index = shipments.findIndex((s) => s.order_id === order.id);
  const now = new Date().toISOString();

  const mappedUpdates: Partial<Shipment> = {};
  if (data.shippingProvider !== undefined) {
    mappedUpdates.shipping_provider = data.shippingProvider;
    mappedUpdates.courier_name = data.shippingProvider;
  }
  if (data.trackingNumber !== undefined) mappedUpdates.tracking_number = data.trackingNumber;
  if (data.dispatchDate !== undefined) mappedUpdates.dispatch_date = data.dispatchDate;
  if (data.expectedDeliveryDate !== undefined) mappedUpdates.expected_delivery_date = data.expectedDeliveryDate;
  if (data.deliveryStatus !== undefined) mappedUpdates.delivery_status = data.deliveryStatus;
  if (data.pickupConfirmationCode !== undefined) mappedUpdates.pickup_confirmation_code = data.pickupConfirmationCode;
  if (data.deliveryNotes !== undefined) mappedUpdates.delivery_notes = data.deliveryNotes;
  if (data.trackingUrl !== undefined) mappedUpdates.tracking_url = data.trackingUrl;

  let shipment: Shipment;
  if (index === -1) {
    shipment = {
      id: `ship-${Date.now()}`,
      order_id: order.id,
      delivery_type: order.delivery_type || "courier",
      recipient_name: order.customer_name,
      recipient_phone: order.customer_phone,
      shipping_provider: data.shippingProvider || null,
      courier_name: data.shippingProvider || null,
      tracking_number: data.trackingNumber || null,
      dispatch_date: data.dispatchDate || null,
      expected_delivery_date: data.expectedDeliveryDate || null,
      delivery_status: data.deliveryStatus || "manifested",
      pickup_confirmation_code: data.pickupConfirmationCode || null,
      delivery_notes: data.deliveryNotes || null,
      tracking_url: data.trackingUrl || null,
      created_at: now,
      updated_at: now,
    };
    shipments.unshift(shipment);
  } else {
    shipment = {
      ...shipments[index],
      ...mappedUpdates,
      updated_at: now,
    };
    shipments[index] = shipment;
  }

  writeLocalFile(SHIPMENTS_FILE, shipments);

  // Sync with order in orders.json
  let targetOrderStatus: any = undefined;
  if (data.deliveryStatus === "in_transit" || data.deliveryStatus === "out_for_delivery") {
    targetOrderStatus = "shipped";
  } else if (data.deliveryStatus === "ready_for_pickup") {
    targetOrderStatus = "ready_for_pickup";
  } else if (data.deliveryStatus === "delivered") {
    targetOrderStatus = "delivered";
  } else if (data.deliveryStatus === "picked_up") {
    targetOrderStatus = "picked_up";
  }

  await updateOrderShipment(order.id, shipment, targetOrderStatus);

  // Status transitions & customer notifications
  if (data.deliveryStatus === "in_transit" || data.deliveryStatus === "out_for_delivery") {
    if (data.trackingNumber) {
      await sendNotification({
        event: "shipped",
        recipientEmail: order.customer_email,
        recipientName: order.customer_name,
        orderNumber: order.order_number,
        trackingNumber: data.trackingNumber,
        courierName: data.shippingProvider || "Courier Partner",
      });
    }
  } else if (data.deliveryStatus === "ready_for_pickup") {
    await sendNotification({
      event: "ready_for_pickup",
      recipientEmail: order.customer_email,
      recipientName: order.customer_name,
      orderNumber: order.order_number,
      pickupLocation: shipment.pickup_location || "VIFORGE 3D Studio, Bengaluru",
    });
  } else if (data.deliveryStatus === "delivered" || data.deliveryStatus === "picked_up") {
    await sendNotification({
      event: "delivered",
      recipientEmail: order.customer_email,
      recipientName: order.customer_name,
      orderNumber: order.order_number,
    });
  }

  return shipment;
}

// -----------------------------------------------------------------------------
// 7. PRODUCTION ANALYTICS
// -----------------------------------------------------------------------------
export async function getProductionAnalytics(): Promise<ProductionAnalytics> {
  const cards = await getJobCards();
  const failures = await getFailedPrints();
  const printers = await getPrinters();

  const completedJobs = cards.filter((j) => j.stage === "completed" && j.actual_print_time_hours);
  const totalPrintTime = completedJobs.reduce((sum, j) => sum + (j.actual_print_time_hours || 0), 0);
  const avgPrintTime = completedJobs.length > 0 ? Math.round((totalPrintTime / completedJobs.length) * 10) / 10 : 0;

  // Average completion time (started_at to completed_at)
  let totalDurationHours = 0;
  let durationCount = 0;
  for (const j of completedJobs) {
    if (j.started_at && j.completed_at) {
      const diffMs = new Date(j.completed_at).getTime() - new Date(j.started_at).getTime();
      const diffHrs = diffMs / (1000 * 60 * 60);
      if (diffHrs > 0) {
        totalDurationHours += diffHrs;
        durationCount++;
      }
    }
  }
  const avgCompletionTime = durationCount > 0 ? Math.round((totalDurationHours / durationCount) * 10) / 10 : avgPrintTime;

  // Printer utilization: printing printers / total active
  const activePrinters = printers.filter((p) => p.status === "printing").length;
  const utilization = printers.length > 0 ? Math.round((activePrinters / printers.length) * 100) : 0;

  // Material consumption
  const totalConsumptionGrams = completedJobs.reduce((sum, j) => sum + (j.actual_material_grams || 0), 0);

  // Wastage & failure rates
  const totalWastedGrams = failures.reduce((sum, f) => sum + f.wasted_grams, 0);
  const totalAttempts = completedJobs.length + failures.length;
  const failureRate = totalAttempts > 0 ? Math.round((failures.length / totalAttempts) * 100 * 10) / 10 : 0;

  const wastageByMaterial: Record<string, number> = {};
  for (const f of failures) {
    wastageByMaterial[f.material_type] = Math.round(((wastageByMaterial[f.material_type] || 0) + f.wasted_grams) * 10) / 10;
  }

  // Delayed orders
  const now = new Date().toISOString();
  const delayedCount = cards.filter(
    (j) => j.stage !== "completed" && j.estimated_completion_at && j.estimated_completion_at < now
  ).length;

  return {
    average_print_time_hours: avgPrintTime,
    average_completion_time_hours: avgCompletionTime,
    printer_utilization_percent: utilization,
    total_material_consumption_grams: totalConsumptionGrams,
    failed_print_rate_percent: failureRate,
    total_wasted_grams: totalWastedGrams,
    wastage_by_material: wastageByMaterial,
    orders_completed: completedJobs.length,
    delayed_orders_count: delayedCount,
  };
}
