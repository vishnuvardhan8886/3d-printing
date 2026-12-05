"use client";

import React, { useState } from "react";
import { Navbar } from "@/components/Navbar";
import { Hero } from "@/components/Hero";
import { Categories } from "@/components/Categories";
import { ProductSection } from "@/components/ProductSection";
import { About } from "@/components/About";
import { Contact } from "@/components/Contact";
import { Footer } from "@/components/Footer";
import { QuoteModal } from "@/components/QuoteModal";

export default function Home() {
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [isQuoteOpen, setIsQuoteOpen] = useState(false);

  const handleCategorySelect = (categoryId: string) => {
    setSelectedCategory(categoryId);
    const productsElement = document.getElementById("products");
    if (productsElement) {
      productsElement.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-background text-content-primary">
      {/* 1. Navbar */}
      <Navbar onOpenQuote={() => setIsQuoteOpen(true)} />

      <main className="flex-1">
        {/* 2. Hero Section */}
        <Hero />

        {/* 3. Categories */}
        <Categories
          selectedCategory={selectedCategory}
          onSelectCategory={handleCategorySelect}
        />

        {/* 4. Products Section (8 Products Grid, Filtering, Search, Details Modal) */}
        <ProductSection
          selectedCategory={selectedCategory}
          onSelectCategory={setSelectedCategory}
        />

        {/* 5. About Section */}
        <About />

        {/* 6. Contact Section */}
        <Contact />
      </main>

      {/* 7. Footer */}
      <Footer />

      {/* Quote Modal */}
      <QuoteModal isOpen={isQuoteOpen} onClose={() => setIsQuoteOpen(false)} />
    </div>
  );
}
