"use client";

import React from "react";
import { ProductForm } from "@/components/admin/ProductForm";

export default function NewProductPage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-extrabold text-content-primary tracking-tight">
          Create New Product
        </h1>
        <p className="text-xs text-content-secondary mt-1">
          Add a ready-made 3D printed object to your public catalog.
        </p>
      </div>

      <ProductForm isEditing={false} />
    </div>
  );
}

