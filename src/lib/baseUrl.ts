/**
 * VIFORGE 3D — Base URL Resolution Helper
 * Dynamically resolves the canonical base URL across local development, Vercel staging preview,
 * and production custom domains.
 */

export function getBaseUrl(): string {
  // 1. Explicitly configured public URL (custom domain or staging URL)
  if (process.env.NEXT_PUBLIC_APP_URL && !process.env.NEXT_PUBLIC_APP_URL.includes("placeholder")) {
    return process.env.NEXT_PUBLIC_APP_URL.replace(/\/$/, "");
  }

  // 2. Vercel deployment URL (automatically injected on preview/staging deployments)
  if (process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL}`;
  }

  // 3. Local development fallback
  const port = process.env.PORT || "3005";
  return `http://localhost:${port}`;
}

