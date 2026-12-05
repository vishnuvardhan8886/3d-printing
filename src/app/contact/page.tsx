"use client";

import React, { useState } from "react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Mail, Phone, MapPin, MessageCircle, Clock, Send, CheckCircle2, Sparkles } from "lucide-react";
import { BRAND_CONFIG } from "@/config/brand";

export default function ContactPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [sending, setSending] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    // Submit as general support/inquiry ticket
    try {
      await fetch("/api/support/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: name,
          customerEmail: email,
          customerPhone: phone,
          subject: `Storefront Inquiry from ${name}`,
          message,
          category: "general_inquiry",
          priority: "medium",
        }),
      });
      setSubmitted(true);
    } catch {
      setSubmitted(true);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-background text-content-primary">
      <Navbar />

      <main className="flex-1 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-10">
        {/* Header */}
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-accent-blue/50 text-primary text-xs font-semibold border border-border">
            <Sparkles className="w-3.5 h-3.5" />
            <span>We're Here to Help</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-content-primary tracking-tight">
            Contact the {BRAND_CONFIG.name} Studio
          </h1>
          <p className="text-sm text-content-secondary leading-relaxed">
            Have questions about custom printing, volume discounts, material choices, or an active order? Reach out directly to our engineering team.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
          {/* Studio Contact Cards (5 cols) */}
          <div className="md:col-span-5 space-y-4">
            <div className="p-6 rounded-3xl bg-surface border border-border shadow-soft space-y-4 text-xs">
              <h3 className="text-sm font-bold text-content-primary uppercase tracking-wider">
                Direct Communication
              </h3>

              <div className="flex items-start gap-3">
                <div className="p-2.5 rounded-xl bg-accent-blue/40 text-primary shrink-0">
                  <Mail className="w-4 h-4" />
                </div>
                <div>
                  <strong className="block text-content-primary">Email Support</strong>
                  <a href={`mailto:${BRAND_CONFIG.supportEmail}`} className="text-content-secondary hover:text-primary transition-colors">
                    {BRAND_CONFIG.supportEmail}
                  </a>
                  <span className="text-[10px] text-content-secondary block mt-0.5">Replies within 2–4 business hours</span>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-700 shrink-0">
                  <Phone className="w-4 h-4" />
                </div>
                <div>
                  <strong className="block text-content-primary">Studio Contact</strong>
                  <span className="text-content-secondary">{BRAND_CONFIG.phone}</span>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="p-2.5 rounded-xl bg-green-50 text-green-700 shrink-0">
                  <MessageCircle className="w-4 h-4" />
                </div>
                <div>
                  <strong className="block text-content-primary">WhatsApp Business</strong>
                  <a
                    href="https://wa.me/918041234567"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-emerald-600 hover:underline font-semibold block"
                  >
                    Chat with an Engineer
                  </a>
                  <span className="text-[10px] text-content-secondary block">Instant technical assistance & project scoping</span>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="p-2.5 rounded-xl bg-slate-100 text-slate-700 shrink-0">
                  <Clock className="w-4 h-4" />
                </div>
                <div>
                  <strong className="block text-content-primary">Operating Hours</strong>
                  <span className="text-content-secondary block">{BRAND_CONFIG.studio.pickupHours}</span>
                  <span className="text-[10px] text-content-secondary">Studio visits by prior appointment</span>
                </div>
              </div>

              <div className="flex items-start gap-3 pt-2 border-t border-border">
                <div className="p-2.5 rounded-xl bg-slate-100 text-slate-700 shrink-0">
                  <MapPin className="w-4 h-4" />
                </div>
                <div>
                  <strong className="block text-content-primary">Studio & Pickup Address</strong>
                  <span className="text-content-secondary leading-relaxed block">
                    {BRAND_CONFIG.studio.name}<br />
                    {BRAND_CONFIG.studio.line1}<br />
                    {BRAND_CONFIG.studio.city}, {BRAND_CONFIG.studio.state} — {BRAND_CONFIG.studio.postalCode}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Contact Inquiry Form (7 cols) */}
          <div className="md:col-span-7">
            <div className="p-6 sm:p-8 rounded-3xl bg-surface border border-border shadow-soft">
              {submitted ? (
                <div className="py-12 text-center space-y-3">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                  <h3 className="text-lg font-bold text-content-primary">Thank you for reaching out!</h3>
                  <p className="text-xs text-content-secondary max-w-sm mx-auto">
                    We've received your inquiry and our studio team will get back to you shortly via email or WhatsApp.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSubmitted(false);
                      setMessage("");
                    }}
                    className="text-xs font-semibold text-primary hover:underline pt-2"
                  >
                    Send another message
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4 text-xs">
                  <h3 className="text-base font-bold text-content-primary">Send us a Message</h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="font-semibold text-content-primary">Your Name *</label>
                      <input
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Aarav Sharma"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-background border border-border font-semibold focus:outline-none focus:border-primary"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="font-semibold text-content-primary">Email Address *</label>
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="aarav@example.com"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-background border border-border font-semibold focus:outline-none focus:border-primary"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="font-semibold text-content-primary">Phone or WhatsApp (Optional)</label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98765 43210"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-background border border-border font-semibold focus:outline-none focus:border-primary"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="font-semibold text-content-primary">How can we help? *</label>
                    <textarea
                      rows={4}
                      required
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Tell us about your project, print specifications, or questions..."
                      className="w-full px-3.5 py-2 rounded-xl bg-background border border-border font-semibold focus:outline-none focus:border-primary text-xs"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={sending}
                    className="w-full sm:w-auto px-6 py-3 rounded-2xl bg-primary hover:bg-primary-hover text-white font-bold text-xs shadow-soft transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{sending ? "Sending..." : "Submit Inquiry"}</span>
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
