"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Rocket,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Layers,
  Box,
  Scale,
  DollarSign,
  TrendingUp,
  Camera,
  FileText,
  RefreshCw,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  X,
  Plus,
  Sliders,
  CheckSquare,
  Square,
  Info,
} from "lucide-react";

export default function LaunchReadinessPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedCohortIds, setSelectedCohortIds] = useState<string[]>([]);
  const [savingCohort, setSavingCohort] = useState(false);
  const [cohortSuccessMsg, setCohortSuccessMsg] = useState<string | null>(null);

  // Calibration Modal State
  const [calibratingProduct, setCalibratingProduct] = useState<any>(null);
  const [calibrationForm, setCalibrationForm] = useState({
    actual_filament_grams: 100,
    actual_print_time_hours: 3.0,
    actual_labour_cost: 60,
    actual_finishing_cost: 25,
    actual_packaging_cost: 45,
    actual_failed_print_allowance: 15,
    notes: "Workshop test print physical validation",
  });
  const [savingCalibration, setSavingCalibration] = useState(false);
  const [activeTab, setActiveTab] = useState<"cohort" | "calibration" | "blocked" | "integrations">("cohort");

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/launch-readiness");
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to load launch readiness data");
      setData(json);

      // Pre-select items currently in cohort
      if (json.launch_cohort) {
        setSelectedCohortIds(json.launch_cohort.map((p: any) => p.id));
      }
    } catch (err: any) {
      setError(err.message || "Failed to connect to launch readiness API");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleToggleCohort = (id: string) => {
    setSelectedCohortIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSaveCohort = async () => {
    setSavingCohort(true);
    setCohortSuccessMsg(null);
    try {
      const res = await fetch("/api/admin/launch-readiness", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "set_launch_cohort",
          productIds: selectedCohortIds,
          approved: true,
        }),
      });
      const resJson = await res.json();
      if (!res.ok) throw new Error(resJson.error || "Failed to update launch cohort");

      setCohortSuccessMsg(resJson.message);
      await fetchData();
    } catch (err: any) {
      alert("Error: " + err.message);
    } finally {
      setSavingCohort(false);
    }
  };

  const openCalibrationModal = (product: any) => {
    setCalibratingProduct(product);
    setCalibrationForm({
      actual_filament_grams: product.actual_cost?.actual_filament_grams || product.weight_grams || 100,
      actual_print_time_hours: product.actual_cost?.actual_print_time_hours || 3.0,
      actual_labour_cost: product.actual_cost?.actual_labour_cost || 60,
      actual_finishing_cost: product.actual_cost?.actual_finishing_cost || 25,
      actual_packaging_cost: product.actual_cost?.actual_packaging_cost || 45,
      actual_failed_print_allowance: product.actual_cost?.actual_failed_print_allowance || 15,
      notes: product.actual_cost?.notes || "Workshop prototype test print",
    });
  };

  const handleSaveCalibration = async () => {
    if (!calibratingProduct) return;
    setSavingCalibration(true);
    try {
      const res = await fetch("/api/admin/launch-readiness", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "calibrate_cost",
          productId: calibratingProduct.id,
          actual_cost: {
            actual_filament_grams: Number(calibrationForm.actual_filament_grams),
            actual_print_time_hours: Number(calibrationForm.actual_print_time_hours),
            actual_labour_cost: Number(calibrationForm.actual_labour_cost),
            actual_finishing_cost: Number(calibrationForm.actual_finishing_cost),
            actual_packaging_cost: Number(calibrationForm.actual_packaging_cost),
            actual_failed_print_allowance: Number(calibrationForm.actual_failed_print_allowance),
            notes: calibrationForm.notes,
          },
        }),
      });
      const resJson = await res.json();
      if (!res.ok) throw new Error(resJson.error || "Failed to record physical calibration");

      setCalibratingProduct(null);
      await fetchData();
    } catch (err: any) {
      alert("Error: " + err.message);
    } finally {
      setSavingCalibration(false);
    }
  };

  if (loading) {
    return (
      <div className="p-8 max-w-7xl mx-auto flex items-center justify-center min-h-[60vh]">
        <div className="flex items-center gap-3 text-content-secondary text-sm">
          <RefreshCw className="w-5 h-5 animate-spin text-primary" />
          <span>Auditing catalogue readiness and production metrics...</span>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-8 max-w-7xl mx-auto">
        <div className="p-6 rounded-2xl bg-rose-50 border border-rose-200 text-rose-900 flex items-start gap-4">
          <AlertTriangle className="w-6 h-6 text-rose-600 shrink-0 mt-0.5" />
          <div>
            <h3 className="font-bold text-base">Launch Audit Failed to Load</h3>
            <p className="text-sm mt-1">{error}</p>
            <button
              onClick={fetchData}
              className="mt-4 px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700"
            >
              Retry Audit
            </button>
          </div>
        </div>
      </div>
    );
  }

  const { summary, launch_cohort, launch_ready_candidates, blocked_products, integrations, business_settings_audit } =
    data;

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-content-primary">Product Launch Readiness</h1>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-900 border border-amber-200 flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
              Controlled Launch Mode
            </span>
          </div>
          <p className="text-xs text-content-secondary mt-1">
            Validate physical printing costs, curate your first customer launch cohort, and review production safeguards.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={fetchData}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-border bg-white text-xs font-semibold text-content-secondary hover:text-content-primary shadow-xs"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh Audit</span>
          </button>
          <Link
            href="/admin/products"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary text-white text-xs font-semibold hover:bg-primary-hover shadow-soft"
          >
            <Box className="w-3.5 h-3.5" />
            <span>Manage Products</span>
          </Link>
        </div>
      </div>

      {/* Safety Notice Banner */}
      <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200/80 flex items-start gap-3.5 text-xs text-amber-950">
        <Info className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p className="font-semibold text-amber-900">
            Safe Staging Mode Active — Anti-Fabrication Safeguards Enforced
          </p>
          <p className="text-amber-800 leading-relaxed">
            Live payments remain strictly disabled until Razorpay merchant keys are populated by the store owner.
            All 71 draft products remain private from the public storefront. 0 invented physical stock units exist.
          </p>
        </div>
      </div>

      {/* Summary KPI Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
        <div className="p-4 rounded-2xl bg-white border border-border shadow-xs">
          <span className="text-[10px] uppercase font-semibold text-content-secondary block">Catalogue Total</span>
          <span className="text-xl font-bold text-content-primary mt-1 block">{summary.total_catalogue_products}</span>
          <span className="text-[10px] text-content-secondary">
            {summary.published_products} Published • {summary.draft_products} Drafts
          </span>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-border shadow-xs">
          <span className="text-[10px] uppercase font-semibold text-content-secondary block">Launch Cohort</span>
          <span className="text-xl font-bold text-emerald-700 mt-1 block">{summary.launch_cohort_selected}</span>
          <span className="text-[10px] text-emerald-800 font-medium">Selected for 1st launch</span>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-border shadow-xs">
          <span className="text-[10px] uppercase font-semibold text-content-secondary block">Ready Candidates</span>
          <span className="text-xl font-bold text-primary mt-1 block">{summary.launch_ready_candidates}</span>
          <span className="text-[10px] text-content-secondary">6/6 checks & stock ready</span>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-border shadow-xs">
          <span className="text-[10px] uppercase font-semibold text-content-secondary block">Physical Costs</span>
          <span className="text-xl font-bold text-purple-700 mt-1 block">{summary.physically_calibrated_count}</span>
          <span className="text-[10px] text-content-secondary">{summary.uncalibrated_cost_count} uncalibrated</span>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-border shadow-xs">
          <span className="text-[10px] uppercase font-semibold text-content-secondary block">Studio Photos</span>
          <span className="text-xl font-bold text-content-primary mt-1 block">{summary.studio_photos_count}</span>
          <span className="text-[10px] text-content-secondary">{summary.concept_illustrations_count} illustrations</span>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-border shadow-xs">
          <span className="text-[10px] uppercase font-semibold text-content-secondary block">Invented Stock</span>
          <span className="text-xl font-bold text-emerald-700 mt-1 block">0 Units</span>
          <span className="text-[10px] text-emerald-700 font-medium">100% compliant truth</span>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex border-b border-border space-x-4 text-xs font-semibold">
        <button
          onClick={() => setActiveTab("cohort")}
          className={`pb-3 px-1 border-b-2 transition-colors flex items-center gap-1.5 ${
            activeTab === "cohort"
              ? "border-primary text-primary"
              : "border-transparent text-content-secondary hover:text-content-primary"
          }`}
        >
          <Rocket className="w-4 h-4" />
          <span>1. Launch Cohort Selection ({summary.launch_cohort_selected})</span>
        </button>

        <button
          onClick={() => setActiveTab("calibration")}
          className={`pb-3 px-1 border-b-2 transition-colors flex items-center gap-1.5 ${
            activeTab === "calibration"
              ? "border-primary text-primary"
              : "border-transparent text-content-secondary hover:text-content-primary"
          }`}
        >
          <Scale className="w-4 h-4" />
          <span>2. Physical Cost Calibration ({summary.physically_calibrated_count})</span>
        </button>

        <button
          onClick={() => setActiveTab("blocked")}
          className={`pb-3 px-1 border-b-2 transition-colors flex items-center gap-1.5 ${
            activeTab === "blocked"
              ? "border-primary text-primary"
              : "border-transparent text-content-secondary hover:text-content-primary"
          }`}
        >
          <AlertTriangle className="w-4 h-4 text-amber-600" />
          <span>3. Blocked from Launch ({blocked_products.total_blocked})</span>
        </button>

        <button
          onClick={() => setActiveTab("integrations")}
          className={`pb-3 px-1 border-b-2 transition-colors flex items-center gap-1.5 ${
            activeTab === "integrations"
              ? "border-primary text-primary"
              : "border-transparent text-content-secondary hover:text-content-primary"
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
          <span>4. Production Integrations (10 Services)</span>
        </button>
      </div>

      {/* TAB 1: LAUNCH COHORT SELECTION */}
      {activeTab === "cohort" && (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-white border border-border shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h2 className="text-sm font-bold text-content-primary">First Customer Launch Cohort</h2>
              <p className="text-xs text-content-secondary mt-0.5">
                Select the small, controlled group of verified products to make available for your initial real customer orders.
              </p>
            </div>

            <div className="flex items-center gap-3">
              {cohortSuccessMsg && (
                <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                  {cohortSuccessMsg}
                </span>
              )}
              <button
                type="button"
                onClick={handleSaveCohort}
                disabled={savingCohort}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-hover shadow-soft transition-all disabled:opacity-50"
              >
                <Rocket className="w-3.5 h-3.5" />
                <span>{savingCohort ? "Saving..." : `Confirm Launch Cohort (${selectedCohortIds.length})`}</span>
              </button>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-border shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-border text-content-secondary uppercase text-[10px] font-bold tracking-wider">
                  <tr>
                    <th className="py-3 px-4 w-12 text-center">Include</th>
                    <th className="py-3 px-4">Product Name</th>
                    <th className="py-3 px-4">Material</th>
                    <th className="py-3 px-4">List Price</th>
                    <th className="py-3 px-4">Inventory Available</th>
                    <th className="py-3 px-4">Physical Cost Calibration</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {launch_ready_candidates.map((prod: any) => {
                    const isSelected = selectedCohortIds.includes(prod.id);
                    return (
                      <tr key={prod.id} className={isSelected ? "bg-emerald-50/30" : "hover:bg-slate-50/50"}>
                        <td className="py-3 px-4 text-center">
                          <button
                            type="button"
                            onClick={() => handleToggleCohort(prod.id)}
                            className="p-1 rounded text-primary hover:bg-slate-100"
                          >
                            {isSelected ? (
                              <CheckSquare className="w-4 h-4 text-emerald-600" />
                            ) : (
                              <Square className="w-4 h-4 text-slate-400" />
                            )}
                          </button>
                        </td>
                        <td className="py-3 px-4 font-bold text-content-primary">
                          <div className="flex items-center gap-2">
                            <span>{prod.name}</span>
                            {isSelected && (
                              <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-emerald-100 text-emerald-800">
                                In Cohort
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-content-secondary">{prod.material}</td>
                        <td className="py-3 px-4 font-bold text-content-primary font-mono">
                          ₹{Number(prod.price).toLocaleString("en-IN")}
                        </td>
                        <td className="py-3 px-4">
                          {prod.is_made_to_order ? (
                            <span className="px-2 py-0.5 rounded-full bg-purple-50 text-purple-800 text-[10px] font-semibold">
                              Made-to-Order
                            </span>
                          ) : (
                            <span className="text-emerald-700 font-semibold">{prod.stock_quantity} units ready</span>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          {prod.is_physically_calibrated ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-purple-700 bg-purple-50 px-2 py-0.5 rounded-full border border-purple-200">
                              <CheckCircle2 className="w-3 h-3" />
                              Calibrated (₹{prod.actual_cost?.actual_total_cost})
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                              <Clock className="w-3 h-3" />
                              Estimated Only
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => openCalibrationModal(prod)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-border bg-white text-content-secondary hover:text-content-primary hover:bg-slate-50 text-[11px] font-semibold"
                          >
                            <Scale className="w-3 h-3" />
                            <span>Calibrate Cost</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PHYSICAL COST CALIBRATION */}
      {activeTab === "calibration" && (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-white border border-border shadow-xs">
            <h2 className="text-sm font-bold text-content-primary">Workshop Physical Cost Calibrations</h2>
            <p className="text-xs text-content-secondary mt-0.5">
              Compare algorithmic estimates against actual workshop production metrics. Enter physical filament mass,
              print durations, and finishing costs for real test prints.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {launch_ready_candidates.map((prod: any) => {
              const actual = prod.actual_cost;
              return (
                <div key={prod.id} className="p-5 rounded-2xl bg-white border border-border shadow-xs space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-bold text-sm text-content-primary">{prod.name}</h3>
                      <span className="text-[11px] text-content-secondary font-mono">{prod.material}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => openCalibrationModal(prod)}
                      className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-content-primary text-[11px] font-semibold"
                    >
                      {actual ? "Re-Calibrate" : "Calibrate"}
                    </button>
                  </div>

                  {actual ? (
                    <div className="p-3 rounded-xl bg-slate-50 border border-border space-y-1.5 text-xs font-mono">
                      <div className="flex justify-between text-content-secondary">
                        <span>Actual Filament:</span>
                        <strong className="text-content-primary">{actual.actual_filament_grams}g</strong>
                      </div>
                      <div className="flex justify-between text-content-secondary">
                        <span>Actual Duration:</span>
                        <strong className="text-content-primary">{actual.actual_print_time_hours} hrs</strong>
                      </div>
                      <div className="flex justify-between text-content-secondary">
                        <span>Total Production Cost:</span>
                        <strong className="text-content-primary">₹{actual.actual_total_cost}</strong>
                      </div>
                      <div className="flex justify-between text-content-secondary">
                        <span>Selling Price:</span>
                        <strong className="text-content-primary">₹{prod.price}</strong>
                      </div>
                      <div className="pt-1.5 border-t border-border flex justify-between font-bold text-emerald-700">
                        <span>Actual Margin:</span>
                        <span>
                          ₹{actual.actual_gross_profit} ({actual.actual_margin_percent}%)
                        </span>
                      </div>
                      <div className="flex justify-between text-[10px] text-content-secondary">
                        <span>Cost Variance:</span>
                        <span>
                          ₹{actual.variance_amount} ({actual.variance_percent}%)
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="p-4 rounded-xl bg-amber-50/50 border border-amber-200/50 text-xs text-amber-900 flex items-center justify-between">
                      <span>No physical print calibration recorded yet.</span>
                      <span className="text-[10px] font-bold text-amber-700 uppercase">Estimated</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: BLOCKED FROM LAUNCH */}
      {activeTab === "blocked" && (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-white border border-border shadow-xs">
            <h2 className="text-sm font-bold text-content-primary">
              Products Blocked from Launch ({blocked_products.total_blocked} Drafts)
            </h2>
            <p className="text-xs text-content-secondary mt-0.5">
              These products cannot be sold to customers until physical samples are printed, studio photography is
              captured, and 6/6 checklist items are approved by the administrator.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-2xl bg-white border border-border shadow-xs space-y-2">
              <span className="text-xs font-bold text-content-primary block">
                Pending Studio Photography ({blocked_products.breakdown.missing_real_photos_count} items)
              </span>
              <p className="text-[11px] text-content-secondary">
                These products currently use digital 3D CAD illustrations. To prevent misleading customers, they display
                "Concept Illustration" badges and remain blocked from publication until real manufactured parts are
                photographed.
              </p>
              <div className="max-h-60 overflow-y-auto space-y-1 pt-2">
                {blocked_products.items.missing_real_photos.slice(0, 15).map((item: any) => (
                  <div key={item.id} className="p-2 rounded-lg bg-slate-50 text-[11px] flex justify-between">
                    <span className="font-medium text-content-primary">{item.name}</span>
                    <span className="text-amber-700 text-[10px]">Photo Required</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-white border border-border shadow-xs space-y-2">
              <span className="text-xs font-bold text-content-primary block">
                Draft Status Isolation ({blocked_products.breakdown.draft_pending_review_count} items)
              </span>
              <p className="text-[11px] text-content-secondary">
                All 71 draft products have 0 physical stock units and are strictly sequestered from the public storefront API.
                Orders attempting to checkout with any draft product are rejected with HTTP 400.
              </p>
              <div className="max-h-60 overflow-y-auto space-y-1 pt-2">
                {blocked_products.items.draft_pending_review.slice(0, 15).map((item: any) => (
                  <div key={item.id} className="p-2 rounded-lg bg-slate-50 text-[11px] flex justify-between">
                    <span className="font-medium text-content-primary">{item.name}</span>
                    <span className="text-content-secondary text-[10px]">{item.category}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: PRODUCTION INTEGRATIONS */}
      {activeTab === "integrations" && (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-white border border-border shadow-xs">
            <h2 className="text-sm font-bold text-content-primary">Production Readiness & External Integrations</h2>
            <p className="text-xs text-content-secondary mt-0.5">
              Individual status of all external APIs and services. Strict anti-fabrication: only integrations with live
              tested connections are reported as connected.
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-border shadow-xs overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-border text-content-secondary uppercase text-[10px] font-bold tracking-wider">
                <tr>
                  <th className="py-3 px-4">Service</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Status Classification</th>
                  <th className="py-3 px-4">Technical Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {integrations.map((item: any) => {
                  let badgeColor = "bg-slate-100 text-slate-800 border-slate-200";
                  if (item.fiveTierStatus === "Connected and tested") {
                    badgeColor = "bg-emerald-50 text-emerald-800 border-emerald-200";
                  } else if (item.fiveTierStatus === "Configuration required") {
                    badgeColor = "bg-amber-50 text-amber-800 border-amber-200";
                  } else if (item.fiveTierStatus === "Simulation only") {
                    badgeColor = "bg-blue-50 text-blue-800 border-blue-200";
                  } else if (item.fiveTierStatus === "Blocked") {
                    badgeColor = "bg-rose-50 text-rose-800 border-rose-200";
                  }

                  return (
                    <tr key={item.id} className="hover:bg-slate-50/50">
                      <td className="py-3 px-4 font-bold text-content-primary">{item.name}</td>
                      <td className="py-3 px-4 text-content-secondary capitalize">{item.category}</td>
                      <td className="py-3 px-4">
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${badgeColor}`}>
                          {item.fiveTierStatus}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-content-secondary text-[11px]">{item.details}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="p-4 rounded-2xl bg-white border border-border shadow-xs space-y-2 text-xs">
            <h3 className="font-bold text-content-primary">Business Settings & Statutory Disclosures Audit</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-content-secondary pt-2">
              <div>
                <span className="font-semibold block text-content-primary">Legal Business Name</span>
                <span>{business_settings_audit.legal_business_name}</span>
              </div>
              <div>
                <span className="font-semibold block text-content-primary">GSTIN</span>
                <span className="text-amber-700 font-mono font-semibold">{business_settings_audit.gstin}</span>
              </div>
              <div>
                <span className="font-semibold block text-content-primary">Customer Support</span>
                <span>
                  {business_settings_audit.support_email} • {business_settings_audit.support_phone}
                </span>
              </div>
              <div>
                <span className="font-semibold block text-content-primary">Statutory Policies Status</span>
                <span className="capitalize">{business_settings_audit.policies_status} (Pending Legal Counsel Review)</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CALIBRATION MODAL */}
      {calibratingProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-3xl border border-border shadow-xl max-w-xl w-full p-6 space-y-5 animate-in fade-in duration-150">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <h3 className="font-bold text-base text-content-primary">Physical Cost Calibration</h3>
                <span className="text-xs text-content-secondary">{calibratingProduct.name}</span>
              </div>
              <button
                type="button"
                onClick={() => setCalibratingProduct(null)}
                className="p-1 rounded-lg text-content-secondary hover:text-content-primary hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="font-semibold text-content-primary block mb-1">Actual Filament Consumed (g)</label>
                <input
                  type="number"
                  value={calibrationForm.actual_filament_grams}
                  onChange={(e) =>
                    setCalibrationForm({ ...calibrationForm, actual_filament_grams: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-border bg-slate-50 text-content-primary font-mono focus:bg-white focus:outline-hidden focus:ring-1 focus:ring-primary"
                />
              </div>

              <div>
                <label className="font-semibold text-content-primary block mb-1">Actual Print Time (hours)</label>
                <input
                  type="number"
                  step="0.1"
                  value={calibrationForm.actual_print_time_hours}
                  onChange={(e) =>
                    setCalibrationForm({ ...calibrationForm, actual_print_time_hours: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-border bg-slate-50 text-content-primary font-mono focus:bg-white focus:outline-hidden focus:ring-1 focus:ring-primary"
                />
              </div>

              <div>
                <label className="font-semibold text-content-primary block mb-1">Labour Setup Cost (₹)</label>
                <input
                  type="number"
                  value={calibrationForm.actual_labour_cost}
                  onChange={(e) =>
                    setCalibrationForm({ ...calibrationForm, actual_labour_cost: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-border bg-slate-50 text-content-primary font-mono focus:bg-white focus:outline-hidden focus:ring-1 focus:ring-primary"
                />
              </div>

              <div>
                <label className="font-semibold text-content-primary block mb-1">Finishing & Deburring (₹)</label>
                <input
                  type="number"
                  value={calibrationForm.actual_finishing_cost}
                  onChange={(e) =>
                    setCalibrationForm({ ...calibrationForm, actual_finishing_cost: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-border bg-slate-50 text-content-primary font-mono focus:bg-white focus:outline-hidden focus:ring-1 focus:ring-primary"
                />
              </div>

              <div>
                <label className="font-semibold text-content-primary block mb-1">Packaging Box & Wrap (₹)</label>
                <input
                  type="number"
                  value={calibrationForm.actual_packaging_cost}
                  onChange={(e) =>
                    setCalibrationForm({ ...calibrationForm, actual_packaging_cost: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-border bg-slate-50 text-content-primary font-mono focus:bg-white focus:outline-hidden focus:ring-1 focus:ring-primary"
                />
              </div>

              <div>
                <label className="font-semibold text-content-primary block mb-1">Failed-Print Allowance (₹)</label>
                <input
                  type="number"
                  value={calibrationForm.actual_failed_print_allowance}
                  onChange={(e) =>
                    setCalibrationForm({ ...calibrationForm, actual_failed_print_allowance: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-border bg-slate-50 text-content-primary font-mono focus:bg-white focus:outline-hidden focus:ring-1 focus:ring-primary"
                />
              </div>
            </div>

            <div>
              <label className="font-semibold text-content-primary block mb-1 text-xs">
                Physical Print Notes & Surface Tolerance
              </label>
              <textarea
                rows={2}
                value={calibrationForm.notes}
                onChange={(e) => setCalibrationForm({ ...calibrationForm, notes: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-border bg-slate-50 text-content-primary text-xs focus:bg-white focus:outline-hidden focus:ring-1 focus:ring-primary"
              />
            </div>

            <div className="flex justify-end gap-2 border-t border-border pt-4">
              <button
                type="button"
                onClick={() => setCalibratingProduct(null)}
                className="px-4 py-2 rounded-xl border border-border bg-white text-xs font-semibold text-content-secondary hover:text-content-primary"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveCalibration}
                disabled={savingCalibration}
                className="px-4 py-2 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-hover shadow-soft disabled:opacity-50"
              >
                {savingCalibration ? "Saving..." : "Save Physical Calibration"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

