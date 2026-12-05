"use client";

import React, { useEffect, useState } from "react";
import { ProductForm } from "@/components/admin/ProductForm";
import { Product } from "@/types/database";

export default function EditProductPage({
  params,
}: {
  params: { id: string };
}) {
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`/api/products/${params.id}?admin=true`)
      .then((res) => {
        if (!res.ok) throw new Error("Product not found");
        return res.json();
      })
      .then((data) => {
        if (data.product) setProduct(data.product);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [params.id]);

  if (loading) {
    return <div className="p-12 text-center text-xs text-content-secondary">Loading product details...</div>;
  }

  if (error || !product) {
    return (
      <div className="p-12 text-center text-xs text-rose-600 font-semibold">
        {error || "Product not found."}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-extrabold text-content-primary tracking-tight">
          Edit Product: {product.name}
        </h1>
        <p className="text-xs text-content-secondary mt-1">
          Update pricing, dimensions, material options, and image gallery.
        </p>
      </div>

      <ProductForm initialProduct={product} isEditing={true} />
    </div>
  );
}

