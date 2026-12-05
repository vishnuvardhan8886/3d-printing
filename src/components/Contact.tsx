"use client";

import React, { useState } from "react";
import { MessageCircle, Send, CheckCircle2, Mail, Phone, MapPin } from "lucide-react";
import { BRAND_CONFIG } from "@/config/brand";

interface ContactProps {
  whatsappNumber?: string;
}

export const Contact: React.FC<ContactProps> = ({ whatsappNumber = "918041234567" }) => {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const whatsappUrl = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(
    `Hi ${BRAND_CONFIG.name}! I would like to get in touch regarding a 3D printing inquiry.`
  )}`;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) {
      setErrorMessage("Please complete the required fields.");
      return;
    }
    setErrorMessage("");
    setSubmitted(true);
  };

  return (
    <section id="contact" className="py-16 sm:py-20 border-t border-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-xl mx-auto mb-12 space-y-2">
          <h2 className="text-3xl sm:text-4xl font-extrabold text-content-primary tracking-tight">
            Contact Us
          </h2>
          <p className="text-xs sm:text-sm text-content-secondary">
            Have questions about our products or need a custom print? Send us a message.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start max-w-5xl mx-auto">
          {/* Contact Form */}
          <div className="lg:col-span-7 bg-surface rounded-3xl p-6 sm:p-8 border border-border shadow-soft">
            {submitted ? (
              <div className="py-10 text-center space-y-3">
                <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto mb-2">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-content-primary">Thank you, {name}!</h3>
                <p className="text-xs text-content-secondary max-w-sm mx-auto leading-relaxed">
                  Your message has been received. We will get back to you at <strong>{email}</strong> shortly.
                </p>
                <div className="pt-2">
                  <button
                    onClick={() => {
                      setSubmitted(false);
                      setName("");
                      setEmail("");
                      setPhone("");
                      setMessage("");
                    }}
                    className="px-4 py-2 rounded-xl bg-primary text-white text-xs font-semibold"
                  >
                    Send Another Note
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                {errorMessage && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-600 font-medium">
                    {errorMessage}
                  </div>
                )}

                <div>
                  <label className="text-xs font-semibold text-content-primary block mb-1">
                    Your Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Enter your name"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-border text-xs text-content-primary focus:outline-none focus:border-primary bg-background"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-content-primary block mb-1">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@example.com"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-border text-xs text-content-primary focus:outline-none focus:border-primary bg-background"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-content-primary block mb-1">
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 80 4123 4567"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-border text-xs text-content-primary focus:outline-none focus:border-primary bg-background"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-content-primary block mb-1">
                    Message *
                  </label>
                  <textarea
                    required
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="What would you like to inquire about or create?"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-border text-xs text-content-primary focus:outline-none focus:border-primary bg-background leading-relaxed"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-3 rounded-xl bg-primary text-white font-semibold text-xs hover:bg-primary-hover transition-colors shadow-soft flex items-center justify-center gap-2"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Send Message</span>
                </button>
              </form>
            )}
          </div>

          {/* Direct WhatsApp Contact and Details */}
          <div className="lg:col-span-5 space-y-4">
            {/* WhatsApp Link Card */}
            <div className="p-6 rounded-3xl bg-surface border border-border shadow-soft space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-accent-mint text-emerald-800 flex items-center justify-center">
                  <MessageCircle className="w-5 h-5 text-emerald-600" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-content-primary">WhatsApp Contact</h3>
                  <p className="text-[11px] text-content-secondary">Fast replies for quotes and questions</p>
                </div>
              </div>

              <p className="text-xs text-content-secondary leading-relaxed">
                Need a quick response? Message our studio directly on WhatsApp.
              </p>

              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors flex items-center justify-center gap-2 shadow-soft"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Chat on WhatsApp</span>
              </a>
            </div>

            {/* Studio Info */}
            <div className="p-6 rounded-3xl bg-surface border border-border shadow-soft space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-content-primary">Studio Information</h4>
              <div className="space-y-2 text-xs text-content-secondary">
                <div className="flex items-center gap-2.5">
                  <Mail className="w-4 h-4 text-content-secondary shrink-0" />
                  <span>{BRAND_CONFIG.supportEmail}</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <Phone className="w-4 h-4 text-content-secondary shrink-0" />
                  <span>{BRAND_CONFIG.phone}</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-content-secondary shrink-0 mt-0.5" />
                  <span>{BRAND_CONFIG.studio.name}, {BRAND_CONFIG.studio.city}, {BRAND_CONFIG.studio.state}, {BRAND_CONFIG.studio.country}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
