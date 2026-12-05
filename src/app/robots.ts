import { MetadataRoute } from "next";
import { BRAND_CONFIG } from "@/config/brand";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || BRAND_CONFIG.websiteUrl;

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/admin/",
          "/api/",
          "/account/",
          "/checkout/",
          "/orders/track/",
          "/quotes/",
        ],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
