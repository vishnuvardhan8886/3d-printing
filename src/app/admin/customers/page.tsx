"use client";

import React from "react";
import { Users, Mail, Phone, ShoppingBag } from "lucide-react";

export default function AdminCustomersPage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-content-primary tracking-tight">
            Customer Directory
          </h1>
          <p className="text-xs text-content-secondary mt-1">
            Registered accounts, custom request history, and lifetime order totals.
          </p>
        </div>
      </div>

      <div className="bg-surface rounded-2xl border border-border shadow-soft p-6">
        <div className="text-center py-12 max-w-sm mx-auto space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 text-content-primary flex items-center justify-center mx-auto">
            <Users className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-content-primary">Customer Profiles</h3>
          <p className="text-xs text-content-secondary leading-relaxed">
            Profiles synchronized from Supabase Auth with associated shipping addresses, custom model requests, and order histories.
          </p>
        </div>
      </div>
    </div>
  );
}

