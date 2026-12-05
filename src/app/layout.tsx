import type { Metadata } from "next";
import "./globals.css";
import { CartProvider } from "@/context/CartContext";
import { CartDrawer } from "@/components/CartDrawer";
import { BRAND_CONFIG } from "@/config/brand";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || BRAND_CONFIG.websiteUrl),
  title: {
    default: `${BRAND_CONFIG.name} — Precision 3D Printing Studio Bengaluru`,
    template: `%s | ${BRAND_CONFIG.name}`,
  },
  description:
    `${BRAND_CONFIG.tagline} Discover thoughtfully designed 3D-printed products and on-demand custom additive manufacturing in Bengaluru, India. 0.12mm precision slicing in Eco PLA, PETG, ABS, and TPU.`,
  keywords: [
    "VIFORGE 3D",
    "3D printing India",
    "3D printing Bengaluru",
    "custom 3D print",
    "architectural home decor",
    "desk accessories 3D print",
    "additive manufacturing",
    "rapid prototyping",
    "PLA PETG 3D printing",
  ],
  authors: [{ name: `${BRAND_CONFIG.name} Studio` }],
  creator: BRAND_CONFIG.name,
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: BRAND_CONFIG.websiteUrl,
    siteName: BRAND_CONFIG.name,
    title: `${BRAND_CONFIG.name} — ${BRAND_CONFIG.tagline}`,
    description:
      `Crafted in Bengaluru with 0.12mm precision. Architectural home decor, desk accessories, and custom on-demand 3D printing by ${BRAND_CONFIG.name}.`,
  },
  twitter: {
    card: "summary_large_image",
    title: `${BRAND_CONFIG.name} — ${BRAND_CONFIG.tagline}`,
    description: `Curated 3D printed objects and industrial custom additive manufacturing by ${BRAND_CONFIG.name}.`,
  },
};

const storeSchema = {
  "@context": "https://schema.org",
  "@type": "Store",
  name: BRAND_CONFIG.name,
  image: "https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=800&q=80",
  url: BRAND_CONFIG.websiteUrl,
  telephone: BRAND_CONFIG.phone,
  priceRange: "₹₹",
  address: {
    "@type": "PostalAddress",
    streetAddress: BRAND_CONFIG.studio.line1,
    addressLocality: BRAND_CONFIG.studio.city,
    addressRegion: BRAND_CONFIG.studio.state,
    postalCode: BRAND_CONFIG.studio.postalCode,
    addressCountry: "IN",
  },
  geo: {
    "@type": "GeoCoordinates",
    latitude: 12.9716,
    longitude: 77.5946,
  },
  openingHoursSpecification: [
    {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
      opens: "10:00",
      closes: "19:00",
    },
  ],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(storeSchema)
              .replace(/</g, "\\u003c")
              .replace(/>/g, "\\u003e")
              .replace(/&/g, "\\u0026"),
          }}
        />
      </head>
      <body className="bg-background text-content-primary antialiased font-sans">
        <CartProvider>
          {children}
          <CartDrawer />
        </CartProvider>
      </body>
    </html>
  );
}
