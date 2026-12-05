"use client";

import React, { useState, useEffect } from "react";
import {
  Cpu,
  Printer as PrinterIcon,
  Search,
  Filter,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Layers,
  ArrowRight,
  ShieldCheck,
  AlertCircle,
  X,
  FileText,
  Sliders,
  Sparkles,
  ChevronRight,
  Plus,
  RefreshCw,
} from "lucide-react";
import {
  JobCard,
  Printer,
  ProductionStage,
  QualityChecklist,
  FailedPrint,
} from "@/types/database";

const STAGE_LABELS: Record<ProductionStage, { label: string; color: string }> = {
  payment_confirmed: { label: "Payment Confirmed", color: "bg-blue-50 text-blue-700 border-blue-200" },
  production_queue: { label: "Production Queue", color: "bg-indigo-50 text-indigo-700 border-indigo-200" },
  design_prep: { label: "Design & Prep", color: "bg-purple-50 text-purple-700 border-purple-200" },
  slicing: { label: "Slicing", color: "bg-amber-50 text-amber-700 border-amber-200" },
  printing: { label: "Printing", color: "bg-emerald-50 text-emerald-700 border-emerald-200 animate-pulse" },
  post_processing: { label: "Post-Processing", color: "bg-teal-50 text-teal-700 border-teal-200" },
  quality_inspection: { label: "Quality Inspection", color: "bg-orange-50 text-orange-700 border-orange-200" },
  packaging: { label: "Packaging", color: "bg-cyan-50 text-cyan-700 border-cyan-200" },
  ready_for_dispatch: { label: "Ready for Dispatch", color: "bg-sky-50 text-sky-700 border-sky-200" },
  completed: { label: "Completed", color: "bg-slate-100 text-slate-700 border-slate-300" },
};

