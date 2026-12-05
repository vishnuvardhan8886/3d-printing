"use client";

import React, { useState, useEffect } from "react";
import {
  Printer as PrinterIcon,
  Plus,
  Wrench,
  Clock,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  PauseCircle,
  Layers,
  Search,
  Sliders,
  History,
  X,
  RefreshCw,
  Thermometer,
  Flame,
  Activity,
  Cpu,
  Play,
  StopCircle,
  RotateCcw,
  SlidersHorizontal,
} from "lucide-react";
import { Printer, PrinterStatus, PrinterMaintenance } from "@/types/database";

const STATUS_BADGES: Record<
  PrinterStatus,
  { label: string; color: string; dot: string; icon: any }
> = {
  available: {
    label: "Available",
    color: "bg-emerald-50 text-emerald-800 border-emerald-200",
    dot: "bg-emerald-500",
    icon: CheckCircle2,
  },
  printing: {
    label: "Printing",
    color: "bg-blue-50 text-blue-800 border-blue-200 animate-pulse",
    dot: "bg-blue-500",
    icon: PrinterIcon,
  },
  maintenance: {
    label: "Under Maintenance",
    color: "bg-amber-50 text-amber-800 border-amber-200",
    dot: "bg-amber-500",
    icon: Wrench,
  },
  offline: {
    label: "Offline / Inactive",
    color: "bg-slate-100 text-slate-700 border-slate-300",
    dot: "bg-slate-400",
    icon: XCircle,
  },
};

