"use client";

import React, { useState, useEffect } from "react";
import {
  Settings,
  ShieldCheck,
  Database,
  CreditCard,
  CheckCircle2,
  Building,
  Mail,
  Phone,
  MessageCircle,
  Truck,
  Bell,
  Scale,
  Save,
  Clock,
  Send,
  Eye,
} from "lucide-react";
import { BusinessSettings } from "@/types/database";

export default function AdminSettingsPage() {
  const [settings, setSettings] = useState<BusinessSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Template Preview state
  const [templates, setTemplates] = useState<any[]>([]);
  const [selectedTemplateEvent, setSelectedTemplateEvent] = useState("order_confirmation");
  const [previewData, setPreviewData] = useState<{ subject: string; body: string } | null>(null);

  useEffect(() => {
    fetchSettings();
    fetchTemplates();
  }, []);

  const fetchSettings = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/admin/settings");
      const data = await res.json();
      if (data.success) {
        setSettings(data.settings);
      }
    } catch (err) {
      console.error("Failed to load settings:", err);
    } finally {
      setLoading(false);
    }
  };

  const fetchTemplates = async () => {
    try {
      const res = await fetch("/api/admin/notifications/templates");
      const data = await res.json();
      if (data.success) {
        setTemplates(data.templates || []);
      }
    } catch (err) {
      console.error("Failed to load templates:", err);
    }
  };

  const handlePreviewTemplate = async (event: string) => {
    setSelectedTemplateEvent(event);
    try {
      const res = await fetch("/api/admin/notifications/templates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ event }),
      });
      const data = await res.json();
      if (data.success) {
        setPreviewData(data.preview);
      }
    } catch (err) {
      console.error("Preview failed:", err);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;

    try {
      setSaving(true);
      setErrorMsg(null);
      setSaveSuccess(false);

      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to save settings.");
      }

      setSettings(data.settings);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to update settings.");
    } finally {
      setSaving(false);
    }
  };

  if (loading || !settings) {
    return (
      <div className="py-24 text-center space-y-3">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="text-xs text-content-secondary">Loading system configuration...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-4xl">
      {/* Header */}
      <div className="border-b border-border pb-6">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-primary uppercase tracking-wider bg-primary/10 px-2.5 py-0.5 rounded-md">
            System Administration
          </span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-content-primary tracking-tight mt-1">
          Business Profile & Operating Preferences
        </h1>
        <p className="text-xs text-content-secondary mt-1">
          Configure studio contacts, WhatsApp communication, delivery thresholds, quotation rules, and notification triggers.
        </p>
      </div>

      <form onSubmit={handleSaveSettings} className="space-y-6">
        {saveSuccess && (
          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>Settings successfully saved and synchronized across all services.</span>
          </div>
        )}

        {errorMsg && (
          <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">
            {errorMsg}
          </div>
        )}

        {/* Business Profile Section */}
        <div className="p-6 rounded-3xl bg-surface border border-border shadow-soft space-y-4">
          <div className="flex items-center gap-2.5">
            <Building className="w-5 h-5 text-primary" />
            <h3 className="text-base font-bold text-content-primary">Business Profile & Studio Contact</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="space-y-1">
              <label className="font-semibold text-content-primary">Brand Name</label>
              <input
                type="text"
                required
                value={settings.business_name}
                onChange={(e) => setSettings({ ...settings, business_name: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-background border border-border font-semibold focus:outline-none focus:border-primary"
              />
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-content-primary">Customer Support Email</label>
              <input
                type="email"
                required
                value={settings.support_email}
                onChange={(e) => setSettings({ ...settings, support_email: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-background border border-border font-semibold focus:outline-none focus:border-primary"
              />
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-content-primary">Phone Contact</label>
              <input
                type="text"
                required
                value={settings.support_phone}
                onChange={(e) => setSettings({ ...settings, support_phone: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-background border border-border font-semibold focus:outline-none focus:border-primary"
              />
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-content-primary">WhatsApp Business Number (wa.me link)</label>
              <input
                type="text"
                required
                value={settings.whatsapp_number}
                onChange={(e) => setSettings({ ...settings, whatsapp_number: e.target.value })}
                placeholder="+919876543210"
                className="w-full px-3.5 py-2.5 rounded-xl bg-background border border-border font-semibold font-mono focus:outline-none focus:border-primary"
              />
            </div>

            <div className="sm:col-span-2 space-y-1">
              <label className="font-semibold text-content-primary">Studio Physical & Pickup Address</label>
              <textarea
                rows={2}
                required
                value={settings.studio_address}
                onChange={(e) => setSettings({ ...settings, studio_address: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl bg-background border border-border font-semibold focus:outline-none focus:border-primary text-xs"
              />
            </div>
          </div>
        </div>

        {/* Legal Identity & Statutory Disclosures Section */}
        <div className="p-6 rounded-3xl bg-surface border border-border shadow-soft space-y-4">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-primary" />
            <h3 className="text-base font-bold text-content-primary">Legal Identity, Tax (GSTIN) & Hours</h3>
          </div>
          <p className="text-[11px] text-content-secondary leading-relaxed">
            Statutory disclosures displayed on customer tax invoices, checkout, and contact pages. Leave blank or in draft until legally confirmed by the business owner.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div className="space-y-1">
              <label className="font-semibold text-content-primary">Legal Entity Name</label>
              <input
                type="text"
                value={settings.legal_business_name || ""}
                onChange={(e) => setSettings({ ...settings, legal_business_name: e.target.value })}
                placeholder="e.g. VIFORGE 3D LLP / Private Limited"
                className="w-full px-3.5 py-2.5 rounded-xl bg-background border border-border font-semibold focus:outline-none focus:border-primary"
              />
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-content-primary">GSTIN (Tax ID)</label>
              <input
                type="text"
                value={settings.gstin || ""}
                onChange={(e) => setSettings({ ...settings, gstin: e.target.value })}
                placeholder="e.g. 29AAAAA0000A1Z5 (Leave empty if exempt)"
                className="w-full px-3.5 py-2.5 rounded-xl bg-background border border-border font-mono font-semibold focus:outline-none focus:border-primary"
              />
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-content-primary">Studio Operating Hours</label>
              <input
                type="text"
                value={settings.business_hours || ""}
                onChange={(e) => setSettings({ ...settings, business_hours: e.target.value })}
                placeholder="Mon–Sat: 09:30 AM – 06:30 PM IST"
                className="w-full px-3.5 py-2.5 rounded-xl bg-background border border-border font-semibold focus:outline-none focus:border-primary"
              />
            </div>
          </div>
        </div>

        {/* Business Policies & Customer Terms Editor */}
        <div className="p-6 rounded-3xl bg-surface border border-border shadow-soft space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Scale className="w-5 h-5 text-primary" />
              <div>
                <h3 className="text-base font-bold text-content-primary">Business Policies & Customer Terms</h3>
                <span className="text-[11px] text-content-secondary">
                  Editable storefront policy copy. Published with draft disclaimer until owner approval.
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-content-secondary">Policy Status:</span>
              <button
                type="button"
                onClick={() =>
                  setSettings({
                    ...settings,
                    policies_status: settings.policies_status === "approved" ? "draft" : "approved",
                  })
                }
                className={`px-3 py-1 rounded-full text-xs font-bold transition-all border ${settings.policies_status === "approved"
                  ? "bg-emerald-50 text-emerald-800 border-emerald-300"
                  : "bg-amber-50 text-amber-800 border-amber-300"
                  }`}
              >
                {settings.policies_status === "approved" ? "Approved by Owner" : "Draft (Under Review)"}
              </button>
            </div>
          </div>

          <div className="space-y-4 text-xs pt-2">
            <div className="space-y-1">
              <label className="font-semibold text-content-primary">Shipping & Delivery Policy</label>
              <textarea
                rows={4}
                value={settings.shipping_policy || ""}
                onChange={(e) => setSettings({ ...settings, shipping_policy: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl bg-background border border-border font-mono text-xs focus:outline-none focus:border-primary"
              />
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-content-primary">Return & Refund Policy</label>
              <textarea
                rows={4}
                value={settings.refund_policy || ""}
                onChange={(e) => setSettings({ ...settings, refund_policy: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl bg-background border border-border font-mono text-xs focus:outline-none focus:border-primary"
              />
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-content-primary">Cancellation Policy</label>
              <textarea
                rows={3}
                value={settings.cancellation_policy || ""}
                onChange={(e) => setSettings({ ...settings, cancellation_policy: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl bg-background border border-border font-mono text-xs focus:outline-none focus:border-primary"
              />
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-content-primary">Privacy & CAD Confidentiality Policy</label>
              <textarea
                rows={3}
                value={settings.privacy_policy || ""}
                onChange={(e) => setSettings({ ...settings, privacy_policy: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl bg-background border border-border font-mono text-xs focus:outline-none focus:border-primary"
              />
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-content-primary">Terms of Service</label>
              <textarea
                rows={3}
                value={settings.terms_conditions || ""}
                onChange={(e) => setSettings({ ...settings, terms_conditions: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl bg-background border border-border font-mono text-xs focus:outline-none focus:border-primary"
              />
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-content-primary">Custom 3D Printing Manufacturing Agreement</label>
              <textarea
                rows={3}
                value={settings.custom_printing_agreement || ""}
                onChange={(e) => setSettings({ ...settings, custom_printing_agreement: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl bg-background border border-border font-mono text-xs focus:outline-none focus:border-primary"
              />
            </div>
          </div>
        </div>

        {/* Delivery & Payment Policies */}
        <div className="p-6 rounded-3xl bg-surface border border-border shadow-soft space-y-4">
          <div className="flex items-center gap-2.5">
            <Truck className="w-5 h-5 text-primary" />
            <h3 className="text-base font-bold text-content-primary">Delivery & Pricing Defaults</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="space-y-1">
              <label className="font-semibold text-content-primary">Free Shipping Threshold (INR)</label>
              <input
                type="number"
                min={0}
                required
                value={settings.free_shipping_threshold}
                onChange={(e) =>
                  setSettings({ ...settings, free_shipping_threshold: Number(e.target.value) })
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-background border border-border font-mono font-semibold focus:outline-none focus:border-primary"
              />
              <p className="text-[10px] text-content-secondary">Orders equal or above this qualify for free courier delivery.</p>
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-content-primary">Standard Flat Courier Shipping Fee (INR)</label>
              <input
                type="number"
                min={0}
                required
                value={settings.flat_shipping_fee}
                onChange={(e) =>
                  setSettings({ ...settings, flat_shipping_fee: Number(e.target.value) })
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-background border border-border font-mono font-semibold focus:outline-none focus:border-primary"
              />
              <p className="text-[10px] text-content-secondary">Default courier fee below threshold.</p>
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-content-primary">Default Custom Print Advance Percentage (%)</label>
              <input
                type="number"
                min={10}
                max={100}
                required
                value={settings.default_advance_percent}
                onChange={(e) =>
                  setSettings({ ...settings, default_advance_percent: Number(e.target.value) })
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-background border border-border font-mono font-semibold focus:outline-none focus:border-primary"
              />
              <p className="text-[10px] text-content-secondary">Required deposit before custom job enters production.</p>
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-content-primary">Quotation Validity Period (Days)</label>
              <input
                type="number"
                min={1}
                max={90}
                required
                value={settings.default_quote_validity_days}
                onChange={(e) =>
                  setSettings({ ...settings, default_quote_validity_days: Number(e.target.value) })
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-background border border-border font-mono font-semibold focus:outline-none focus:border-primary"
              />
              <p className="text-[10px] text-content-secondary">Days before an engineering quotation expires.</p>
            </div>
          </div>
        </div>

        {/* Inventory Alert Thresholds */}
        <div className="p-6 rounded-3xl bg-surface border border-border shadow-soft space-y-4">
          <div className="flex items-center gap-2.5">
            <Scale className="w-5 h-5 text-primary" />
            <h3 className="text-base font-bold text-content-primary">Inventory & Reorder Thresholds</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="space-y-1">
              <label className="font-semibold text-content-primary">Filament Low-Stock Threshold (Grams)</label>
              <input
                type="number"
                min={50}
                required
                value={settings.low_filament_threshold_grams}
                onChange={(e) =>
                  setSettings({ ...settings, low_filament_threshold_grams: Number(e.target.value) })
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-background border border-border font-mono font-semibold focus:outline-none focus:border-primary"
              />
              <p className="text-[10px] text-content-secondary">Generates reorder alert when spool remaining weight drops below this.</p>
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-content-primary">Ready-Made Product Restock Threshold (Units)</label>
              <input
                type="number"
                min={1}
                required
                value={settings.low_product_stock_threshold}
                onChange={(e) =>
                  setSettings({ ...settings, low_product_stock_threshold: Number(e.target.value) })
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-background border border-border font-mono font-semibold focus:outline-none focus:border-primary"
              />
              <p className="text-[10px] text-content-secondary">Triggers restock badge when stock quantity reaches this minimum.</p>
            </div>
          </div>
        </div>

        {/* Notification Management & Template Preview */}
        <div className="p-6 rounded-3xl bg-surface border border-border shadow-soft space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Bell className="w-5 h-5 text-primary" />
              <h3 className="text-base font-bold text-content-primary">Email Notifications & Template Previews</h3>
            </div>
            <label className="flex items-center gap-2 text-xs font-bold text-content-primary cursor-pointer">
              <input
                type="checkbox"
                checked={settings.email_notifications_enabled}
                onChange={(e) =>
                  setSettings({ ...settings, email_notifications_enabled: e.target.checked })
                }
                className="w-4 h-4 rounded text-primary focus:ring-primary"
              />
              <span>Enabled</span>
            </label>
          </div>

          <div className="space-y-3 pt-2 text-xs">
            <p className="text-content-secondary">
              Select an event to preview rendered transactional customer email copy:
            </p>

            <div className="flex flex-wrap gap-2">
              {templates.map((tpl) => (
                <button
                  key={tpl.event}
                  type="button"
                  onClick={() => handlePreviewTemplate(tpl.event)}
                  className={`px-3 py-1.5 rounded-xl font-semibold border transition-all ${selectedTemplateEvent === tpl.event
                    ? "bg-primary text-white border-primary shadow-soft"
                    : "bg-background border-border text-content-secondary hover:text-content-primary"
                    }`}
                >
                  {tpl.name}
                </button>
              ))}
            </div>

            {previewData && (
              <div className="p-4 rounded-2xl bg-background border border-border space-y-2 mt-3">
                <div>
                  <span className="text-[10px] font-bold uppercase text-content-secondary block">Subject</span>
                  <span className="font-bold text-content-primary text-xs">{previewData.subject}</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase text-content-secondary block">Body</span>
                  <p className="text-xs text-content-secondary whitespace-pre-line leading-relaxed font-sans">
                    {previewData.body}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Save Bar */}
        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-3 rounded-2xl bg-primary hover:bg-primary-hover text-white font-bold text-xs shadow-soft transition-all disabled:opacity-50 flex items-center gap-2"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? "Saving Changes..." : "Save All System Settings"}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