export default function AdminProductionPage() {
  const [jobs, setJobs] = useState<JobCard[]>([]);
  const [printers, setPrinters] = useState<Printer[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedStage, setSelectedStage] = useState("all");
  const [selectedPrinter, setSelectedPrinter] = useState("all");
  const [delayedOnly, setDelayedOnly] = useState(false);

  // Modals
  const [activeModal, setActiveModal] = useState<
    "stage" | "slicer" | "inspection" | "complete" | "failure" | "newJob" | null
  >(null);
  const [selectedJob, setSelectedJob] = useState<JobCard | null>(null);

  // Form states
  const [stageForm, setStageForm] = useState<{
    stage: ProductionStage;
    staffName: string;
    notes: string;
    estimatedCompletionAt: string;
    printerId: string;
  }>({
    stage: "slicing",
    staffName: "Staff Member",
    notes: "",
    estimatedCompletionAt: "",
    printerId: "",
  });

  const [slicerForm, setSlicerForm] = useState({
    nozzleSizeMm: 0.4,
    layerHeightMm: 0.2,
    infillPercentage: 20,
    printTempC: 215,
    bedTempC: 60,
    slicerSoftware: "OrcaSlicer",
    estimatedMaterialGrams: 50,
    estimatedPrintTimeHours: 2.5,
    printerId: "",
    productionNotes: "",
  });

  const [inspectionForm, setInspectionForm] = useState<{
    checklist: QualityChecklist;
    status: "passed" | "failed" | "rework_required";
    inspectorName: string;
    inspectionNotes: string;
    reworkInstructions: string;
  }>({
    checklist: {
      dimensions_verified: true,
      surface_finish_checked: true,
      no_visible_cracks: true,
      no_layer_defects: true,
      correct_color: true,
      correct_quantity: true,
      functional_fit_checked: true,
      packaging_inspected: true,
    },
    status: "passed",
    inspectorName: "Senior QC Lead",
    inspectionNotes: "All critical tolerances verified against STL geometry.",
    reworkInstructions: "",
  });

  const [completeForm, setCompleteForm] = useState({
    actualMaterialGrams: 52,
    actualPrintTimeHours: 2.4,
    staffName: "Print Technician",
    notes: "Flawless first-layer adhesion and clean surface extraction.",
  });

  const [failureForm, setFailureForm] = useState({
    orderNumber: "",
    printerId: "",
    materialType: "PLA",
    wastedGrams: 35,
    failureReason: "bed_adhesion" as FailedPrint["failure_reason"],
    staffNotes: "Warping on corner caused part detachment at 40% layer height.",
    reprintRequired: true,
    createdBy: "Shift Technician",
  });

  const [newJobForm, setNewJobForm] = useState({
    orderNumber: `FR-ORD-${Math.floor(10000 + Math.random() * 90000)}`,
    customerName: "",
    customerEmail: "",
    modelName: "",
    materialType: "PLA",
    color: "Polar White",
    quantity: 1,
    printerId: "",
    estimatedMaterialGrams: 45,
    estimatedPrintTimeHours: 2.0,
    assignedStaff: "Production Lead",
  });

  async function loadData() {
    setLoading(true);
    try {
      const [jobsRes, printersRes] = await Promise.all([
        fetch(
          `/api/admin/production/jobs?stage=${selectedStage}&printerId=${selectedPrinter}&search=${encodeURIComponent(
            search
          )}&delayed=${delayedOnly}`
        ),
        fetch("/api/admin/printers"),
      ]);

      const jobsData = await jobsRes.json();
      const printersData = await printersRes.json();

      if (jobsData.success) setJobs(jobsData.jobs || []);
      if (printersData.success) setPrinters(printersData.printers || []);
    } catch (err) {
      console.error("Failed to load production data:", err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, [selectedStage, selectedPrinter, delayedOnly]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadData();
  };

  // KPIs
  const awaitingCount = jobs.filter(
    (j) => j.stage === "payment_confirmed" || j.stage === "production_queue"
  ).length;
  const printingCount = jobs.filter((j) => j.stage === "printing").length;
  const postProcessingCount = jobs.filter((j) => j.stage === "post_processing").length;
  const inspectionCount = jobs.filter((j) => j.stage === "quality_inspection").length;
  const readyDispatchCount = jobs.filter((j) => j.stage === "ready_for_dispatch").length;
  const nowStr = new Date().toISOString();
  const delayedCount = jobs.filter(
    (j) => j.stage !== "completed" && j.estimated_completion_at && j.estimated_completion_at < nowStr
  ).length;

  // Handlers
  async function submitStageChange(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedJob) return;

    try {
      const res = await fetch(`/api/admin/production/jobs/${selectedJob.id}/stage`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(stageForm),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update stage");

      setActiveModal(null);
      await loadData();
    } catch (err: any) {
      alert(err.message);
    }
  }

  async function submitSlicerUpdate(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedJob) return;

    try {
      const res = await fetch(`/api/admin/production/jobs/${selectedJob.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(slicerForm),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update parameters");

      setActiveModal(null);
      await loadData();
    } catch (err: any) {
      alert(err.message);
    }
  }

  async function submitQualityInspection(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedJob) return;

    try {
      const res = await fetch(`/api/admin/production/jobs/${selectedJob.id}/inspection`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(inspectionForm),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Inspection recording failed");

      setActiveModal(null);
      await loadData();
    } catch (err: any) {
      alert(err.message);
    }
  }

  async function submitJobCompletion(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedJob) return;

    try {
      const res = await fetch(`/api/admin/production/jobs/${selectedJob.id}/complete`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(completeForm),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to complete job");

      alert(`Job completed! Deducted ${data.materialDeductedGrams}g of material from inventory.`);
      setActiveModal(null);
      await loadData();
    } catch (err: any) {
      alert(err.message);
    }
  }

  async function submitFailedPrint(e: React.FormEvent) {
    e.preventDefault();
    try {
      const res = await fetch("/api/admin/production/failures", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(failureForm),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to log failure");

      alert(`Failure recorded. Deducted ${data.failure.wasted_grams}g scrap from inventory.`);
      setActiveModal(null);
      await loadData();
    } catch (err: any) {
      alert(err.message);
    }
  }

  async function submitNewJob(e: React.FormEvent) {
    e.preventDefault();
    try {
      const res = await fetch("/api/admin/production/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: `ord-${Date.now()}`,
          ...newJobForm,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create job card");

      setActiveModal(null);
      await loadData();
    } catch (err: any) {
      alert(err.message);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-content-primary tracking-tight">
            Production Hub & Job Cards
          </h1>
          <p className="text-xs text-content-secondary mt-1">
            Manage slicing, printer allocation, 10-stage execution, 8-point quality check & confirmed stock deduction.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setActiveModal("failure")}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl border border-red-200 bg-red-50 text-red-700 text-xs font-semibold hover:bg-red-100 transition-colors"
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>Log Scrap / Failure</span>
          </button>
          <button
            onClick={() => setActiveModal("newJob")}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-white text-xs font-semibold hover:bg-primary-hover shadow-soft transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Create Job Card</span>
          </button>
        </div>
      </div>

      {/* KPI Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
        <div className="bg-surface rounded-2xl border border-border p-4 shadow-soft">
          <span className="text-[11px] font-semibold text-content-secondary uppercase tracking-wider block">
            Queue
          </span>
          <span className="text-2xl font-extrabold text-content-primary mt-1 block">
            {awaitingCount}
          </span>
        </div>

        <div className="bg-surface rounded-2xl border border-emerald-200 bg-emerald-50/20 p-4 shadow-soft">
          <span className="text-[11px] font-semibold text-emerald-800 uppercase tracking-wider block flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
            Printing
          </span>
          <span className="text-2xl font-extrabold text-emerald-900 mt-1 block">
            {printingCount}
          </span>
        </div>

        <div className="bg-surface rounded-2xl border border-border p-4 shadow-soft">
          <span className="text-[11px] font-semibold text-content-secondary uppercase tracking-wider block">
            Post-Processing
          </span>
          <span className="text-2xl font-extrabold text-content-primary mt-1 block">
            {postProcessingCount}
          </span>
        </div>

        <div className="bg-surface rounded-2xl border border-orange-200 bg-orange-50/20 p-4 shadow-soft">
          <span className="text-[11px] font-semibold text-orange-800 uppercase tracking-wider block flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5" />
            QC Inspection
          </span>
          <span className="text-2xl font-extrabold text-orange-900 mt-1 block">
            {inspectionCount}
          </span>
        </div>

        <div className="bg-surface rounded-2xl border border-border p-4 shadow-soft">
          <span className="text-[11px] font-semibold text-content-secondary uppercase tracking-wider block">
            Ready Dispatch
          </span>
          <span className="text-2xl font-extrabold text-content-primary mt-1 block">
            {readyDispatchCount}
          </span>
        </div>

        <div
          className={`rounded-2xl border p-4 shadow-soft transition-colors ${
            delayedCount > 0
              ? "bg-red-50/40 border-red-200 text-red-900"
              : "bg-surface border-border text-content-primary"
          }`}
        >
          <span className="text-[11px] font-semibold uppercase tracking-wider block flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" />
            Delayed
          </span>
          <span className="text-2xl font-extrabold mt-1 block">
            {delayedCount}
          </span>
        </div>
      </div>

      {/* Filters & Search Bar */}
      <div className="bg-surface rounded-2xl border border-border p-4 shadow-soft flex flex-col md:flex-row gap-3 items-center justify-between">
        <form onSubmit={handleSearchSubmit} className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-content-secondary absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search order, job # or model..."
            className="w-full pl-9 pr-4 py-2 rounded-xl border border-border bg-[#F8FAFC] text-xs focus:outline-none focus:border-primary focus:bg-white"
          />
        </form>

        <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
          {/* Stage Filter */}
          <select
            value={selectedStage}
            onChange={(e) => setSelectedStage(e.target.value)}
            className="px-3 py-2 rounded-xl border border-border bg-[#F8FAFC] text-xs font-semibold text-content-primary focus:outline-none"
          >
            <option value="all">All Stages (10 Stages)</option>
            <option value="payment_confirmed">Payment Confirmed</option>
            <option value="production_queue">Production Queue</option>
            <option value="design_prep">Design & Prep</option>
            <option value="slicing">Slicing</option>
            <option value="printing">Printing</option>
            <option value="post_processing">Post-Processing</option>
            <option value="quality_inspection">Quality Inspection</option>
            <option value="packaging">Packaging</option>
            <option value="ready_for_dispatch">Ready for Dispatch</option>
            <option value="completed">Completed</option>
          </select>

          {/* Printer Filter */}
          <select
            value={selectedPrinter}
            onChange={(e) => setSelectedPrinter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-border bg-[#F8FAFC] text-xs font-semibold text-content-primary focus:outline-none"
          >
            <option value="all">All Printers ({printers.length})</option>
            {printers.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.status})
              </option>
            ))}
          </select>

          {/* Delayed Only Toggle */}
          <button
            type="button"
            onClick={() => setDelayedOnly(!delayedOnly)}
            className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-colors ${
              delayedOnly
                ? "bg-red-50 text-red-700 border-red-300"
                : "bg-[#F8FAFC] text-content-secondary border-border hover:text-content-primary"
            }`}
          >
            Delayed Only
          </button>

          <button
            onClick={() => loadData()}
            className="p-2 rounded-xl border border-border text-content-secondary hover:text-content-primary hover:bg-slate-50"
            title="Refresh"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Job Cards Table */}
      <div className="bg-surface rounded-2xl border border-border shadow-soft overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-border bg-[#F8FAFC] text-[11px] font-bold text-content-secondary uppercase tracking-wider">
                <th className="py-3 px-4">Job / Order</th>
                <th className="py-3 px-4">3D Model & Specs</th>
                <th className="py-3 px-4">Assigned Printer</th>
                <th className="py-3 px-4">Estimates (Confirmed)</th>
                <th className="py-3 px-4">Current Stage</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-xs">
              {loading ? (
                <tr>
                  <td colSpan={6} className="text-center py-12 text-content-secondary">
                    Loading production queue...
                  </td>
                </tr>
              ) : jobs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-12 text-content-secondary">
                    No active job cards found matching current filters.
                  </td>
                </tr>
              ) : (
                jobs.map((job) => {
                  const stageInfo = STAGE_LABELS[job.stage] || {
                    label: job.stage,
                    color: "bg-slate-100 text-slate-700 border-slate-300",
                  };
                  const isDelayed =
                    job.stage !== "completed" &&
                    job.estimated_completion_at &&
                    job.estimated_completion_at < nowStr;

                  return (
                    <tr key={job.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="font-extrabold text-content-primary">{job.job_number}</div>
                        <div className="text-[11px] font-medium text-content-secondary">
                          {job.order_number}
                        </div>
                        <div className="text-[10px] text-content-secondary mt-0.5">
                          {job.customer_name}
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="font-bold text-content-primary">{job.model_name}</div>
                        <div className="text-[11px] text-content-secondary mt-0.5">
                          {job.material_type} • {job.color} • Qty: {job.quantity}
                        </div>
                        <div className="text-[10px] text-slate-500 mt-0.5">
                          {job.slicer_software} • Nozzle: {job.nozzle_size_mm}mm • Infill:{" "}
                          {job.infill_percentage}%
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        {job.printer_name ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-border bg-slate-50 text-content-primary text-[11px] font-semibold">
                            <PrinterIcon className="w-3.5 h-3.5 text-content-secondary" />
                            <span>{job.printer_name}</span>
                          </span>
                        ) : (
                          <span className="text-content-secondary text-[11px] italic">
                            Unallocated
                          </span>
                        )}
                        {job.assigned_staff && (
                          <div className="text-[10px] text-content-secondary mt-1">
                            Staff: {job.assigned_staff}
                          </div>
                        )}
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-content-primary">
                          {job.estimated_material_grams}g filament
                        </div>
                        <div className="text-[11px] text-content-secondary">
                          ~{job.estimated_print_time_hours} hrs print time
                        </div>
                        {isDelayed && (
                          <div className="inline-flex items-center gap-1 text-[10px] font-bold text-red-600 mt-1">
                            <AlertTriangle className="w-3 h-3" />
                            <span>Delayed Past Schedule</span>
                          </div>
                        )}
                      </td>

                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-block px-2.5 py-1 rounded-full text-[11px] font-bold border ${stageInfo.color}`}
                        >
                          {stageInfo.label}
                        </span>
                        {job.estimated_completion_at && (
                          <div className="text-[10px] text-content-secondary mt-1">
                            Est: {new Date(job.estimated_completion_at).toLocaleDateString("en-IN", {
                              month: "short",
                              day: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </div>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Slicer Settings */}
                          <button
                            onClick={() => {
                              setSelectedJob(job);
                              setSlicerForm({
                                nozzleSizeMm: job.nozzle_size_mm,
                                layerHeightMm: job.layer_height_mm,
                                infillPercentage: job.infill_percentage,
                                printTempC: job.print_temp_c,
                                bedTempC: job.bed_temp_c,
                                slicerSoftware: job.slicer_software,
                                estimatedMaterialGrams: job.estimated_material_grams,
                                estimatedPrintTimeHours: job.estimated_print_time_hours,
                                printerId: job.printer_id || "",
                                productionNotes: job.production_notes || "",
                              });
                              setActiveModal("slicer");
                            }}
                            className="p-1.5 rounded-lg border border-border text-content-secondary hover:text-content-primary hover:bg-slate-100"
                            title="Confirmed Slicer Estimates"
                          >
                            <Sliders className="w-3.5 h-3.5" />
                          </button>

                          {/* Quality Check Inspection */}
                          <button
                            onClick={() => {
                              setSelectedJob(job);
                              setActiveModal("inspection");
                            }}
                            className="p-1.5 rounded-lg border border-orange-200 bg-orange-50 text-orange-700 hover:bg-orange-100"
                            title="8-Point Quality Inspection Checklist"
                          >
                            <ShieldCheck className="w-3.5 h-3.5" />
                          </button>

                          {/* Advance Stage */}
                          <button
                            onClick={() => {
                              setSelectedJob(job);
                              setStageForm({
                                stage: job.stage,
                                staffName: job.assigned_staff || "Staff Member",
                                notes: "",
                                estimatedCompletionAt: job.estimated_completion_at || "",
                                printerId: job.printer_id || "",
                              });
                              setActiveModal("stage");
                            }}
                            className="px-2.5 py-1.5 rounded-lg border border-border bg-slate-50 text-content-primary text-[11px] font-semibold hover:bg-slate-100 flex items-center gap-1"
                          >
                            <span>Stage</span>
                            <ChevronRight className="w-3 h-3" />
                          </button>

                          {/* Complete Job with Confirmed Material Deduction */}
                          {job.stage !== "completed" && (
                            <button
                              onClick={() => {
                                setSelectedJob(job);
                                setCompleteForm({
                                  actualMaterialGrams:
                                    job.actual_material_grams || job.estimated_material_grams,
                                  actualPrintTimeHours:
                                    job.actual_print_time_hours || job.estimated_print_time_hours,
                                  staffName: job.assigned_staff || "Staff Member",
                                  notes: "",
                                });
                                setActiveModal("complete");
                              }}
                              className="px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white text-[11px] font-bold hover:bg-emerald-700 shadow-soft"
                            >
                              Complete
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ---------------------------------------------------- */}
      {/* MODAL 1: ADVANCE STAGE */}
      {/* ---------------------------------------------------- */}
      {activeModal === "stage" && selectedJob && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-surface rounded-2xl border border-border max-w-md w-full p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <h3 className="font-extrabold text-base text-content-primary">
                  Advance Production Stage
                </h3>
                <p className="text-xs text-content-secondary">
                  Job {selectedJob.job_number} • Current: {selectedJob.stage}
                </p>
              </div>
              <button onClick={() => setActiveModal(null)} className="text-content-secondary">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={submitStageChange} className="space-y-3.5 text-xs">
              <div>
                <label className="font-bold text-content-primary block mb-1">
                  Target Production Stage (10-Stage Enforced)
                </label>
                <select
                  value={stageForm.stage}
                  onChange={(e) =>
                    setStageForm({ ...stageForm, stage: e.target.value as ProductionStage })
                  }
                  className="w-full p-2.5 rounded-xl border border-border bg-[#F8FAFC]"
                >
                  <option value="payment_confirmed">1. Payment Confirmed</option>
                  <option value="production_queue">2. Production Queue</option>
                  <option value="design_prep">3. Design and Model Preparation</option>
                  <option value="slicing">4. Slicing</option>
                  <option value="printing">5. Printing (Commences extrusion)</option>
                  <option value="post_processing">6. Post-Processing</option>
                  <option value="quality_inspection">7. Quality Inspection</option>
                  <option value="packaging">8. Packaging</option>
                  <option value="ready_for_dispatch">9. Ready for Dispatch or Pickup</option>
                  <option value="completed">10. Completed</option>
                </select>
              </div>

              <div>
                <label className="font-bold text-content-primary block mb-1">
                  Assign 3D Printer
                </label>
                <select
                  value={stageForm.printerId}
                  onChange={(e) => setStageForm({ ...stageForm, printerId: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-border bg-[#F8FAFC]"
                >
                  <option value="">Keep current printer</option>
                  {printers.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.status})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-bold text-content-primary block mb-1">Staff Member</label>
                <input
                  type="text"
                  required
                  value={stageForm.staffName}
                  onChange={(e) => setStageForm({ ...stageForm, staffName: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-border bg-[#F8FAFC]"
                />
              </div>

              <div>
                <label className="font-bold text-content-primary block mb-1">
                  Estimated Completion Date/Time
                </label>
                <input
                  type="datetime-local"
                  value={stageForm.estimatedCompletionAt}
                  onChange={(e) =>
                    setStageForm({ ...stageForm, estimatedCompletionAt: e.target.value })
                  }
                  className="w-full p-2.5 rounded-xl border border-border bg-[#F8FAFC]"
                />
              </div>

              <div>
                <label className="font-bold text-content-primary block mb-1">Internal Notes</label>
                <textarea
                  rows={2}
                  value={stageForm.notes}
                  onChange={(e) => setStageForm({ ...stageForm, notes: e.target.value })}
                  placeholder="e.g. Sliced at 0.16mm high-detail; bed leveled with textured PEI sheet."
                  className="w-full p-2.5 rounded-xl border border-border bg-[#F8FAFC]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-border">
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  className="px-4 py-2 rounded-xl border border-border text-content-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-primary text-white font-bold"
                >
                  Confirm Stage Transition
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ---------------------------------------------------- */}
      {/* MODAL 2: CONFIRMED SLICER PARAMETERS */}
      {/* ---------------------------------------------------- */}
      {activeModal === "slicer" && selectedJob && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-surface rounded-2xl border border-border max-w-lg w-full p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <h3 className="font-extrabold text-base text-content-primary">
                  Confirmed Slicer Parameters & Estimates
                </h3>
                <p className="text-xs text-content-secondary">
                  Job {selectedJob.job_number} • Model: {selectedJob.model_name}
                </p>
              </div>
              <button onClick={() => setActiveModal(null)} className="text-content-secondary">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={submitSlicerUpdate} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-content-primary block mb-1">
                    Confirmed Filament Usage (g)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    required
                    value={slicerForm.estimatedMaterialGrams}
                    onChange={(e) =>
                      setSlicerForm({
                        ...slicerForm,
                        estimatedMaterialGrams: Number(e.target.value),
                      })
                    }
                    className="w-full p-2.5 rounded-xl border border-border bg-[#F8FAFC]"
                  />
                </div>

                <div>
                  <label className="font-bold text-content-primary block mb-1">
                    Confirmed Print Time (Hours)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    required
                    value={slicerForm.estimatedPrintTimeHours}
                    onChange={(e) =>
                      setSlicerForm({
                        ...slicerForm,
                        estimatedPrintTimeHours: Number(e.target.value),
                      })
                    }
                    className="w-full p-2.5 rounded-xl border border-border bg-[#F8FAFC]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="font-bold text-content-primary block mb-1">Nozzle (mm)</label>
                  <input
                    type="number"
                    step="0.05"
                    value={slicerForm.nozzleSizeMm}
                    onChange={(e) =>
                      setSlicerForm({ ...slicerForm, nozzleSizeMm: Number(e.target.value) })
                    }
                    className="w-full p-2.5 rounded-xl border border-border bg-[#F8FAFC]"
                  />
                </div>

                <div>
                  <label className="font-bold text-content-primary block mb-1">Layer (mm)</label>
                  <input
                    type="number"
                    step="0.02"
                    value={slicerForm.layerHeightMm}
                    onChange={(e) =>
                      setSlicerForm({ ...slicerForm, layerHeightMm: Number(e.target.value) })
                    }
                    className="w-full p-2.5 rounded-xl border border-border bg-[#F8FAFC]"
                  />
                </div>

                <div>
                  <label className="font-bold text-content-primary block mb-1">Infill (%)</label>
                  <input
                    type="number"
                    value={slicerForm.infillPercentage}
                    onChange={(e) =>
                      setSlicerForm({ ...slicerForm, infillPercentage: Number(e.target.value) })
                    }
                    className="w-full p-2.5 rounded-xl border border-border bg-[#F8FAFC]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="font-bold text-content-primary block mb-1">Print Temp (°C)</label>
                  <input
                    type="number"
                    value={slicerForm.printTempC}
                    onChange={(e) =>
                      setSlicerForm({ ...slicerForm, printTempC: Number(e.target.value) })
                    }
                    className="w-full p-2.5 rounded-xl border border-border bg-[#F8FAFC]"
                  />
                </div>

                <div>
                  <label className="font-bold text-content-primary block mb-1">Bed Temp (°C)</label>
                  <input
                    type="number"
                    value={slicerForm.bedTempC}
                    onChange={(e) =>
                      setSlicerForm({ ...slicerForm, bedTempC: Number(e.target.value) })
                    }
                    className="w-full p-2.5 rounded-xl border border-border bg-[#F8FAFC]"
                  />
                </div>

                <div>
                  <label className="font-bold text-content-primary block mb-1">Slicer Tool</label>
                  <input
                    type="text"
                    value={slicerForm.slicerSoftware}
                    onChange={(e) =>
                      setSlicerForm({ ...slicerForm, slicerSoftware: e.target.value })
                    }
                    className="w-full p-2.5 rounded-xl border border-border bg-[#F8FAFC]"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-content-primary block mb-1">Production Notes</label>
                <textarea
                  rows={2}
                  value={slicerForm.productionNotes}
                  onChange={(e) =>
                    setSlicerForm({ ...slicerForm, productionNotes: e.target.value })
                  }
                  className="w-full p-2.5 rounded-xl border border-border bg-[#F8FAFC]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-border">
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  className="px-4 py-2 rounded-xl border border-border text-content-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-primary text-white font-bold"
                >
                  Save Slicer Settings
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ---------------------------------------------------- */}
      {/* MODAL 3: 8-POINT QUALITY INSPECTION CHECKLIST */}
      {/* ---------------------------------------------------- */}
      {activeModal === "inspection" && selectedJob && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-surface rounded-2xl border border-border max-w-lg w-full p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <h3 className="font-extrabold text-base text-content-primary flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-orange-600" />
                  <span>8-Point Quality Inspection Checklist</span>
                </h3>
                <p className="text-xs text-content-secondary">
                  Job {selectedJob.job_number} • Order: {selectedJob.order_number}
                </p>
              </div>
              <button onClick={() => setActiveModal(null)} className="text-content-secondary">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={submitQualityInspection} className="space-y-3.5 text-xs">
              <div className="space-y-2 bg-slate-50 p-3.5 rounded-xl border border-border">
                <span className="text-[11px] font-bold text-content-secondary uppercase tracking-wider block">
                  Inspection Points (Staff Verified)
                </span>

                <div className="grid grid-cols-2 gap-2">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={inspectionForm.checklist.dimensions_verified}
                      onChange={(e) =>
                        setInspectionForm({
                          ...inspectionForm,
                          checklist: {
                            ...inspectionForm.checklist,
                            dimensions_verified: e.target.checked,
                          },
                        })
                      }
                      className="rounded text-primary focus:ring-primary"
                    />
                    <span>Dimensions Verified (Caliper)</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={inspectionForm.checklist.surface_finish_checked}
                      onChange={(e) =>
                        setInspectionForm({
                          ...inspectionForm,
                          checklist: {
                            ...inspectionForm.checklist,
                            surface_finish_checked: e.target.checked,
                          },
                        })
                      }
                      className="rounded text-primary focus:ring-primary"
                    />
                    <span>Surface Finish Checked</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={inspectionForm.checklist.no_visible_cracks}
                      onChange={(e) =>
                        setInspectionForm({
                          ...inspectionForm,
                          checklist: {
                            ...inspectionForm.checklist,
                            no_visible_cracks: e.target.checked,
                          },
                        })
                      }
                      className="rounded text-primary focus:ring-primary"
                    />
                    <span>No Visible Cracks</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={inspectionForm.checklist.no_layer_defects}
                      onChange={(e) =>
                        setInspectionForm({
                          ...inspectionForm,
                          checklist: {
                            ...inspectionForm.checklist,
                            no_layer_defects: e.target.checked,
                          },
                        })
                      }
                      className="rounded text-primary focus:ring-primary"
                    />
                    <span>No Layer Line Shifts</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={inspectionForm.checklist.correct_color}
                      onChange={(e) =>
                        setInspectionForm({
                          ...inspectionForm,
                          checklist: {
                            ...inspectionForm.checklist,
                            correct_color: e.target.checked,
                          },
                        })
                      }
                      className="rounded text-primary focus:ring-primary"
                    />
                    <span>Correct Filament Shade</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={inspectionForm.checklist.correct_quantity}
                      onChange={(e) =>
                        setInspectionForm({
                          ...inspectionForm,
                          checklist: {
                            ...inspectionForm.checklist,
                            correct_quantity: e.target.checked,
                          },
                        })
                      }
                      className="rounded text-primary focus:ring-primary"
                    />
                    <span>Correct Part Quantity</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={inspectionForm.checklist.functional_fit_checked}
                      onChange={(e) =>
                        setInspectionForm({
                          ...inspectionForm,
                          checklist: {
                            ...inspectionForm.checklist,
                            functional_fit_checked: e.target.checked,
                          },
                        })
                      }
                      className="rounded text-primary focus:ring-primary"
                    />
                    <span>Functional Fit & Assembly</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={inspectionForm.checklist.packaging_inspected}
                      onChange={(e) =>
                        setInspectionForm({
                          ...inspectionForm,
                          checklist: {
                            ...inspectionForm.checklist,
                            packaging_inspected: e.target.checked,
                          },
                        })
                      }
                      className="rounded text-primary focus:ring-primary"
                    />
                    <span>Packaging Inspected</span>
                  </label>
                </div>
              </div>

              <div>
                <label className="font-bold text-content-primary block mb-1">
                  Inspection Decision
                </label>
                <select
                  value={inspectionForm.status}
                  onChange={(e) =>
                    setInspectionForm({
                      ...inspectionForm,
                      status: e.target.value as "passed" | "failed" | "rework_required",
                    })
                  }
                  className="w-full p-2.5 rounded-xl border border-border bg-[#F8FAFC] font-bold"
                >
                  <option value="passed">PASS — Advance to Packaging</option>
                  <option value="rework_required">REQUEST REWORK — Return to Printing Queue</option>
                  <option value="failed">FAIL — Log Discard</option>
                </select>
              </div>

              <div>
                <label className="font-bold text-content-primary block mb-1">
                  Inspector Full Name
                </label>
                <input
                  type="text"
                  required
                  value={inspectionForm.inspectorName}
                  onChange={(e) =>
                    setInspectionForm({ ...inspectionForm, inspectorName: e.target.value })
                  }
                  className="w-full p-2.5 rounded-xl border border-border bg-[#F8FAFC]"
                />
              </div>

              <div>
                <label className="font-bold text-content-primary block mb-1">
                  Inspection Notes & Tolerance Measurements
                </label>
                <textarea
                  rows={2}
                  value={inspectionForm.inspectionNotes}
                  onChange={(e) =>
                    setInspectionForm({ ...inspectionForm, inspectionNotes: e.target.value })
                  }
                  className="w-full p-2.5 rounded-xl border border-border bg-[#F8FAFC]"
                />
              </div>

              {inspectionForm.status === "rework_required" && (
                <div>
                  <label className="font-bold text-red-700 block mb-1">
                    Rework Instructions for Operator
                  </label>
                  <textarea
                    rows={2}
                    required
                    value={inspectionForm.reworkInstructions}
                    onChange={(e) =>
                      setInspectionForm({ ...inspectionForm, reworkInstructions: e.target.value })
                    }
                    placeholder="e.g. Increase bed temperature by 5C to mitigate corner warping."
                    className="w-full p-2.5 rounded-xl border border-red-200 bg-red-50 text-red-900"
                  />
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2 border-t border-border">
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  className="px-4 py-2 rounded-xl border border-border text-content-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-orange-600 text-white font-bold hover:bg-orange-700"
                >
                  Save Quality Inspection
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ---------------------------------------------------- */}
      {/* MODAL 4: COMPLETE JOB & DEDUCT ACTUAL MATERIAL */}
      {/* ---------------------------------------------------- */}
      {activeModal === "complete" && selectedJob && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-surface rounded-2xl border border-border max-w-md w-full p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <h3 className="font-extrabold text-base text-content-primary">
                  Confirm Actual Consumption & Complete
                </h3>
                <p className="text-xs text-content-secondary">
                  Job {selectedJob.job_number} • Order: {selectedJob.order_number}
                </p>
              </div>
              <button onClick={() => setActiveModal(null)} className="text-content-secondary">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 text-emerald-900 text-xs leading-relaxed">
              <strong>Confirmed Inventory Deduction:</strong> This records actual material weighed on
              scale upon build plate removal. Material will be subtracted from the workshop stock
              ledger.
            </div>

            <form onSubmit={submitJobCompletion} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-content-primary block mb-1">
                    Actual Weighed Material (g)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    required
                    value={completeForm.actualMaterialGrams}
                    onChange={(e) =>
                      setCompleteForm({
                        ...completeForm,
                        actualMaterialGrams: Number(e.target.value),
                      })
                    }
                    className="w-full p-2.5 rounded-xl border border-border bg-[#F8FAFC]"
                  />
                </div>

                <div>
                  <label className="font-bold text-content-primary block mb-1">
                    Actual Print Duration (Hours)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    required
                    value={completeForm.actualPrintTimeHours}
                    onChange={(e) =>
                      setCompleteForm({
                        ...completeForm,
                        actualPrintTimeHours: Number(e.target.value),
                      })
                    }
                    className="w-full p-2.5 rounded-xl border border-border bg-[#F8FAFC]"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-content-primary block mb-1">
                  Operator / Staff Name
                </label>
                <input
                  type="text"
                  required
                  value={completeForm.staffName}
                  onChange={(e) =>
                    setCompleteForm({ ...completeForm, staffName: e.target.value })
                  }
                  className="w-full p-2.5 rounded-xl border border-border bg-[#F8FAFC]"
                />
              </div>

              <div>
                <label className="font-bold text-content-primary block mb-1">Closing Notes</label>
                <textarea
                  rows={2}
                  value={completeForm.notes}
                  onChange={(e) => setCompleteForm({ ...completeForm, notes: e.target.value })}
                  placeholder="e.g. Tree supports removed cleanly with flush cutters."
                  className="w-full p-2.5 rounded-xl border border-border bg-[#F8FAFC]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-border">
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  className="px-4 py-2 rounded-xl border border-border text-content-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-emerald-600 text-white font-bold hover:bg-emerald-700"
                >
                  Deduct Stock & Complete
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ---------------------------------------------------- */}
      {/* MODAL 5: LOG FAILED PRINT / WASTAGE */}
      {/* ---------------------------------------------------- */}
      {activeModal === "failure" && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-surface rounded-2xl border border-border max-w-md w-full p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <h3 className="font-extrabold text-base text-content-primary flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-red-600" />
                  <span>Log Scrap & Failed Print Wastage</span>
                </h3>
                <p className="text-xs text-content-secondary">
                  Audits internal spoilage without exposing failure costs to customers.
                </p>
              </div>
              <button onClick={() => setActiveModal(null)} className="text-content-secondary">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={submitFailedPrint} className="space-y-3.5 text-xs">
              <div>
                <label className="font-bold text-content-primary block mb-1">Order Number</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. FR-ORD-00101"
                  value={failureForm.orderNumber}
                  onChange={(e) => setFailureForm({ ...failureForm, orderNumber: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-border bg-[#F8FAFC]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-content-primary block mb-1">Printer</label>
                  <select
                    value={failureForm.printerId}
                    onChange={(e) => setFailureForm({ ...failureForm, printerId: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-border bg-[#F8FAFC]"
                  >
                    <option value="">Select Printer</option>
                    {printers.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="font-bold text-content-primary block mb-1">Material Type</label>
                  <select
                    value={failureForm.materialType}
                    onChange={(e) =>
                      setFailureForm({ ...failureForm, materialType: e.target.value })
                    }
                    className="w-full p-2.5 rounded-xl border border-border bg-[#F8FAFC]"
                  >
                    <option value="PLA">PLA</option>
                    <option value="PLA+">PLA+</option>
                    <option value="PETG">PETG</option>
                    <option value="ABS">ABS</option>
                    <option value="TPU">TPU</option>
                    <option value="Resin">Resin</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-content-primary block mb-1">
                    Wasted Filament (g)
                  </label>
                  <input
                    type="number"
                    step="1"
                    required
                    value={failureForm.wastedGrams}
                    onChange={(e) =>
                      setFailureForm({ ...failureForm, wastedGrams: Number(e.target.value) })
                    }
                    className="w-full p-2.5 rounded-xl border border-border bg-[#F8FAFC]"
                  />
                </div>

                <div>
                  <label className="font-bold text-content-primary block mb-1">Failure Reason</label>
                  <select
                    value={failureForm.failureReason}
                    onChange={(e) =>
                      setFailureForm({
                        ...failureForm,
                        failureReason: e.target.value as FailedPrint["failure_reason"],
                      })
                    }
                    className="w-full p-2.5 rounded-xl border border-border bg-[#F8FAFC]"
                  >
                    <option value="bed_adhesion">Bed Adhesion Loss / Detachment</option>
                    <option value="layer_shift">Layer Shift (Mechanical / Belt)</option>
                    <option value="nozzle_clog">Nozzle Clog / Heat Creep</option>
                    <option value="power_outage">Power Outage / Thermal Runaway</option>
                    <option value="dimension_error">Dimensional Tolerance Error</option>
                    <option value="material_defect">Material / Spool Snag</option>
                    <option value="user_cancellation">Order Cancelled Mid-Print</option>
                    <option value="other">Other</option>
                  </select>
                </div>
              </div>

              <label className="flex items-center gap-2 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={failureForm.reprintRequired}
                  onChange={(e) =>
                    setFailureForm({ ...failureForm, reprintRequired: e.target.checked })
                  }
                  className="rounded text-primary focus:ring-primary"
                />
                <span className="font-bold text-content-primary">
                  Immediate Reprint Required on Fleet
                </span>
              </label>

              <div>
                <label className="font-bold text-content-primary block mb-1">
                  Technician Notes
                </label>
                <textarea
                  rows={2}
                  value={failureForm.staffNotes}
                  onChange={(e) => setFailureForm({ ...failureForm, staffNotes: e.target.value })}
                  placeholder="Describe root cause and corrective action."
                  className="w-full p-2.5 rounded-xl border border-border bg-[#F8FAFC]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-border">
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  className="px-4 py-2 rounded-xl border border-border text-content-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-red-600 text-white font-bold hover:bg-red-700"
                >
                  Record Wastage & Update Inventory
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ---------------------------------------------------- */}
      {/* MODAL 6: CREATE NEW JOB CARD */}
      {/* ---------------------------------------------------- */}
      {activeModal === "newJob" && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-surface rounded-2xl border border-border max-w-md w-full p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <h3 className="font-extrabold text-base text-content-primary">
                  Create New 3D Print Job Card
                </h3>
                <p className="text-xs text-content-secondary">
                  Queue print job for slicing and machine assignment.
                </p>
              </div>
              <button onClick={() => setActiveModal(null)} className="text-content-secondary">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={submitNewJob} className="space-y-3.5 text-xs">
              <div>
                <label className="font-bold text-content-primary block mb-1">Order Number</label>
                <input
                  type="text"
                  required
                  value={newJobForm.orderNumber}
                  onChange={(e) => setNewJobForm({ ...newJobForm, orderNumber: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-border bg-[#F8FAFC]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-content-primary block mb-1">Customer Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Priya Sharma"
                    value={newJobForm.customerName}
                    onChange={(e) =>
                      setNewJobForm({ ...newJobForm, customerName: e.target.value })
                    }
                    className="w-full p-2.5 rounded-xl border border-border bg-[#F8FAFC]"
                  />
                </div>

                <div>
                  <label className="font-bold text-content-primary block mb-1">Customer Email</label>
                  <input
                    type="email"
                    required
                    placeholder="priya@example.com"
                    value={newJobForm.customerEmail}
                    onChange={(e) =>
                      setNewJobForm({ ...newJobForm, customerEmail: e.target.value })
                    }
                    className="w-full p-2.5 rounded-xl border border-border bg-[#F8FAFC]"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-content-primary block mb-1">3D Model Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Ergonomic Desk Cable Organizer"
                  value={newJobForm.modelName}
                  onChange={(e) => setNewJobForm({ ...newJobForm, modelName: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-border bg-[#F8FAFC]"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="font-bold text-content-primary block mb-1">Material</label>
                  <select
                    value={newJobForm.materialType}
                    onChange={(e) =>
                      setNewJobForm({ ...newJobForm, materialType: e.target.value })
                    }
                    className="w-full p-2.5 rounded-xl border border-border bg-[#F8FAFC]"
                  >
                    <option value="PLA">PLA</option>
                    <option value="PLA+">PLA+</option>
                    <option value="PETG">PETG</option>
                    <option value="ABS">ABS</option>
                    <option value="TPU">TPU</option>
                    <option value="Resin">Resin</option>
                  </select>
                </div>

                <div>
                  <label className="font-bold text-content-primary block mb-1">Colour</label>
                  <input
                    type="text"
                    value={newJobForm.color}
                    onChange={(e) => setNewJobForm({ ...newJobForm, color: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-border bg-[#F8FAFC]"
                  />
                </div>

                <div>
                  <label className="font-bold text-content-primary block mb-1">Quantity</label>
                  <input
                    type="number"
                    min="1"
                    value={newJobForm.quantity}
                    onChange={(e) =>
                      setNewJobForm({ ...newJobForm, quantity: Number(e.target.value) })
                    }
                    className="w-full p-2.5 rounded-xl border border-border bg-[#F8FAFC]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-content-primary block mb-1">
                    Est. Filament (g)
                  </label>
                  <input
                    type="number"
                    value={newJobForm.estimatedMaterialGrams}
                    onChange={(e) =>
                      setNewJobForm({
                        ...newJobForm,
                        estimatedMaterialGrams: Number(e.target.value),
                      })
                    }
                    className="w-full p-2.5 rounded-xl border border-border bg-[#F8FAFC]"
                  />
                </div>

                <div>
                  <label className="font-bold text-content-primary block mb-1">
                    Est. Print Hours
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    value={newJobForm.estimatedPrintTimeHours}
                    onChange={(e) =>
                      setNewJobForm({
                        ...newJobForm,
                        estimatedPrintTimeHours: Number(e.target.value),
                      })
                    }
                    className="w-full p-2.5 rounded-xl border border-border bg-[#F8FAFC]"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-content-primary block mb-1">
                  Assign 3D Printer
                </label>
                <select
                  value={newJobForm.printerId}
                  onChange={(e) => setNewJobForm({ ...newJobForm, printerId: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-border bg-[#F8FAFC]"
                >
                  <option value="">Unassigned (Queue first)</option>
                  {printers.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.status})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-border">
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  className="px-4 py-2 rounded-xl border border-border text-content-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-primary text-white font-bold"
                >
                  Create Job Card
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

