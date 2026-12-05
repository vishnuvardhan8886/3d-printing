import React from "react";
import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Compass, ArrowLeft, Box, Sparkles } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[#FAFBFD] flex flex-col text-[#253047]">
      <Navbar />

      <main className="flex-1 flex items-center justify-center py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-md w-full text-center space-y-6">
          <div className="w-20 h-20 rounded-3xl bg-[#E5EEFA] text-[#253047] flex items-center justify-center mx-auto shadow-soft">
            <Compass className="w-10 h-10 text-primary animate-pulse" />
          </div>

          <div className="space-y-2">
            <span className="text-xs font-bold text-primary uppercase tracking-widest bg-primary/10 px-3 py-1 rounded-full">
              404 Page Not Found
            </span>
            <h1 className="text-3xl font-extrabold text-[#253047] tracking-tight">
              Looks like you have ventured off the print bed
            </h1>
            <p className="text-sm text-[#788397]">
              The page or CAD model you are seeking does not exist, has been archived, or moved to a new build plate.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <Link
              href="/"
              className="w-full sm:w-auto px-6 py-3 rounded-2xl bg-primary text-white font-semibold text-sm shadow-soft hover:bg-primary-hover transition-all flex items-center justify-center gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              Return Home
            </Link>
            <Link
              href="/products"
              className="w-full sm:w-auto px-6 py-3 rounded-2xl bg-white border border-[#E8ECF2] text-[#253047] font-semibold text-sm hover:bg-[#FAFBFD] transition-all flex items-center justify-center gap-2"
            >
              <Box className="w-4 h-4 text-[#788397]" />
              Explore Catalog
            </Link>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}