export default function AdminPrintersPage() {
  const [printers, setPrinters] = useState<Printer[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  // Modals
  const [modalMode, setModalMode] = useState<"add" | "edit" | "maintenance" | "history" | null>(
    null
  );
  const [selectedPrinter, setSelectedPrinter] = useState<Printer | null>(null);
  const [maintenanceHistory, setMaintenanceHistory] = useState<PrinterMaintenance[]>([]);

  // Printer Form
  const [printerForm, setPrinterForm] = useState({
    name: "",
    model: "Bambu Lab X1-Carbon",
    serial_number: "",
    status: "available" as PrinterStatus,
    build_volume_x: 256,
    build_volume_y: 256,
    build_volume_z: 256,
    nozzle_diameter_mm: 0.4,
    nozzle_type: "Hardened Steel",
    maintenance_notes: "",
  });

  // Maintenance Form
  const [maintenanceForm, setMaintenanceForm] = useState({
    type: "routine" as PrinterMaintenance["type"],
    notes: "Carbon rods cleaned, lead screws greased with Magnalube.",
    technician_name: "Lead Technician",
  });

  // Pre-Hardware Simulator State
  const [showSimulator, setShowSimulator] = useState(false);
  const [simulatedData, setSimulatedData] = useState<any>(null);
  const [simSelectedPrinterId, setSimSelectedPrinterId] = useState<string>("prn-01");
  const [simLoading, setSimLoading] = useState(false);
  const [simMessage, setSimMessage] = useState<string | null>(null);
  const [simProgressSlider, setSimProgressSlider] = useState<number>(45);

  async function loadSimulatorData() {
    try {
      const res = await fetch("/api/admin/printers/simulator");
      const data = await res.json();
      if (data.success) {
        setSimulatedData(data);
      }
    } catch (err) {
      console.error("Failed to load simulator data:", err);
    }
  }

  async function handleSimAction(action: string, payload: any = {}) {
    setSimLoading(true);
    setSimMessage(null);
    try {
      const res = await fetch("/api/admin/printers/simulator", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          printerId: simSelectedPrinterId,
          ...payload,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || "Simulation action failed");
      setSimMessage(data.message);
      await loadSimulatorData();
      await loadPrinters();
    } catch (err: any) {
      setSimMessage(`Action error: ${err.message}`);
    } finally {
      setSimLoading(false);
    }
  }

  async function loadPrinters() {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/printers");
      const data = await res.json();
      if (data.success) {
        setPrinters(data.printers || []);
      }
    } catch (err) {
      console.error("Failed to load printers:", err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadPrinters();
    loadSimulatorData();
  }, []);

  async function openMaintenanceHistory(printer: Printer) {
    setSelectedPrinter(printer);
    try {
      const res = await fetch(`/api/admin/printers/${printer.id}/maintenance`);
      const data = await res.json();
      if (data.success) {
        setMaintenanceHistory(data.history || []);
      }
    } catch {
      setMaintenanceHistory([]);
    }
    setModalMode("history");
  }

  async function handlePrinterSubmit(e: React.FormEvent) {
    e.preventDefault();
    try {
      const url =
        modalMode === "edit" && selectedPrinter
          ? `/api/admin/printers/${selectedPrinter.id}`
          : "/api/admin/printers";
      const method = modalMode === "edit" ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(printerForm),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save printer");

      setModalMode(null);
      await loadPrinters();
    } catch (err: any) {
      alert(err.message);
    }
  }

  async function handleMaintenanceSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedPrinter) return;

    try {
      const res = await fetch(`/api/admin/printers/${selectedPrinter.id}/maintenance`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(maintenanceForm),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to log maintenance");

      setModalMode(null);
      await loadPrinters();
    } catch (err: any) {
      alert(err.message);
    }
  }

  const filteredPrinters = printers.filter((p) => {
    const matchesSearch =
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.model.toLowerCase().includes(search.toLowerCase()) ||
      (p.serial_number && p.serial_number.toLowerCase().includes(search.toLowerCase()));
    const matchesStatus = statusFilter === "all" || p.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-content-primary tracking-tight">
            3D Printer Fleet Management
          </h1>
          <p className="text-xs text-content-secondary mt-1">
            Build volumes, nozzle configurations, real-time operating status, workload allocation & service history.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setShowSimulator(!showSimulator)}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all ${
              showSimulator
                ? "bg-amber-100 text-amber-900 border-amber-300 shadow-sm"
                : "bg-surface text-content-primary border-border hover:bg-slate-50"
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-amber-600" />
            <span>Hardware Simulator</span>
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-200 text-amber-900 font-bold">
              PRE-PURCHASE
            </span>
          </button>
          <button
            onClick={() => {
              loadPrinters();
              loadSimulatorData();
            }}
            className="p-2 rounded-xl border border-border text-content-secondary hover:text-content-primary hover:bg-slate-50"
            title="Refresh Fleet & Simulator"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <button
            onClick={() => {
              setSelectedPrinter(null);
              setPrinterForm({
                name: "",
                model: "Bambu Lab X1-Carbon",
                serial_number: `BL-${Date.now().toString().slice(-5)}`,
                status: "available",
                build_volume_x: 256,
                build_volume_y: 256,
                build_volume_z: 256,
                nozzle_diameter_mm: 0.4,
                nozzle_type: "Hardened Steel",
                maintenance_notes: "",
              });
              setModalMode("add");
            }}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-white text-xs font-semibold hover:bg-primary-hover shadow-soft transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add New Printer</span>
          </button>
        </div>
      </div>

      {/* HARDWARE SIMULATOR PANEL (PRE-HARDWARE OPERATION) */}
      {showSimulator && (
        <div className="bg-surface rounded-2xl border-2 border-amber-300/80 p-6 shadow-soft space-y-5 animate-in fade-in">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-border pb-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse" />
                <h2 className="font-extrabold text-sm text-content-primary tracking-tight">
                  VIFORGE 3D Workshop Hardware Simulator
                </h2>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-100 text-amber-900 font-bold border border-amber-200">
                  PRE-PURCHASE WORKFLOW
                </span>
              </div>
              <p className="text-xs text-content-secondary mt-1">
                Physical 3D printers have not been purchased yet. This interactive simulator validates fleet telemetry, status transitions, failure handling (spaghetti, runout, layer shift, clogs, thermal runaway), and technician workflows without live machines.
              </p>
            </div>
            <button
              onClick={() => handleSimAction("reset")}
              disabled={simLoading}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border bg-slate-50 text-content-secondary hover:text-content-primary hover:bg-slate-100 text-xs font-semibold self-start shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Fleet to Baseline</span>
            </button>
          </div>

          {simMessage && (
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-medium flex items-center justify-between">
              <span>{simMessage}</span>
              <button onClick={() => setSimMessage(null)} className="text-amber-700 font-bold">×</button>
            </div>
          )}

          {/* Machine Selector Tabs */}
          <div className="flex flex-wrap gap-2">
            {(simulatedData?.printers || []).map((p: any) => (
              <button
                key={p.printer_id}
                onClick={() => setSimSelectedPrinterId(p.printer_id)}
                className={`px-3 py-2 rounded-xl text-xs font-bold border transition-all flex items-center gap-2 ${
                  simSelectedPrinterId === p.printer_id
                    ? "bg-primary text-white border-primary shadow-soft"
                    : "bg-[#FAFBFD] text-content-primary border-border hover:bg-slate-100"
                }`}
              >
                <PrinterIcon className="w-3.5 h-3.5" />
                <span>{p.printer_name}</span>
                <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${
                  simSelectedPrinterId === p.printer_id
                    ? "bg-white/20 text-white"
                    : "bg-slate-200 text-content-secondary"
                }`}>
                  {p.status}
                </span>
              </button>
            ))}
          </div>

          {/* Selected Machine Telemetry & Controls */}
          {(() => {
            const currentSim = (simulatedData?.printers || []).find(
              (p: any) => p.printer_id === simSelectedPrinterId
            );
            if (!currentSim) return null;

            return (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 bg-[#FAFBFD] p-5 rounded-2xl border border-border">
                {/* Left Telemetry Overview */}
                <div className="lg:col-span-5 space-y-4">
                  <div>
                    <div className="flex items-center justify-between">
                      <h3 className="font-extrabold text-sm text-content-primary">
                        {currentSim.printer_name}
                      </h3>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-200 text-content-primary font-bold uppercase">
                        {currentSim.status}
                      </span>
                    </div>
                    <p className="text-xs text-content-secondary mt-0.5">
                      Model: {currentSim.model} • Driver: {currentSim.driver}
                    </p>
                  </div>

                  {/* Temperature Readout */}
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="p-3 bg-white rounded-xl border border-border space-y-1">
                      <div className="flex items-center gap-1.5 text-content-secondary text-[11px] font-semibold">
                        <Thermometer className="w-3.5 h-3.5 text-rose-500" />
                        <span>Hotend Temp</span>
                      </div>
                      <div className="text-base font-extrabold text-content-primary">
                        {currentSim.hotend_temp_c}°C{" "}
                        <span className="text-xs font-normal text-content-secondary">
                          / {currentSim.hotend_target_c}°C
                        </span>
                      </div>
                    </div>

                    <div className="p-3 bg-white rounded-xl border border-border space-y-1">
                      <div className="flex items-center gap-1.5 text-content-secondary text-[11px] font-semibold">
                        <Flame className="w-3.5 h-3.5 text-amber-500" />
                        <span>Heated Bed</span>
                      </div>
                      <div className="text-base font-extrabold text-content-primary">
                        {currentSim.bed_temp_c}°C{" "}
                        <span className="text-xs font-normal text-content-secondary">
                          / {currentSim.bed_target_c}°C
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Job & Progress Info */}
                  <div className="p-3 bg-white rounded-xl border border-border space-y-2 text-xs">
                    <div className="flex justify-between items-center">
                      <span className="text-content-secondary font-medium">Job:</span>
                      <span className="font-bold text-content-primary font-mono text-[11px]">
                        {currentSim.current_job_name || "Idle / None"}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-content-secondary font-medium">Layer:</span>
                      <span className="font-bold text-content-primary">
                        {currentSim.current_layer} / {currentSim.total_layers}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-content-secondary font-medium">Material Used:</span>
                      <span className="font-bold text-content-primary">
                        ~{currentSim.material_consumed_g_est}g
                      </span>
                    </div>
                    <div className="space-y-1 pt-1">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-content-secondary font-medium">Progress:</span>
                        <span className="font-bold text-primary">{currentSim.progress_percent}%</span>
                      </div>
                      <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-primary rounded-full transition-all duration-300"
                          style={{ width: `${currentSim.progress_percent}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  {currentSim.simulated_failure && (
                    <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs space-y-1">
                      <div className="font-bold flex items-center gap-1.5">
                        <AlertTriangle className="w-4 h-4 text-rose-600" />
                        <span>Simulated Failure Active:</span>
                      </div>
                      <p className="text-[11px] text-rose-700">
                        {currentSim.simulated_failure.description}
                      </p>
                    </div>
                  )}
                </div>

                {/* Right Interactive Controls */}
                <div className="lg:col-span-7 space-y-5">
                  {/* State Transitions */}
                  <div>
                    <label className="text-xs font-bold text-content-primary block mb-2">
                      1. Transition Operating State
                    </label>
                    <div className="flex flex-wrap gap-2 text-xs">
                      <button
                        onClick={() => handleSimAction("set_state", { state: "idle" })}
                        disabled={simLoading}
                        className="px-3 py-1.5 rounded-xl border border-border bg-white hover:bg-slate-50 font-semibold text-content-primary"
                      >
                        Set Idle
                      </button>
                      <button
                        onClick={() => handleSimAction("set_state", { state: "printing" })}
                        disabled={simLoading}
                        className="px-3 py-1.5 rounded-xl bg-blue-50 border border-blue-200 hover:bg-blue-100 font-semibold text-blue-800 flex items-center gap-1"
                      >
                        <Play className="w-3.5 h-3.5" />
                        <span>Start Printing</span>
                      </button>
                      <button
                        onClick={() => handleSimAction("set_state", { state: "paused" })}
                        disabled={simLoading}
                        className="px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 hover:bg-amber-100 font-semibold text-amber-800 flex items-center gap-1"
                      >
                        <PauseCircle className="w-3.5 h-3.5" />
                        <span>Pause Job</span>
                      </button>
                      <button
                        onClick={() => handleSimAction("set_state", { state: "completed" })}
                        disabled={simLoading}
                        className="px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 font-semibold text-emerald-800 flex items-center gap-1"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Complete Job</span>
                      </button>
                      <button
                        onClick={() => handleSimAction("set_state", { state: "offline" })}
                        disabled={simLoading}
                        className="px-3 py-1.5 rounded-xl border border-slate-300 bg-slate-100 hover:bg-slate-200 font-semibold text-slate-700 flex items-center gap-1"
                      >
                        <StopCircle className="w-3.5 h-3.5" />
                        <span>Take Offline</span>
                      </button>
                    </div>
                  </div>

                  {/* Progress Slider */}
                  <div className="space-y-2">
                    <div className="flex justify-between items-center text-xs">
                      <label className="font-bold text-content-primary">
                        2. Simulated Progress Slider
                      </label>
                      <span className="font-mono font-bold text-primary">{simProgressSlider}%</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <input
                        type="range"
                        min="0"
                        max="100"
                        value={simProgressSlider}
                        onChange={(e) => setSimProgressSlider(Number(e.target.value))}
                        className="w-full accent-primary h-2 bg-slate-200 rounded-lg cursor-pointer"
                      />
                      <button
                        onClick={() =>
                          handleSimAction("update_progress", { progressPercent: simProgressSlider })
                        }
                        disabled={simLoading}
                        className="px-3 py-1.5 rounded-xl bg-primary text-white text-xs font-semibold hover:bg-primary-hover shrink-0"
                      >
                        Apply Progress
                      </button>
                    </div>
                  </div>

                  {/* Failure Mode Triggers */}
                  <div>
                    <label className="text-xs font-bold text-content-primary block mb-2">
                      3. Trigger Hardware Failure Simulations (Pre-Hardware Diagnostics)
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      <button
                        onClick={() => handleSimAction("simulate_failure", { mode: "bed_detachment" })}
                        disabled={simLoading}
                        className="p-2.5 rounded-xl border border-rose-200 bg-rose-50/60 hover:bg-rose-100 text-rose-800 text-left font-semibold flex items-center gap-2"
                      >
                        <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                        <div>
                          <div>Bed Detachment / Spaghetti</div>
                          <div className="text-[10px] text-rose-600/80 font-normal">AI optical layer loss detection</div>
                        </div>
                      </button>

                      <button
                        onClick={() => handleSimAction("simulate_failure", { mode: "filament_runout" })}
                        disabled={simLoading}
                        className="p-2.5 rounded-xl border border-amber-200 bg-amber-50/60 hover:bg-amber-100 text-amber-800 text-left font-semibold flex items-center gap-2"
                      >
                        <Clock className="w-4 h-4 text-amber-600 shrink-0" />
                        <div>
                          <div>Filament Runout</div>
                          <div className="text-[10px] text-amber-600/80 font-normal">Optical spool sensor trigger</div>
                        </div>
                      </button>

                      <button
                        onClick={() => handleSimAction("simulate_failure", { mode: "layer_shift" })}
                        disabled={simLoading}
                        className="p-2.5 rounded-xl border border-orange-200 bg-orange-50/60 hover:bg-orange-100 text-orange-800 text-left font-semibold flex items-center gap-2"
                      >
                        <Layers className="w-4 h-4 text-orange-600 shrink-0" />
                        <div>
                          <div>X/Y Layer Shift</div>
                          <div className="text-[10px] text-orange-600/80 font-normal">Mechanical belt/stepper slip</div>
                        </div>
                      </button>

                      <button
                        onClick={() => handleSimAction("simulate_failure", { mode: "nozzle_clog" })}
                        disabled={simLoading}
                        className="p-2.5 rounded-xl border border-red-200 bg-red-50/60 hover:bg-red-100 text-red-800 text-left font-semibold flex items-center gap-2"
                      >
                        <Wrench className="w-4 h-4 text-red-600 shrink-0" />
                        <div>
                          <div>Extruder Nozzle Clog</div>
                          <div className="text-[10px] text-red-600/80 font-normal">Extruder motor overcurrent stop</div>
                        </div>
                      </button>

                      <button
                        onClick={() => handleSimAction("simulate_failure", { mode: "thermal_runaway" })}
                        disabled={simLoading}
                        className="p-2.5 rounded-xl border border-purple-200 bg-purple-50/60 hover:bg-purple-100 text-purple-800 text-left font-semibold sm:col-span-2 flex items-center gap-2"
                      >
                        <Flame className="w-4 h-4 text-purple-600 shrink-0" />
                        <div>
                          <div>Thermal Runaway Emergency Cutoff</div>
                          <div className="text-[10px] text-purple-600/80 font-normal">Thermistor sensor decoupling protection</div>
                        </div>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* Fleet Stats Overview */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="bg-surface rounded-2xl border border-border p-4 shadow-soft">
          <span className="text-[11px] font-semibold text-content-secondary uppercase tracking-wider block">
            Total Hardware Fleet
          </span>
          <span className="text-2xl font-extrabold text-content-primary mt-1 block">
            {printers.length} Units
          </span>
        </div>

        <div className="bg-surface rounded-2xl border border-emerald-200 bg-emerald-50/20 p-4 shadow-soft">
          <span className="text-[11px] font-semibold text-emerald-800 uppercase tracking-wider block">
            Available / Ready
          </span>
          <span className="text-2xl font-extrabold text-emerald-900 mt-1 block">
            {printers.filter((p) => p.status === "available").length}
          </span>
        </div>

        <div className="bg-surface rounded-2xl border border-blue-200 bg-blue-50/20 p-4 shadow-soft">
          <span className="text-[11px] font-semibold text-blue-800 uppercase tracking-wider block flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-blue-500 animate-ping" />
            Actively Printing
          </span>
          <span className="text-2xl font-extrabold text-blue-900 mt-1 block">
            {printers.filter((p) => p.status === "printing").length}
          </span>
        </div>

        <div className="bg-surface rounded-2xl border border-amber-200 bg-amber-50/20 p-4 shadow-soft">
          <span className="text-[11px] font-semibold text-amber-800 uppercase tracking-wider block">
            Under Service / Maint.
          </span>
          <span className="text-2xl font-extrabold text-amber-900 mt-1 block">
            {printers.filter((p) => p.status === "maintenance").length}
          </span>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="bg-surface rounded-2xl border border-border p-4 shadow-soft flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-content-secondary absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search printer name, model or serial #..."
            className="w-full pl-9 pr-4 py-2 rounded-xl border border-border bg-[#F8FAFC] text-xs focus:outline-none focus:border-primary focus:bg-white"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3.5 py-2 rounded-xl border border-border bg-[#F8FAFC] text-xs font-semibold text-content-primary focus:outline-none w-full sm:w-auto"
        >
          <option value="all">All Operational Statuses</option>
          <option value="available">Available (Ready for Queue)</option>
          <option value="printing">Printing (Occupied)</option>
          <option value="maintenance">Maintenance</option>
          <option value="offline">Offline</option>
        </select>
      </div>

      {/* Printer Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {loading ? (
          <div className="col-span-full py-12 text-center text-content-secondary text-xs">
            Loading printer fleet...
          </div>
        ) : filteredPrinters.length === 0 ? (
          <div className="col-span-full py-12 text-center text-content-secondary text-xs">
            No 3D printers found matching criteria.
          </div>
        ) : (
          filteredPrinters.map((printer) => {
            const badge = STATUS_BADGES[printer.status] || STATUS_BADGES.available;
            const IconComponent = badge.icon;

            return (
              <div
                key={printer.id}
                className="bg-surface rounded-2xl border border-border p-5 shadow-soft space-y-4 hover:border-slate-300 transition-all"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-extrabold text-sm text-content-primary">{printer.name}</h3>
                    <p className="text-xs text-content-secondary mt-0.5">{printer.model}</p>
                    {printer.serial_number && (
                      <span className="text-[10px] font-mono text-slate-500">
                        SN: {printer.serial_number}
                      </span>
                    )}
                  </div>

                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold border ${badge.color}`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${badge.dot}`} />
                    <span>{badge.label}</span>
                  </span>
                </div>

                {/* Specs Box */}
                <div className="grid grid-cols-2 gap-2 bg-[#F8FAFC] p-3 rounded-xl border border-border text-xs">
                  <div>
                    <span className="text-[10px] text-content-secondary block uppercase font-semibold">
                      Build Volume
                    </span>
                    <span className="font-bold text-content-primary">
                      {printer.build_volume_x}×{printer.build_volume_y}×{printer.build_volume_z} mm
                    </span>
                  </div>

                  <div>
                    <span className="text-[10px] text-content-secondary block uppercase font-semibold">
                      Nozzle Setup
                    </span>
                    <span className="font-bold text-content-primary">
                      {printer.nozzle_diameter_mm}mm ({printer.nozzle_type})
                    </span>
                  </div>

                  <div className="col-span-2 pt-1 border-t border-border flex items-center justify-between text-[11px]">
                    <span className="text-content-secondary">Total Print Lifetime:</span>
                    <span className="font-bold text-content-primary">
                      {printer.total_print_hours} Hours
                    </span>
                  </div>
                </div>

                {/* Current Job or Notes */}
                {printer.current_job_id ? (
                  <div className="p-2.5 rounded-xl bg-blue-50/50 border border-blue-200 text-blue-900 text-xs flex items-center justify-between">
                    <span className="font-semibold">Active Production Job:</span>
                    <span className="font-extrabold font-mono">{printer.current_job_id}</span>
                  </div>
                ) : printer.maintenance_notes ? (
                  <p className="text-[11px] text-content-secondary italic line-clamp-1">
                    "{printer.maintenance_notes}"
                  </p>
                ) : (
                  <p className="text-[11px] text-emerald-700 font-medium">
                    ✓ Clean bed calibrated, ready for slicing assignment.
                  </p>
                )}

                {/* Simulated Telemetry Readout */}
                {(() => {
                  const simP = (simulatedData?.printers || []).find(
                    (sp: any) => sp.printer_id === printer.id
                  );
                  if (!simP) return null;
                  return (
                    <div className="bg-[#F8FAFC] p-3 rounded-xl border border-dashed border-amber-200 text-xs space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-200 flex items-center gap-1">
                          <Activity className="w-3 h-3 text-amber-600" />
                          <span>SIMULATED TELEMETRY</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setSimSelectedPrinterId(printer.id);
                            setShowSimulator(true);
                          }}
                          className="text-[10px] text-primary hover:underline font-semibold"
                        >
                          Simulate Controls →
                        </button>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-[11px]">
                        <div className="flex items-center gap-1 text-content-secondary">
                          <Thermometer className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                          <span>Hotend: <strong>{simP.hotend_temp_c}°C</strong></span>
                        </div>
                        <div className="flex items-center gap-1 text-content-secondary">
                          <Flame className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                          <span>Bed: <strong>{simP.bed_temp_c}°C</strong></span>
                        </div>
                      </div>
                      {simP.status === "printing" && (
                        <div className="space-y-1">
                          <div className="flex justify-between text-[10px] text-content-secondary">
                            <span>Job Progress</span>
                            <span className="font-bold font-mono">{simP.progress_percent}%</span>
                          </div>
                          <div className="h-1.5 w-full bg-slate-200 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-primary rounded-full"
                              style={{ width: `${simP.progress_percent}%` }}
                            />
                          </div>
                        </div>
                      )}
                      {simP.simulated_failure && (
                        <div className="p-1.5 rounded bg-rose-50 border border-rose-200 text-rose-800 text-[10px] font-semibold flex items-center gap-1">
                          <AlertTriangle className="w-3 h-3 text-rose-600 shrink-0" />
                          <span>Failure: {simP.simulated_failure.mode}</span>
                        </div>
                      )}
                    </div>
                  );
                })()}

                {/* Actions */}
                <div className="pt-2 border-t border-border flex items-center justify-between gap-2">
                  <button
                    onClick={() => openMaintenanceHistory(printer)}
                    className="p-1.5 rounded-lg border border-border text-content-secondary hover:text-content-primary hover:bg-slate-50 flex items-center gap-1 text-[11px] font-semibold"
                    title="Service History"
                  >
                    <History className="w-3.5 h-3.5" />
                    <span>Logs</span>
                  </button>

                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => {
                        setSelectedPrinter(printer);
                        setMaintenanceForm({
                          type: "routine",
                          notes: "",
                          technician_name: "Lead Technician",
                        });
                        setModalMode("maintenance");
                      }}
                      className="px-2.5 py-1.5 rounded-lg border border-amber-200 bg-amber-50 text-amber-800 text-[11px] font-semibold hover:bg-amber-100 flex items-center gap-1"
                    >
                      <Wrench className="w-3 h-3" />
                      <span>Service</span>
                    </button>

                    <button
                      onClick={() => {
                        setSelectedPrinter(printer);
                        setPrinterForm({
                          name: printer.name,
                          model: printer.model,
                          serial_number: printer.serial_number || "",
                          status: printer.status,
                          build_volume_x: printer.build_volume_x,
                          build_volume_y: printer.build_volume_y,
                          build_volume_z: printer.build_volume_z,
                          nozzle_diameter_mm: printer.nozzle_diameter_mm,
                          nozzle_type: printer.nozzle_type,
                          maintenance_notes: printer.maintenance_notes || "",
                        });
                        setModalMode("edit");
                      }}
                      className="px-2.5 py-1.5 rounded-lg border border-border bg-slate-50 text-content-primary text-[11px] font-semibold hover:bg-slate-100"
                    >
                      Configure
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* ---------------------------------------------------- */}
      {/* MODAL: ADD / EDIT PRINTER */}
      {/* ---------------------------------------------------- */}
      {(modalMode === "add" || modalMode === "edit") && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-surface rounded-2xl border border-border max-w-md w-full p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <h3 className="font-extrabold text-base text-content-primary">
                  {modalMode === "add" ? "Add 3D Printer to Fleet" : "Edit Printer Details"}
                </h3>
                <p className="text-xs text-content-secondary">
                  Specify mechanical build volume and extrusion hardware.
                </p>
              </div>
              <button onClick={() => setModalMode(null)} className="text-content-secondary">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handlePrinterSubmit} className="space-y-3.5 text-xs">
              <div>
                <label className="font-bold text-content-primary block mb-1">Printer Unit Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Bambu Lab X1-Carbon #3"
                  value={printerForm.name}
                  onChange={(e) => setPrinterForm({ ...printerForm, name: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-border bg-[#F8FAFC]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-content-primary block mb-1">Model</label>
                  <input
                    type="text"
                    required
                    value={printerForm.model}
                    onChange={(e) => setPrinterForm({ ...printerForm, model: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-border bg-[#F8FAFC]"
                  />
                </div>

                <div>
                  <label className="font-bold text-content-primary block mb-1">
                    Serial Reference #
                  </label>
                  <input
                    type="text"
                    value={printerForm.serial_number}
                    onChange={(e) =>
                      setPrinterForm({ ...printerForm, serial_number: e.target.value })
                    }
                    className="w-full p-2.5 rounded-xl border border-border bg-[#F8FAFC]"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-content-primary block mb-1">
                  Operational Status
                </label>
                <select
                  value={printerForm.status}
                  onChange={(e) =>
                    setPrinterForm({ ...printerForm, status: e.target.value as PrinterStatus })
                  }
                  className="w-full p-2.5 rounded-xl border border-border bg-[#F8FAFC] font-semibold"
                >
                  <option value="available">Available (Accepting jobs)</option>
                  <option value="printing">Printing (Busy with extrusion)</option>
                  <option value="maintenance">Under Maintenance / Calibration</option>
                  <option value="offline">Offline</option>
                </select>
              </div>

              <div>
                <label className="font-bold text-content-primary block mb-1">
                  Build Volume (X × Y × Z mm)
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="number"
                    required
                    placeholder="X"
                    value={printerForm.build_volume_x}
                    onChange={(e) =>
                      setPrinterForm({
                        ...printerForm,
                        build_volume_x: Number(e.target.value),
                      })
                    }
                    className="p-2.5 rounded-xl border border-border bg-[#F8FAFC]"
                  />
                  <input
                    type="number"
                    required
                    placeholder="Y"
                    value={printerForm.build_volume_y}
                    onChange={(e) =>
                      setPrinterForm({
                        ...printerForm,
                        build_volume_y: Number(e.target.value),
                      })
                    }
                    className="p-2.5 rounded-xl border border-border bg-[#F8FAFC]"
                  />
                  <input
                    type="number"
                    required
                    placeholder="Z"
                    value={printerForm.build_volume_z}
                    onChange={(e) =>
                      setPrinterForm({
                        ...printerForm,
                        build_volume_z: Number(e.target.value),
                      })
                    }
                    className="p-2.5 rounded-xl border border-border bg-[#F8FAFC]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-content-primary block mb-1">Nozzle Size</label>
                  <select
                    value={printerForm.nozzle_diameter_mm}
                    onChange={(e) =>
                      setPrinterForm({
                        ...printerForm,
                        nozzle_diameter_mm: Number(e.target.value),
                      })
                    }
                    className="w-full p-2.5 rounded-xl border border-border bg-[#F8FAFC]"
                  >
                    <option value={0.2}>0.20 mm (Ultra-Fine)</option>
                    <option value={0.4}>0.40 mm (Standard FDM)</option>
                    <option value={0.6}>0.60 mm (Rapid Functional)</option>
                    <option value={0.8}>0.80 mm (High Flow)</option>
                    <option value={0.05}>0.05 mm (MSLA Resin Light)</option>
                  </select>
                </div>

                <div>
                  <label className="font-bold text-content-primary block mb-1">Nozzle Material</label>
                  <input
                    type="text"
                    value={printerForm.nozzle_type}
                    onChange={(e) =>
                      setPrinterForm({ ...printerForm, nozzle_type: e.target.value })
                    }
                    placeholder="e.g. Hardened Steel"
                    className="w-full p-2.5 rounded-xl border border-border bg-[#F8FAFC]"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-content-primary block mb-1">
                  Maintenance / Calibration Notes
                </label>
                <textarea
                  rows={2}
                  value={printerForm.maintenance_notes}
                  onChange={(e) =>
                    setPrinterForm({ ...printerForm, maintenance_notes: e.target.value })
                  }
                  className="w-full p-2.5 rounded-xl border border-border bg-[#F8FAFC]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-border">
                <button
                  type="button"
                  onClick={() => setModalMode(null)}
                  className="px-4 py-2 rounded-xl border border-border text-content-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-primary text-white font-bold"
                >
                  {modalMode === "add" ? "Save Printer" : "Update Printer"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ---------------------------------------------------- */}
      {/* MODAL: LOG MAINTENANCE */}
      {/* ---------------------------------------------------- */}
      {modalMode === "maintenance" && selectedPrinter && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-surface rounded-2xl border border-border max-w-md w-full p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <h3 className="font-extrabold text-base text-content-primary flex items-center gap-2">
                  <Wrench className="w-5 h-5 text-amber-600" />
                  <span>Log Printer Maintenance</span>
                </h3>
                <p className="text-xs text-content-secondary">{selectedPrinter.name}</p>
              </div>
              <button onClick={() => setModalMode(null)} className="text-content-secondary">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleMaintenanceSubmit} className="space-y-3.5 text-xs">
              <div>
                <label className="font-bold text-content-primary block mb-1">
                  Service / Maintenance Type
                </label>
                <select
                  value={maintenanceForm.type}
                  onChange={(e) =>
                    setMaintenanceForm({
                      ...maintenanceForm,
                      type: e.target.value as PrinterMaintenance["type"],
                    })
                  }
                  className="w-full p-2.5 rounded-xl border border-border bg-[#F8FAFC] font-semibold"
                >
                  <option value="routine">Routine Cleaning & Guide Rod Lube</option>
                  <option value="nozzle_replacement">Nozzle Replacement</option>
                  <option value="bed_leveling">Automatic Bed Mesh Leveling</option>
                  <option value="belt_tensioning">X/Y Belt Tensioning</option>
                  <option value="extruder_cleaning">Extruder Gear Cold Pull / Cleaning</option>
                  <option value="firmware">Firmware Update & Thermal PID Tune</option>
                  <option value="repair">Component Repair / Part Swap</option>
                </select>
              </div>

              <div>
                <label className="font-bold text-content-primary block mb-1">
                  Technician / Staff Name
                </label>
                <input
                  type="text"
                  required
                  value={maintenanceForm.technician_name}
                  onChange={(e) =>
                    setMaintenanceForm({ ...maintenanceForm, technician_name: e.target.value })
                  }
                  className="w-full p-2.5 rounded-xl border border-border bg-[#F8FAFC]"
                />
              </div>

              <div>
                <label className="font-bold text-content-primary block mb-1">
                  Service Observations & Parts Replaced
                </label>
                <textarea
                  rows={3}
                  required
                  value={maintenanceForm.notes}
                  onChange={(e) =>
                    setMaintenanceForm({ ...maintenanceForm, notes: e.target.value })
                  }
                  placeholder="Detail operations performed, lubricants applied or parts changed."
                  className="w-full p-2.5 rounded-xl border border-border bg-[#F8FAFC]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-border">
                <button
                  type="button"
                  onClick={() => setModalMode(null)}
                  className="px-4 py-2 rounded-xl border border-border text-content-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-amber-600 text-white font-bold hover:bg-amber-700"
                >
                  Record Service
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ---------------------------------------------------- */}
      {/* MODAL: VIEW MAINTENANCE HISTORY */}
      {/* ---------------------------------------------------- */}
      {modalMode === "history" && selectedPrinter && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-surface rounded-2xl border border-border max-w-lg w-full p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <h3 className="font-extrabold text-base text-content-primary">
                  Maintenance Log History
                </h3>
                <p className="text-xs text-content-secondary">
                  {selectedPrinter.name} • Total hours: {selectedPrinter.total_print_hours}h
                </p>
              </div>
              <button onClick={() => setModalMode(null)} className="text-content-secondary">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="max-h-80 overflow-y-auto space-y-2.5 text-xs">
              {maintenanceHistory.length === 0 ? (
                <p className="text-center py-8 text-content-secondary">
                  No maintenance records logged yet for this printer.
                </p>
              ) : (
                maintenanceHistory.map((entry) => (
                  <div
                    key={entry.id}
                    className="p-3 bg-slate-50 rounded-xl border border-border space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-content-primary uppercase text-[10px] tracking-wider px-2 py-0.5 rounded bg-slate-200">
                        {entry.type.replace("_", " ")}
                      </span>
                      <span className="text-[10px] text-content-secondary">
                        {new Date(entry.maintenance_date).toLocaleDateString("en-IN", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}
                      </span>
                    </div>
                    <p className="text-content-primary mt-1">{entry.notes}</p>
                    <div className="text-[10px] text-content-secondary">
                      Serviced by: {entry.technician_name}
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="flex justify-end pt-2 border-t border-border">
              <button
                type="button"
                onClick={() => setModalMode(null)}
                className="px-4 py-2 rounded-xl bg-primary text-white font-bold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

