"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  User,
  ShoppingBag,
  Clock,
  CheckCircle2,
  Lock,
  ArrowRight,
  LogOut,
  Mail,
  Phone,
  ShieldCheck,
  FileQuestion,
  Receipt,
} from "lucide-react";
import { Profile } from "@/types/database";
import { BRAND_CONFIG } from "@/config/brand";

export default function AccountPage() {
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  // Auth form state (if not logged in)
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/auth/me");
      const data = await res.json();
      if (res.ok && data.success) {
        setProfile(data.user);
      } else {
        setProfile(null);
      }
    } catch {
      setProfile(null);
    } finally {
      setLoading(false);
    }
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);

    try {
      const endpoint = authMode === "login" ? "/api/auth/login" : "/api/auth/register";
      const payload = authMode === "login"
        ? { email, password }
        : { email, password, full_name: fullName, phone };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Authentication failed");
      }

      setProfile(data.user);
    } catch (err: any) {
      setAuthError(err.message || "Failed to sign in");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setProfile(null);
    router.push("/");
    router.refresh();
  };

  if (loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center bg-[#FAFBFD]">
        <div className="text-xs text-content-secondary flex items-center gap-2">
          <span>Loading customer account...</span>
        </div>
      </div>
    );
  }

  // Not logged in: Show Login / Register form
  if (!profile) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center p-4 bg-[#FAFBFD]">
        <div className="max-w-md w-full bg-surface rounded-2xl border border-border p-8 shadow-soft space-y-6">
          <div className="text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-accent-blue/30 text-primary flex items-center justify-center mx-auto">
              <User className="w-6 h-6" />
            </div>
            <h1 className="text-xl font-extrabold text-content-primary">
              {authMode === "login" ? `Sign In to ${BRAND_CONFIG.name}` : "Create Customer Account"}
            </h1>
            <p className="text-xs text-content-secondary">
              Track your ready-made product orders, custom print fabrications, and invoices.
            </p>
          </div>

          {/* Tab Selector */}
          <div className="grid grid-cols-2 p-1 rounded-xl bg-slate-100 text-xs font-semibold">
            <button
              onClick={() => { setAuthMode("login"); setAuthError(null); }}
              className={`py-2 rounded-lg transition-all ${
                authMode === "login" ? "bg-surface text-content-primary shadow-xs" : "text-content-secondary"
              }`}
            >
              Sign In
            </button>
            <button
              onClick={() => { setAuthMode("register"); setAuthError(null); }}
              className={`py-2 rounded-lg transition-all ${
                authMode === "register" ? "bg-surface text-content-primary shadow-xs" : "text-content-secondary"
              }`}
            >
              Register
            </button>
          </div>

          {authError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold">
              {authError}
            </div>
          )}

          <form onSubmit={handleAuthSubmit} className="space-y-3.5 text-xs">
            {authMode === "register" && (
              <>
                <div>
                  <label className="block font-semibold text-content-primary mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    placeholder="Vikram Malhotra"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-[#FAFBFD] focus:outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-content-primary mb-1">Phone Number</label>
                  <input
                    type="tel"
                    placeholder="+91 98765 43210"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-[#FAFBFD] focus:outline-none focus:border-primary"
                  />
                </div>
              </>
            )}

            <div>
              <label className="block font-semibold text-content-primary mb-1">Email Address</label>
              <input
                type="email"
                required
                placeholder="vikram@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-[#FAFBFD] focus:outline-none focus:border-primary"
              />
            </div>

            <div>
              <label className="block font-semibold text-content-primary mb-1">Password</label>
              <input
                type="password"
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-[#FAFBFD] focus:outline-none focus:border-primary"
              />
            </div>

            <button
              type="submit"
              disabled={authLoading}
              className="w-full py-3 rounded-xl bg-primary hover:bg-primary-hover text-white font-bold shadow-soft transition-all disabled:opacity-60"
            >
              {authLoading ? "Processing..." : authMode === "login" ? "Sign In" : "Create Account"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // Logged in: Profile and Quick Navigation
  return (
    <div className="min-h-screen bg-[#FAFBFD] py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Profile Card */}
        <div className="bg-surface rounded-2xl border border-border p-6 shadow-soft flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-14 h-14 rounded-2xl bg-accent-blue/30 text-primary flex items-center justify-center font-bold text-xl">
              {profile.full_name?.charAt(0) || "U"}
            </div>
            <div>
              <h1 className="text-lg font-extrabold text-content-primary">{profile.full_name}</h1>
              <p className="text-xs text-content-secondary flex items-center gap-3 mt-0.5">
                <span className="flex items-center gap-1">
                  <Mail className="w-3 h-3" />
                  {profile.email}
                </span>
                {profile.phone && (
                  <span className="flex items-center gap-1">
                    <Phone className="w-3 h-3" />
                    {profile.phone}
                  </span>
                )}
              </p>
            </div>
          </div>

          <button
            onClick={handleLogout}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-border text-xs font-semibold text-content-secondary hover:bg-slate-50 transition-colors self-start sm:self-auto"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>

        {/* Quick Action Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Link
            href="/account/orders"
            className="bg-surface rounded-2xl border border-border p-5 shadow-soft hover:border-primary transition-all group"
          >
            <div className="w-10 h-10 rounded-xl bg-accent-blue/20 text-primary flex items-center justify-center mb-3">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-bold text-content-primary group-hover:text-primary transition-colors flex items-center justify-between">
              <span>My Orders</span>
              <ArrowRight className="w-4 h-4 text-content-secondary group-hover:translate-x-1 transition-all" />
            </h3>
            <p className="text-xs text-content-secondary mt-1">
              View active 3D printing orders, fabrication stages, and courier tracking.
            </p>
          </Link>

          <Link
            href="/custom-print"
            className="bg-surface rounded-2xl border border-border p-5 shadow-soft hover:border-primary transition-all group"
          >
            <div className="w-10 h-10 rounded-xl bg-[#EEEAF8] text-[#5b4582] flex items-center justify-center mb-3">
              <FileQuestion className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-bold text-content-primary group-hover:text-primary transition-colors flex items-center justify-between">
              <span>Custom 3D Print</span>
              <ArrowRight className="w-4 h-4 text-content-secondary group-hover:translate-x-1 transition-all" />
            </h3>
            <p className="text-xs text-content-secondary mt-1">
              Upload custom STL/OBJ files, get manual/automatic estimates, and pay advances.
            </p>
          </Link>

          <Link
            href="/products"
            className="bg-surface rounded-2xl border border-border p-5 shadow-soft hover:border-primary transition-all group"
          >
            <div className="w-10 h-10 rounded-xl bg-[#DDF3E7] text-[#1e5631] flex items-center justify-center mb-3">
              <Receipt className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-bold text-content-primary group-hover:text-primary transition-colors flex items-center justify-between">
              <span>Browse Products</span>
              <ArrowRight className="w-4 h-4 text-content-secondary group-hover:translate-x-1 transition-all" />
            </h3>
            <p className="text-xs text-content-secondary mt-1">
              Explore our ready-made 3D printed desk accessories, decor, and tools.
            </p>
          </Link>
        </div>
      </div>
    </div>
  );
}

