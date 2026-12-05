"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { BRAND_CONFIG } from "@/config/brand";
import {
  LifeBuoy,
  MessageCircle,
  Phone,
  Mail,
  Send,
  Search,
  CheckCircle2,
  Clock,
  AlertCircle,
  FileText,
  ArrowRight,
  ShieldAlert,
} from "lucide-react";

export default function CustomerSupportPage() {
  const [activeTab, setActiveTab] = useState<"create" | "lookup">("create");

  // Create form state
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [orderNumber, setOrderNumber] = useState("");
  const [category, setCategory] = useState("order_issue");
  const [priority, setPriority] = useState("medium");
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [createSuccess, setCreateSuccess] = useState<any>(null);
  const [createError, setCreateError] = useState<string | null>(null);

  // Ticket Lookup state
  const [lookupTicketId, setLookupTicketId] = useState("");
  const [lookupEmail, setLookupEmail] = useState("");
  const [lookingUp, setLookingUp] = useState(false);
  const [lookupResult, setLookupResult] = useState<any>(null);
  const [lookupError, setLookupError] = useState<string | null>(null);

  // Reply state
  const [replyText, setReplyText] = useState("");
  const [replying, setReplying] = useState(false);

  // WhatsApp link state
  const [whatsappUrl, setWhatsappUrl] = useState("https://wa.me/919876543210");

  useEffect(() => {
    fetch("/api/settings/public")
      .then((r) => r.json())
      .then((d) => {
        const wa = d.whatsapp_number || d.settings?.whatsapp_number;
        if (wa) {
          const num = String(wa).replace(/[^\d]/g, "");
          setWhatsappUrl(`https://wa.me/${num}?text=${encodeURIComponent(`Hello ${BRAND_CONFIG.name} Support! I have an inquiry about 3D printing services.`)}`);
        }
      })
      .catch(() => {});
  }, []);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError(null);
    setCreateSuccess(null);

    if (!customerName || !customerEmail || !subject || !description) {
      setCreateError("Please complete all required fields.");
      return;
    }

    try {
      setSubmitting(true);
      const res = await fetch("/api/support/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName,
          customerEmail,
          customerPhone,
          orderNumber,
          category,
          priority,
          subject,
          description,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to create support ticket.");
      }

      setCreateSuccess(data.ticket);
      if (data.whatsappUrl) setWhatsappUrl(data.whatsappUrl);
      // Reset form
      setSubject("");
      setDescription("");
      setOrderNumber("");
    } catch (err: any) {
      setCreateError(err.message || "Failed to submit ticket");
    } finally {
      setSubmitting(false);
    }
  };

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLookupError(null);
    setLookupResult(null);

    if (!lookupTicketId.trim()) {
      setLookupError("Please enter your Ticket Reference Number.");
      return;
    }

    try {
      setLookingUp(true);
      const res = await fetch(
        `/api/support/tickets/${encodeURIComponent(lookupTicketId.trim())}?email=${encodeURIComponent(
          lookupEmail.trim()
        )}`
      );
      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || "Ticket not found or permission denied.");
      }

      setLookupResult(data.ticket);
      if (data.whatsappUrl) setWhatsappUrl(data.whatsappUrl);
    } catch (err: any) {
      setLookupError(err.message || "Failed to locate ticket");
    } finally {
      setLookingUp(false);
    }
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyText.trim() || !lookupResult) return;

    try {
      setReplying(true);
      const res = await fetch(`/api/support/tickets/${lookupResult.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: replyText.trim(),
          senderName: lookupResult.customer_name,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to post reply.");
      }

      setLookupResult((prev: any) => ({
        ...prev,
        messages: [...(prev.messages || []), data.message],
      }));
      setReplyText("");
    } catch (err: any) {
      alert(err.message || "Failed to post message");
    } finally {
      setReplying(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAFBFD] flex flex-col text-[#253047]">
      <Navbar />

      <main className="flex-1 max-w-5xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        {/* Header */}
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-bold tracking-wide">
            <LifeBuoy className="w-3.5 h-3.5" />
            {BRAND_CONFIG.name} Care & Support
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#253047] tracking-tight">
            How can we help your 3D print project?
          </h1>
          <p className="text-xs sm:text-sm text-[#788397]">
            Submit a support ticket for order queries, technical tolerances, slicing inquiries, or chat instantly with our studio team on WhatsApp.
          </p>
        </div>

        {/* WhatsApp & Instant Channels Banner */}
        <div className="p-4 sm:p-5 rounded-3xl bg-emerald-50 border border-emerald-200 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-soft">
          <div className="flex items-center gap-3.5 text-center sm:text-left">
            <div className="w-10 h-10 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-sm">
              <MessageCircle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-emerald-950">Need fast assistance? Chat on WhatsApp</h3>
              <p className="text-xs text-emerald-800">
                Direct channel with our Bengaluru print technician for urgent adjustments, model feasibility or CAD questions.
              </p>
            </div>
          </div>

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-soft transition-all flex items-center gap-2 shrink-0"
          >
            <span>Message on WhatsApp</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </a>
        </div>

        {/* Navigation Tabs */}
        <div className="flex border-b border-[#E8ECF2] justify-center gap-8 text-xs font-bold">
          <button
            type="button"
            onClick={() => setActiveTab("create")}
            className={`pb-3 transition-colors ${
              activeTab === "create"
                ? "text-primary border-b-2 border-primary"
                : "text-[#788397] hover:text-[#253047]"
            }`}
          >
            Create New Ticket
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("lookup")}
            className={`pb-3 transition-colors ${
              activeTab === "lookup"
                ? "text-primary border-b-2 border-primary"
                : "text-[#788397] hover:text-[#253047]"
            }`}
          >
            Track Existing Ticket
          </button>
        </div>

        {/* Tab 1: Create Ticket */}
        {activeTab === "create" && (
          <div className="max-w-2xl mx-auto bg-white p-6 sm:p-8 rounded-3xl border border-[#E8ECF2] shadow-soft space-y-6">
            {createSuccess ? (
              <div className="text-center py-6 space-y-4">
                <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-[#253047]">Ticket Logged Successfully!</h3>
                  <p className="text-xs text-[#788397] mt-1">
                    Your reference number is{" "}
                    <span className="font-mono font-bold text-primary">{createSuccess.id}</span>
                  </p>
                  <p className="text-xs text-[#788397] mt-0.5">
                    A confirmation has been recorded and our team will reply shortly.
                  </p>
                </div>
                <div className="pt-2 flex justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setLookupTicketId(createSuccess.id);
                      setLookupEmail(createSuccess.customer_email);
                      setActiveTab("lookup");
                    }}
                    className="px-4 py-2 rounded-xl bg-primary text-white text-xs font-bold shadow-soft"
                  >
                    View Ticket Conversation
                  </button>
                  <button
                    type="button"
                    onClick={() => setCreateSuccess(null)}
                    className="px-4 py-2 rounded-xl bg-slate-100 text-[#253047] text-xs font-bold"
                  >
                    Submit Another
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleCreateSubmit} className="space-y-4 text-xs">
                {createError && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-medium text-xs">
                    {createError}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="font-semibold text-[#253047]">Your Full Name *</label>
                    <input
                      type="text"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="e.g. Rahul Verma"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-background border border-[#E8ECF2] text-xs focus:outline-none focus:border-primary"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="font-semibold text-[#253047]">Email Address *</label>
                    <input
                      type="email"
                      required
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                      placeholder="e.g. rahul@example.com"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-background border border-[#E8ECF2] text-xs focus:outline-none focus:border-primary"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="font-semibold text-[#253047]">Phone Number</label>
                    <input
                      type="tel"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="+91 98451 23456"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-background border border-[#E8ECF2] text-xs focus:outline-none focus:border-primary"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="font-semibold text-[#253047]">Related Order Number (Optional)</label>
                    <input
                      type="text"
                      value={orderNumber}
                      onChange={(e) => setOrderNumber(e.target.value)}
                      placeholder="e.g. FR-ORD-00012"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-background border border-[#E8ECF2] text-xs font-mono uppercase focus:outline-none focus:border-primary"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="font-semibold text-[#253047]">Category</label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-background border border-[#E8ECF2] text-xs focus:outline-none focus:border-primary"
                    >
                      <option value="order_issue">Order Status or Delay</option>
                      <option value="print_quality">Print Quality or Tolerances</option>
                      <option value="quotation_inquiry">Custom Quotation Question</option>
                      <option value="shipping_delivery">Courier & Delivery AWB</option>
                      <option value="refund_return">Refund or Cancellation</option>
                      <option value="technical">3D File / Slicing Advice</option>
                      <option value="other">Other Inquiry</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="font-semibold text-[#253047]">Priority</label>
                    <select
                      value={priority}
                      onChange={(e) => setPriority(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-background border border-[#E8ECF2] text-xs focus:outline-none focus:border-primary"
                    >
                      <option value="low">Low (General question)</option>
                      <option value="medium">Medium (Standard)</option>
                      <option value="high">High (Active print / dispatch)</option>
                      <option value="urgent">Urgent (Urgent modification)</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-[#253047]">Subject *</label>
                  <input
                    type="text"
                    required
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="Brief summary of your inquiry"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-background border border-[#E8ECF2] text-xs focus:outline-none focus:border-primary"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-[#253047]">Description *</label>
                  <textarea
                    rows={4}
                    required
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Provide details about your model, order, delivery address, or requirements..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-background border border-[#E8ECF2] text-xs focus:outline-none focus:border-primary"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 rounded-xl bg-primary hover:bg-primary-hover text-white font-bold text-xs shadow-soft transition-all disabled:opacity-60 flex items-center justify-center gap-2"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{submitting ? "Submitting Ticket..." : "Submit Support Ticket"}</span>
                </button>
              </form>
            )}
          </div>
        )}

        {/* Tab 2: Lookup Existing Ticket */}
        {activeTab === "lookup" && (
          <div className="max-w-2xl mx-auto space-y-6">
            <form onSubmit={handleLookup} className="bg-white p-5 rounded-2xl border border-[#E8ECF2] shadow-soft flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                placeholder="Ticket Ref (e.g. FR-TCK-00101)"
                value={lookupTicketId}
                onChange={(e) => setLookupTicketId(e.target.value.toUpperCase())}
                className="flex-1 px-3.5 py-2.5 rounded-xl bg-background border border-[#E8ECF2] text-xs font-mono uppercase focus:outline-none focus:border-primary"
              />
              <input
                type="email"
                placeholder="Your email (verification)"
                value={lookupEmail}
                onChange={(e) => setLookupEmail(e.target.value)}
                className="flex-1 px-3.5 py-2.5 rounded-xl bg-background border border-[#E8ECF2] text-xs focus:outline-none focus:border-primary"
              />
              <button
                type="submit"
                disabled={lookingUp}
                className="px-5 py-2.5 rounded-xl bg-primary text-white font-bold text-xs shadow-soft hover:bg-primary-hover transition-all flex items-center justify-center gap-1.5"
              >
                <Search className="w-3.5 h-3.5" />
                <span>{lookingUp ? "Searching..." : "Track"}</span>
              </button>
            </form>

            {lookupError && (
              <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                {lookupError}
              </div>
            )}

            {lookupResult && (
              <div className="bg-white p-6 rounded-3xl border border-[#E8ECF2] shadow-soft space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E8ECF2] pb-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-primary text-sm">{lookupResult.id}</span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-slate-100 text-[#253047]">
                        {lookupResult.status.replace("_", " ")}
                      </span>
                    </div>
                    <h3 className="text-base font-bold text-[#253047] mt-1">{lookupResult.subject}</h3>
                    <p className="text-[11px] text-[#788397]">
                      Created on {new Date(lookupResult.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  {lookupResult.order_number && (
                    <span className="text-xs font-mono bg-slate-50 border border-[#E8ECF2] px-2.5 py-1 rounded-lg text-[#253047]">
                      Order: {lookupResult.order_number}
                    </span>
                  )}
                </div>

                {/* Message Thread */}
                <div className="space-y-3">
                  <span className="text-xs font-bold text-[#253047] block">Conversation History</span>
                  <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
                    {lookupResult.messages?.map((m: any) => (
                      <div
                        key={m.id}
                        className={`p-4 rounded-2xl text-xs space-y-1.5 ${
                          m.sender === "admin"
                            ? "bg-[#E5EEFA] text-[#253047] ml-4"
                            : "bg-slate-50 text-[#253047] mr-4 border border-[#E8ECF2]"
                        }`}
                      >
                        <div className="flex justify-between items-center text-[10px] text-[#788397]">
                          <span className="font-bold text-[#253047]">{m.sender_name}</span>
                          <span>{new Date(m.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                        </div>
                        <p className="whitespace-pre-line leading-relaxed">{m.message}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Reply Form */}
                <form onSubmit={handleSendReply} className="pt-4 border-t border-[#E8ECF2] space-y-2">
                  <textarea
                    rows={3}
                    placeholder="Type your message reply to support..."
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl bg-background border border-[#E8ECF2] text-xs focus:outline-none focus:border-primary"
                  />
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={replying || !replyText.trim()}
                      className="px-4 py-2 rounded-xl bg-primary text-white text-xs font-bold shadow-soft hover:bg-primary-hover disabled:opacity-50 flex items-center gap-1.5"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>{replying ? "Sending..." : "Send Reply"}</span>
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}

