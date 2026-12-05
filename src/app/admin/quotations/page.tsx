"use client";

import React, { useState, useEffect } from "react";
import {
  Receipt,
  Plus,
  Clock,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  TrendingUp,
  ShieldCheck,
  Eye,
  FileCheck,
  RefreshCw,
  Sparkles,
  Info,
} from "lucide-react";
import Link from "next/link";
import { AdminQuoteBreakdown, CustomerSanitizedQuote } from "@/lib/quotationCostEngine";

export default function AdminQuotationsPage() {
  const [polymerType, setPolymerType] = useState("PLA");
  const [grams, setGrams] = useState("120");
  const [wastagePercent, setWastagePercent] = useState("5");
  const [printHours, setPrintHours] = useState("4");
  const [electricityCost, setElectricityCost] = useState("30");
  const [machineCost, setMachineCost] = useState("80");
  const [labourCost, setLabourCost] = useState("50");
  const [finishingCost, setFinishingCost] = useState("20");
  const [packagingCost, setPackagingCost] = useState("35");
  const [deliveryFee, setDeliveryFee] = useState("90");
  const [profitMarkup, setProfitMarkup] = useState("40");
  const [advancePercent, setAdvancePercent] = useState("50");
  const [manualOverride, setManualOverride] = useState("");
  const [customerName, setCustomerName] = useState("Akash Sharma");
  const [customerEmail, setCustomerEmail] = useState("akash.sharma@example.in");
  const [modelName, setModelName] = useState("Robotics Motor Mount Bracket");

  const [loading, setLoading] = useState(false);
  const [adminQuote, setAdminQuote] = useState<AdminQuoteBreakdown | null>(null);
  const [customerQuote, setCustomerQuote] = useState<CustomerSanitizedQuote | null>(null);
  const [activeTab, setActiveTab] = useState<"internal" | "customer">("internal");
  const [savedSuccess, setSavedSuccess] = useState(false);

  const calculateQuote = async (saveSnapshot = false) => {
    try {
      setLoading(true);
      setSavedSuccess(false);
      const res = await fetch("/api/quotations/calculate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          materialType: polymerType,
          grams: parseFloat(grams) || 0,
          wastagePercent: parseFloat(wastagePercent) || 0,
          printTimeHours: parseFloat(printHours) || 0,
          electricityCost: parseFloat(electricityCost) || 0,
          machineCost: parseFloat(machineCost) || 0,
          labourCost: parseFloat(labourCost) || 0,
          finishingCost: parseFloat(finishingCost) || 0,
          packagingCost: parseFloat(packagingCost) || 0,
          deliveryFee: parseFloat(deliveryFee) || 0,
          profitMarkupPercent: parseFloat(profitMarkup) || 0,
          advancePercentage: parseFloat(advancePercent) || 50,
          manualOverridePrice: manualOverride ? parseFloat(manualOverride) : null,
          customerName,
          customerEmail,
          modelName,
          saveSnapshot,
        }),
      });

      const data = await res.json();
      if (data.success) {
        setAdminQuote(data.quote);
        setCustomerQuote(data.customer_preview);
        if (saveSnapshot) {
          setSavedSuccess(true);
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    calculateQuote(false);
  }, [polymerType, grams, wastagePercent, printHours, electricityCost, machineCost, labourCost, finishingCost, packagingCost, deliveryFee, profitMarkup, advancePercent, manualOverride]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#DDF3E7] text-[#1e5631] uppercase tracking-wider">
              Dynamic Pricing Engine
            </span>
            <Link
              href="/admin/material-prices"
              className="text-xs text-primary hover:underline flex items-center gap-1 font-semibold"
            >
              <TrendingUp className="w-3 h-3" />
              View Market Prices
            </Link>
          </div>
          <h1 className="text-2xl font-extrabold text-content-primary tracking-tight mt-1">
            Quotation Management & Cost Engine
          </h1>
          <p className="text-xs text-content-secondary mt-1">
            Generate custom 3D printing estimates powered by daily Indian market polymer prices, 50% advance structures, and immutable cost snapshot logging.
          </p>
        </div>

        <button
          onClick={() => calculateQuote(true)}
          disabled={loading}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-semibold shadow-soft transition-colors disabled:opacity-60 shrink-0"
        >
          <FileCheck className="w-4 h-4" />
          <span>Save Quote & Freeze Snapshot</span>
        </button>
      </div>

      {savedSuccess && (
        <div className="p-4 rounded-xl bg-[#DDF3E7] text-[#1e5631] border border-[#c0e6d0] text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          <span>
            Quotation saved! Immutable cost snapshot created with frozen market reference rates.
          </span>
        </div>
      )}

      {/* Main Grid: Inputs + Output */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Calculation Inputs */}
        <div className="lg:col-span-5 bg-surface rounded-2xl border border-border p-5 shadow-soft space-y-4">
          <h2 className="text-sm font-bold text-content-primary border-b border-border pb-2.5 flex items-center justify-between">
            <span>Quotation Parameters</span>
            <span className="text-[11px] text-content-secondary font-normal">Step 1</span>
          </h2>

          <div className="space-y-3 text-xs">
            {/* Customer & Model */}
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block font-semibold text-content-primary mb-1">Customer</label>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-xl border border-border bg-[#FAFBFD]"
                />
              </div>
              <div>
                <label className="block font-semibold text-content-primary mb-1">Model / Part</label>
                <input
                  type="text"
                  value={modelName}
                  onChange={(e) => setModelName(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-xl border border-border bg-[#FAFBFD]"
                />
              </div>
            </div>

            {/* Polymer Selection */}
            <div>
              <label className="block font-semibold text-content-primary mb-1">
                Polymer Type (Pulls Approved Market Rate)
              </label>
              <select
                value={polymerType}
                onChange={(e) => setPolymerType(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-border bg-[#FAFBFD] font-bold text-primary focus:outline-none"
              >
                <option value="PLA">PLA (Polylactic Acid)</option>
                <option value="PETG">PETG (Glycol Co-polyester)</option>
                <option value="ABS">ABS (Acrylonitrile Butadiene Styrene)</option>
                <option value="ASA">ASA (UV-Resistant Acrylonitrile Styrene)</option>
                <option value="TPU">TPU (Thermoplastic Polyurethane 95A)</option>
                <option value="Nylon">Nylon (Engineering Polyamide)</option>
                <option value="Resin">Resin (405nm UV Photopolymer)</option>
              </select>
            </div>

            {/* Grams & Wastage */}
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block font-semibold text-content-primary mb-1">
                  Model Weight (grams)
                </label>
                <input
                  type="number"
                  min="1"
                  value={grams}
                  onChange={(e) => setGrams(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-xl border border-border bg-[#FAFBFD] font-mono font-bold"
                />
              </div>
              <div>
                <label className="block font-semibold text-content-primary mb-1">
                  Wastage / Support (%)
                </label>
                <input
                  type="number"
                  min="0"
                  value={wastagePercent}
                  onChange={(e) => setWastagePercent(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-xl border border-border bg-[#FAFBFD] font-mono"
                />
              </div>
            </div>

            {/* Operating Expenses */}
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-[11px] font-semibold text-content-secondary mb-1">
                  Print Hours
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  value={printHours}
                  onChange={(e) => setPrintHours(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-xl border border-border bg-[#FAFBFD]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-content-secondary mb-1">
                  Electricity (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  value={electricityCost}
                  onChange={(e) => setElectricityCost(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-xl border border-border bg-[#FAFBFD]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-content-secondary mb-1">
                  Machine Wear (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  value={machineCost}
                  onChange={(e) => setMachineCost(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-xl border border-border bg-[#FAFBFD]"
                />
              </div>
            </div>

            {/* Post-Processing */}
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-[11px] font-semibold text-content-secondary mb-1">
                  Labour / CAD (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  value={labourCost}
                  onChange={(e) => setLabourCost(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-xl border border-border bg-[#FAFBFD]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-content-secondary mb-1">
                  Finishing (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  value={finishingCost}
                  onChange={(e) => setFinishingCost(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-xl border border-border bg-[#FAFBFD]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-content-secondary mb-1">
                  Packaging (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  value={packagingCost}
                  onChange={(e) => setPackagingCost(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-xl border border-border bg-[#FAFBFD]"
                />
              </div>
            </div>

            {/* Delivery & Margin */}
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-[11px] font-semibold text-content-secondary mb-1">
                  Courier Fee (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  value={deliveryFee}
                  onChange={(e) => setDeliveryFee(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-xl border border-border bg-[#FAFBFD]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-content-secondary mb-1">
                  Markup (%)
                </label>
                <input
                  type="number"
                  min="0"
                  value={profitMarkup}
                  onChange={(e) => setProfitMarkup(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-xl border border-border bg-[#FAFBFD]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-content-secondary mb-1">
                  Advance (%)
                </label>
                <input
                  type="number"
                  min="10"
                  max="100"
                  value={advancePercent}
                  onChange={(e) => setAdvancePercent(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-xl border border-border bg-[#FAFBFD]"
                />
              </div>
            </div>

            {/* Manual Price Override */}
            <div className="pt-2 border-t border-border">
              <label className="block font-semibold text-content-primary mb-1">
                Admin Manual Price Override (₹)
                <span className="font-normal text-content-secondary ml-1">(Optional)</span>
              </label>
              <input
                type="number"
                placeholder="Leave blank for automatic suggested price"
                value={manualOverride}
                onChange={(e) => setManualOverride(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-border bg-[#FAFBFD] focus:outline-none focus:border-primary font-bold text-content-primary"
              />
              <span className="text-[10px] text-content-secondary mt-0.5 block">
                Allows admin to override selling price while internal production costs remain recorded.
              </span>
            </div>
          </div>
        </div>

        {/* Right: Quotation Output & Views */}
        <div className="lg:col-span-7 space-y-4">
          {/* Tab Selector: Internal Admin Breakdown vs Customer Clean View */}
          <div className="flex items-center gap-2 border-b border-border pb-2">
            <button
              onClick={() => setActiveTab("internal")}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
                activeTab === "internal"
                  ? "bg-accent-blue text-primary shadow-soft"
                  : "text-content-secondary hover:text-content-primary"
              }`}
            >
              Admin Internal Cost Audit
            </button>
            <button
              onClick={() => setActiveTab("customer")}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 ${
                activeTab === "customer"
                  ? "bg-accent-blue text-primary shadow-soft"
                  : "text-content-secondary hover:text-content-primary"
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              Customer Safe View (Zero Leakage)
            </button>
          </div>

          {/* TAB 1: INTERNAL ADMIN BREAKDOWN */}
          {activeTab === "internal" && adminQuote && (
            <div className="bg-surface rounded-2xl border border-border p-6 shadow-soft space-y-5 animate-in fade-in">
              {/* Warnings Banner */}
              {adminQuote.warnings.length > 0 && (
                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs space-y-1">
                  {adminQuote.warnings.map((w, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600" />
                      <span>{w}</span>
                    </div>
                  ))}
                </div>
              )}

              {/* Dynamic Market Reference Source */}
              <div className="p-3.5 rounded-xl bg-accent-blue/15 border border-accent-blue/40 flex items-center justify-between">
                <div>
                  <span className="text-[10px] uppercase font-bold text-primary tracking-wider block">
                    Market Price Source
                  </span>
                  <span className="text-xs font-bold text-content-primary">
                    {adminQuote.marketRateInfo.supplierName} ({adminQuote.marketRateInfo.materialBrand})
                  </span>
                  <span className="text-[11px] text-content-secondary block">
                    Approved Rate: ₹{adminQuote.costPerGramUsed}/g · Last verified {adminQuote.marketRateInfo.lastCheckedAt.split("T")[0]}
                  </span>
                </div>
                <div className="text-right">
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-[#DDF3E7] text-[#1e5631]">
                    <CheckCircle2 className="w-3 h-3" />
                    Approved
                  </span>
                </div>
              </div>

              {/* Detailed Cost Line Items */}
              <div className="space-y-2 text-xs divide-y divide-border">
                <div className="flex items-center justify-between py-1.5">
                  <span className="text-content-secondary">
                    Polymer Usage ({adminQuote.effectiveMaterialGrams}g effective @ ₹{adminQuote.costPerGramUsed}/g):
                  </span>
                  <span className="font-mono font-bold text-content-primary">
                    ₹{adminQuote.materialCost.toFixed(2)}
                  </span>
                </div>

                <div className="flex items-center justify-between py-1.5">
                  <span className="text-content-secondary">Electricity & Energy ({printHours} hrs):</span>
                  <span className="font-mono text-content-primary">₹{adminQuote.electricityCost.toFixed(2)}</span>
                </div>

                <div className="flex items-center justify-between py-1.5">
                  <span className="text-content-secondary">Machine Wear & Maintenance:</span>
                  <span className="font-mono text-content-primary">₹{adminQuote.machineCost.toFixed(2)}</span>
                </div>

                <div className="flex items-center justify-between py-1.5">
                  <span className="text-content-secondary">Labour, Slicing & Post-Finishing:</span>
                  <span className="font-mono text-content-primary">
                    ₹{(adminQuote.labourCost + adminQuote.finishingCost).toFixed(2)}
                  </span>
                </div>

                <div className="flex items-center justify-between py-1.5">
                  <span className="text-content-secondary">Protective Packaging:</span>
                  <span className="font-mono text-content-primary">₹{adminQuote.packagingCost.toFixed(2)}</span>
                </div>

                <div className="flex items-center justify-between py-2 font-bold bg-slate-50 px-2 rounded-lg">
                  <span className="text-content-primary">Total Internal Production Cost:</span>
                  <span className="font-mono text-content-primary">₹{adminQuote.totalProductionCost.toFixed(2)}</span>
                </div>

                <div className="flex items-center justify-between py-1.5 text-primary">
                  <span className="font-medium">Profit Markup (+{adminQuote.profitMarkupPercent}%):</span>
                  <span className="font-mono font-bold">₹{adminQuote.profitAmount.toFixed(2)}</span>
                </div>

                <div className="flex items-center justify-between py-1.5 text-content-secondary">
                  <span>Courier Delivery Charge:</span>
                  <span className="font-mono text-content-primary">₹{adminQuote.deliveryFee.toFixed(2)}</span>
                </div>
              </div>

              {/* Total Summary Box */}
              <div className="p-4 rounded-xl bg-[#FAFBFD] border border-border flex items-center justify-between">
                <div>
                  <span className="text-[11px] text-content-secondary uppercase font-semibold">
                    Total Quoted Price
                  </span>
                  <div className="text-2xl font-extrabold text-content-primary">
                    ₹{adminQuote.totalQuotedAmount.toLocaleString("en-IN")}
                  </div>
                  {adminQuote.isOverridden && (
                    <span className="text-[10px] text-amber-700 font-bold block">
                      * Manual Admin Price Override Active (Suggested: ₹{adminQuote.suggestedSellingPrice})
                    </span>
                  )}
                </div>

                <div className="text-right space-y-1">
                  <div className="text-xs">
                    <span className="text-content-secondary">50% Advance Required: </span>
                    <span className="font-bold text-[#1e5631]">
                      ₹{adminQuote.advanceAmountRequired.toLocaleString("en-IN")}
                    </span>
                  </div>
                  <div className="text-xs">
                    <span className="text-content-secondary">Balance on Completion: </span>
                    <span className="font-bold text-content-primary">
                      ₹{adminQuote.balanceAmountDue.toLocaleString("en-IN")}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: CUSTOMER SANITIZED VIEW (ZERO LEAKAGE) */}
          {activeTab === "customer" && customerQuote && (
            <div className="bg-surface rounded-2xl border border-border p-6 shadow-soft space-y-5 animate-in fade-in">
              <div className="p-3.5 rounded-xl bg-[#DDF3E7] border border-[#c0e6d0] flex items-center gap-2.5 text-xs text-[#1e5631] font-semibold">
                <ShieldCheck className="w-5 h-5 shrink-0" />
                <span>
                  Customer Privacy Active: Material purchase costs, electricity, machine depreciation, supplier names, and profit margins are completely stripped.
                </span>
              </div>

              <div className="border border-border rounded-xl p-5 space-y-4 bg-[#FAFBFD]">
                <div className="flex items-center justify-between border-b border-border pb-3">
                  <div>
                    <h3 className="font-extrabold text-base text-content-primary">VIFORGE 3D Quotation</h3>
                    <p className="text-xs text-content-secondary">Quote Ref: {customerQuote.quoteId}</p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-[#DDF3E7] text-[#1e5631] uppercase">
                    Official Estimate
                  </span>
                </div>

                <div className="text-xs space-y-1">
                  <p>
                    <span className="text-content-secondary">Client:</span>{" "}
                    <span className="font-semibold text-content-primary">{customerQuote.customerName}</span>
                  </p>
                  <p>
                    <span className="text-content-secondary">Service:</span>{" "}
                    <span className="font-semibold text-content-primary">
                      Custom 3D Printing ({customerQuote.materialType} Polymer)
                    </span>
                  </p>
                  <p>
                    <span className="text-content-secondary">Model:</span>{" "}
                    <span className="font-semibold text-content-primary">{customerQuote.modelName}</span>
                  </p>
                </div>

                <div className="border-t border-border pt-3 space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-content-secondary">3D Printing Fabrication:</span>
                    <span className="font-bold text-content-primary">
                      ₹{customerQuote.sellingPrice.toLocaleString("en-IN")}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-content-secondary">Courier Delivery & Insured Handling:</span>
                    <span className="font-bold text-content-primary">
                      ₹{customerQuote.deliveryFee.toLocaleString("en-IN")}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-border pt-2 text-sm font-extrabold text-content-primary">
                    <span>Total Estimate:</span>
                    <span>₹{customerQuote.totalAmount.toLocaleString("en-IN")}</span>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-accent-blue/15 border border-accent-blue/30 text-xs space-y-1">
                  <div className="flex justify-between font-bold text-primary">
                    <span>50% Advance to Begin Production:</span>
                    <span>₹{customerQuote.advanceAmountRequired.toLocaleString("en-IN")}</span>
                  </div>
                  <div className="flex justify-between text-content-secondary text-[11px]">
                    <span>Remaining Balance prior to dispatch:</span>
                    <span>₹{customerQuote.balanceAmountDue.toLocaleString("en-IN")}</span>
                  </div>
                  <div className="text-[10px] text-content-secondary pt-1 border-t border-accent-blue/20">
                    Estimate valid for {customerQuote.validDays} days from date of issue.
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
