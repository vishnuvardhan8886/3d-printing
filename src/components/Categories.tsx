import React from "react";
import { CATEGORIES } from "@/data/categories";
import { CategoryId } from "@/types";

interface CategoriesProps {
  selectedCategory: string;
  onSelectCategory: (categoryId: string) => void;
}

export const Categories: React.FC<CategoriesProps> = ({ selectedCategory, onSelectCategory }) => {
  return (
    <section className="py-12 border-t border-border bg-surface">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-xl mx-auto mb-8 space-y-2">
          <h2 className="text-2xl sm:text-3xl font-bold text-content-primary">Categories</h2>
          <p className="text-xs sm:text-sm text-content-secondary">
            Browse our core design collections made for utility and aesthetics.
          </p>
        </div>

        {/* 4 Simple Category Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
          {CATEGORIES.map((category) => {
            const isSelected = selectedCategory === category.id;
            return (
              <div
                key={category.id}
                onClick={() => onSelectCategory(category.id)}
                className={`group rounded-2xl overflow-hidden border cursor-pointer transition-all duration-200 bg-background ${
                  isSelected
                    ? "border-primary ring-2 ring-primary/20 shadow-soft-md"
                    : "border-border hover:border-slate-300 hover:shadow-soft"
                }`}
              >
                <div className="aspect-[4/3] w-full overflow-hidden bg-slate-100">
                  <img
                    src={category.image || "/images/product-placeholder.svg"}
                    alt={category.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = "/images/product-placeholder.svg";
                    }}
                  />
                </div>
                <div className="p-4 text-center">
                  <h3 className="text-sm font-semibold text-content-primary group-hover:text-primary transition-colors">
                    {category.title}
                  </h3>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

