import { Metadata } from "next";
import { notFound } from "next/navigation";
import { getProductByIdOrSlug } from "@/lib/productsStore";
import { getProductRatingSummary } from "@/lib/reviewsStore";
import ProductDetailClient from "./ProductDetailClient";
import { BRAND_CONFIG } from "@/config/brand";

interface Props {
  params: { slug: string };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const product = await getProductByIdOrSlug(params.slug);
  if (!product || product.is_deleted || !product.is_published) {
    return {
      title: `Product Not Found — ${BRAND_CONFIG.name}`,
    };
  }

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || BRAND_CONFIG.websiteUrl;
  const canonicalUrl = `${siteUrl}/products/${product.slug}`;
  const description =
    product.short_description ||
    product.description?.slice(0, 160) ||
    `Precision 3D printed model engineered with industrial accuracy by ${BRAND_CONFIG.name}.`;
  const imageUrl =
    product.images?.[0]?.image_url ||
    product.image ||
    "https://images.unsplash.com/photo-1579783902614-a3fb3927b675?auto=format&fit=crop&w=800&q=80";

  return {
    title: `${product.name} — ${BRAND_CONFIG.name}`,
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: `${product.name} | ${BRAND_CONFIG.name}`,
      description,
      url: canonicalUrl,
      siteName: BRAND_CONFIG.name,
      images: [
        {
          url: imageUrl,
          width: 800,
          height: 800,
          alt: product.name,
        },
      ],
      type: "website",
    },
  };
}

export default async function ProductDetailPage({ params }: Props) {
  const product = await getProductByIdOrSlug(params.slug);
  if (!product || product.is_deleted || !product.is_published) {
    notFound();
  }

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || BRAND_CONFIG.websiteUrl;
  const reviewSummary = await getProductRatingSummary(product.id);

  // Schema.org Product Structured Data
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description || product.short_description,
    image:
      product.images?.[0]?.image_url ||
      product.image ||
      "https://images.unsplash.com/photo-1579783902614-a3fb3927b675?auto=format&fit=crop&w=800&q=80",
    sku: product.id,
    brand: {
      "@type": "Brand",
      name: BRAND_CONFIG.name,
    },
    offers: {
      "@type": "Offer",
      url: `${siteUrl}/products/${product.slug}`,
      priceCurrency: "INR",
      price: product.price,
      availability:
        (product.stock_quantity ?? 20) > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      seller: {
        "@type": "Organization",
        name: BRAND_CONFIG.name,
      },
    },
    ...(reviewSummary.total_reviews > 0 && {
      aggregateRating: {
        "@type": "AggregateRating",
        ratingValue: reviewSummary.average_rating,
        reviewCount: reviewSummary.total_reviews,
      },
    }),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd)
            .replace(/</g, "\\u003c")
            .replace(/>/g, "\\u003e")
            .replace(/&/g, "\\u0026"),
        }}
      />
      <ProductDetailClient initialProduct={product} slug={params.slug} />
    </>
  );
}
