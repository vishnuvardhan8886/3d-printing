"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  Activity,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  RefreshCw,
  Server,
  ShieldCheck,
  CreditCard,
  Mail,
  Truck,
  Printer,
  Calendar,
  Database,
  ExternalLink,
  Lock,
  Layers,
  ArrowRight,
} from "lucide-react";

interface IntegrationReadiness {
  id: string;
  name: string;
  category: "database" | "payment" | "communication" | "supply_chain" | "hardware" | "devops";
  status: "connected" | "test_successful" | "configuration_missing" | "connection_failed" | "simulated" | "not_tested";
  displayStatus: string;
  mode: "real_service" | "sandbox_test" | "local_simulation" | "unconfigured";
  lastTested: string;
  message: string;
  missingConfig?: string[];
  details?: Record<string, any>;
  setupGuide?: string;
}

interface ReadinessData {
  overallStatus: "ready_for_launch" | "staging_ready" | "configuration_required" | "degraded";
  testedAt: string;
  environment: string;
  integrations: IntegrationReadiness[];
  summary: {
    total: number;
    connected: number;
    testSuccessful: number;
    configurationMissing: number;
    connectionFailed: number;
    simulated: number;
    notTested: number;
  };
}

export default function SystemHealthPage() {
  const [data, setData] = useState<ReadinessData | null>(null);
  const [loading, setLoading] = useState(true);
  const [probing, setProbing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>("all");

  const fetchHealth = async (isProbe = false) => {
    if (isProbe) setProbing(true);
    else setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/admin/system/health");
      const json = await res.json();
      if (json.success && json.readiness) {
        setData(json.readiness);
      } else {
        setError(json.error || "Failed to load system readiness details.");
      }
    } catch (err: any) {
      setError(err.message || "Failed to connect to health API.");
    } finally {
      setLoading(false);
      setProbing(false);
    }
  };

  useEffect(() => {
    fetchHealth();
  }, []);

  const getStatusBadge = (status: IntegrationReadiness["status"], displayStatus: string) => {
    switch (status) {
      case "connected":
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            {displayStatus || "Connected"}
          </span>
        );
      case "test_successful":
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
            <CheckCircle2 className="w-3.5 h-3.5 text-blue-600" />
            {displayStatus || "Test Successful"}
          </span>
        );
      case "simulated":
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-purple-50 text-purple-700 border border-purple-200">
            <Activity className="w-3.5 h-3.5 text-purple-600" />
            {displayStatus || "Simulated"}
          </span>
        );
      case "configuration_missing":
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
            {displayStatus || "Config Missing"}
          </span>
        );
      case "connection_failed":
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
            <XCircle className="w-3.5 h-3.5 text-rose-600" />
            {displayStatus || "Connection Failed"}
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200">
            <Activity className="w-3.5 h-3.5 text-slate-500" />
            {displayStatus || "Not Tested"}
          </span>
        );
    }
  };

  const getServiceIcon = (id: string, category: string) => {
    switch (category) {
      case "database":
        return <Database className="w-5 h-5 text-indigo-600" />;
      case "payment":
        return <CreditCard className="w-5 h-5 text-emerald-600" />;
      case "communication":
        return <Mail className="w-5 h-5 text-sky-600" />;
      case "supply_chain":
        return id === "shiprocket" ? <Truck className="w-5 h-5 text-orange-600" /> : <Layers className="w-5 h-5 text-violet-600" />;
      case "hardware":
        return <Printer className="w-5 h-5 text-amber-600" />;
      case "devops":
        return id === "scheduled_cron" ? <Calendar className="w-5 h-5 text-blue-600" /> : <ShieldCheck className="w-5 h-5 text-teal-600" />;
      default:
        return <Server className="w-5 h-5 text-slate-600" />;
    }
  };

  const filteredIntegrations = data?.integrations.filter((item) => {
    if (selectedCategory === "all") return true;
    return item.category === selectedCategory;
  }) || [];

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-12">
      {/* Top Banner */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 md:p-8 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <span className="px-3 py-1 rounded-lg text-xs font-bold uppercase tracking-wider bg-slate-900 text-white">
                Staging & Production Readiness
              </span>
              <span className="text-xs text-slate-500">
                Environment: <strong className="text-slate-800">{data?.environment || "development"}</strong>
              </span>
            </div>
            <h1 className="text-2xl md:text-3xl font-bold text-slate-900 tracking-tight">
              System Readiness Dashboard
            </h1>
            <p className="text-sm text-slate-600 mt-1 max-w-2xl">
              Live status and staging readiness across all 10 core VIFORGE 3D integrations. Live connections, simulated sandbox environments, and configuration requirements are tracked with zero credential exposure.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              onClick={() => fetchHealth(true)}
              disabled={probing || loading}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 text-white font-medium text-sm hover:bg-slate-800 transition-colors shadow-sm disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${probing ? "animate-spin" : ""}`} />
              {probing ? "Probing Live Status..." : "Run Live Health Probe"}
            </button>
          </div>
        </div>

        {/* Status Highlights */}
        {data && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 mt-6 pt-6 border-t border-slate-100">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/60">
              <span className="text-xs font-semibold text-slate-500 block">Total Services</span>
              <span className="text-2xl font-bold text-slate-900 mt-1 block">{data.summary.total}</span>
            </div>
            <div className="p-4 rounded-xl bg-emerald-50/60 border border-emerald-200/60">
              <span className="text-xs font-semibold text-emerald-700 block">Connected</span>
              <span className="text-2xl font-bold text-emerald-700 mt-1 block">{data.summary.connected}</span>
            </div>
            <div className="p-4 rounded-xl bg-blue-50/60 border border-blue-200/60">
              <span className="text-xs font-semibold text-blue-700 block">Test Successful</span>
              <span className="text-2xl font-bold text-blue-700 mt-1 block">{data.summary.testSuccessful}</span>
            </div>
            <div className="p-4 rounded-xl bg-purple-50/60 border border-purple-200/60">
              <span className="text-xs font-semibold text-purple-700 block">Simulated / Local</span>
              <span className="text-2xl font-bold text-purple-700 mt-1 block">{data.summary.simulated}</span>
            </div>
            <div className="p-4 rounded-xl bg-amber-50/60 border border-amber-200/60">
              <span className="text-xs font-semibold text-amber-700 block">Config Missing</span>
              <span className="text-2xl font-bold text-amber-700 mt-1 block">{data.summary.configurationMissing}</span>
            </div>
            <div className="p-4 rounded-xl bg-rose-50/60 border border-rose-200/60">
              <span className="text-xs font-semibold text-rose-700 block">Failed</span>
              <span className="text-2xl font-bold text-rose-700 mt-1 block">{data.summary.connectionFailed}</span>
            </div>
          </div>
        )}

        {data?.testedAt && (
          <div className="mt-4 text-xs text-slate-400 flex items-center justify-between">
            <span>Last probed at: {new Date(data.testedAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })} IST</span>
            <span className="inline-flex items-center gap-1.5 text-slate-500">
              <Lock className="w-3 h-3 text-slate-400" />
              Credentials sanitized server-side
            </span>
          </div>
        )}
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap items-center gap-2">
        {[
          { key: "all", label: "All Integrations (10)" },
          { key: "database", label: "Database & Storage" },
          { key: "payment", label: "Payment Gateway" },
          { key: "communication", label: "Communication" },
          { key: "supply_chain", label: "Supply Chain & Delivery" },
          { key: "hardware", label: "3D Printers" },
          { key: "devops", label: "DevOps & Cron" },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setSelectedCategory(tab.key)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors ${selectedCategory === tab.key
              ? "bg-slate-900 text-white shadow-sm"
              : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200"
              }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Integration Cards Grid */}
      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
          <RefreshCw className="w-8 h-8 animate-spin text-slate-400 mx-auto mb-3" />
          <p className="text-sm font-semibold text-slate-700">Connecting to system health prober...</p>
        </div>
      ) : error ? (
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-6 text-rose-800">
          <div className="flex items-center gap-3">
            <XCircle className="w-5 h-5 text-rose-600" />
            <span className="font-semibold">{error}</span>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredIntegrations.map((item) => (
            <div
              key={item.id}
              className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between"
            >
              <div>
                {/* Header */}
                <div className="flex items-start justify-between gap-4 mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center shrink-0">
                      {getServiceIcon(item.id, item.category)}
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-slate-900 leading-snug">
                        {item.name}
                      </h3>
                      <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                        {item.category.replace("_", " ")}
                      </span>
                    </div>
                  </div>
                  {getStatusBadge(item.status, item.displayStatus)}
                </div>

                {/* Message */}
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                  {item.message}
                </p>

                {/* Missing Configuration Tags */}
                {item.missingConfig && item.missingConfig.length > 0 && (
                  <div className="mt-4 p-3.5 rounded-xl bg-amber-50/70 border border-amber-200/70">
                    <span className="text-xs font-bold text-amber-800 block mb-2">
                      Required Environment Variables to Connect:
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {item.missingConfig.map((v) => (
                        <code
                          key={v}
                          className="px-2 py-0.5 rounded-md bg-amber-100/90 text-amber-900 text-[11px] font-mono font-medium border border-amber-300/60"
                        >
                          {v}
                        </code>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Footer Links & Guides */}
              <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="text-slate-400">
                  Mode: <strong className="text-slate-700">{item.mode.replace("_", " ")}</strong>
                </span>

                {item.setupGuide && (
                  <span className="text-indigo-600 hover:text-indigo-800 font-semibold inline-flex items-center gap-1">
                    Setup Guide Available
                    <ArrowRight className="w-3 h-3" />
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Safety & Launch Notice */}
      <div className="bg-slate-900 text-white rounded-2xl p-6 md:p-8">
        <div className="flex items-start gap-4">
          <div className="w-10 h-10 rounded-xl bg-slate-800 flex items-center justify-center shrink-0 text-amber-400">
            <Lock className="w-5 h-5" />
          </div>
          <div className="space-y-2">
            <h4 className="text-base font-bold text-white">
              Launch Safety & Credential Isolation Policy
            </h4>
            <p className="text-xs text-slate-300 leading-relaxed max-w-3xl">
              VIFORGE 3D guarantees zero production fallback during development: unconfigured staging services seamlessly fall back to local disk persistence, test sandboxes, and simulated telemetry without sending unauthorized external requests. To complete staging activation, supply credentials directly in your secure environment variables file (<code>.env.local</code> or Vercel Environment Variables) following the step-by-step guides in the <code>docs/</code> repository folder.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

