import fs from "fs";
import path from "path";
import { CustomerWishlist } from "@/types/database";
import { getProducts } from "./productsStore";
import { createAdminClient } from "@/lib/supabase/admin";

const DATA_DIR = path.join(process.cwd(), "src", "data");
const WISHLISTS_FILE = path.join(DATA_DIR, "customer_wishlists.json");

function isSupabaseLive(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      !process.env.NEXT_PUBLIC_SUPABASE_URL.includes("placeholder") &&
      process.env.SUPABASE_SERVICE_ROLE_KEY &&
      !process.env.SUPABASE_SERVICE_ROLE_KEY.includes("placeholder")
  );
}

function readLocalWishlists(): CustomerWishlist[] {
  try {
    if (!fs.existsSync(WISHLISTS_FILE)) {
      writeLocalWishlists([]);
      return [];
    }
    const raw = fs.readFileSync(WISHLISTS_FILE, "utf-8");
    return JSON.parse(raw) as CustomerWishlist[];
  } catch (err) {
    console.error("Error reading customer_wishlists.json:", err);
    return [];
  }
}

function writeLocalWishlists(wishlists: CustomerWishlist[]): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(WISHLISTS_FILE, JSON.stringify(wishlists, null, 2), "utf-8");
  } catch (err) {
    console.error("Error writing customer_wishlists.json:", err);
  }
}

export async function getCustomerWishlist(customerId: string): Promise<any[]> {
  let itemIds: string[] = [];

  if (isSupabaseLive()) {
    try {
      const supabase = createAdminClient();
      const { data, error } = await supabase
        .from("customer_wishlists")
        .select("product_id")
        .eq("customer_id", customerId);

      if (!error && data) {
        itemIds = data.map((d: any) => d.product_id);
      }
    } catch (err) {
      console.warn("Supabase customer_wishlists query error, using local:", err);
    }
  }

  if (itemIds.length === 0) {
    const local = readLocalWishlists();
    itemIds = local.filter((w) => w.customer_id === customerId).map((w) => w.product_id);
  }

  if (itemIds.length === 0) return [];

  // Hydrate with active, published products
  const allProducts = await getProducts();
  const wishlistedProducts = itemIds
    .map((pid) => allProducts.find((p) => (p.id === pid || p.slug === pid) && !p.is_deleted && p.is_published))
    .filter(Boolean);

  return wishlistedProducts;
}

export async function addToWishlist(customerId: string, productId: string): Promise<boolean> {
  if (!customerId || !productId) return false;

  const local = readLocalWishlists();
  const exists = local.some((w) => w.customer_id === customerId && w.product_id === productId);

  if (!exists) {
    const entry: CustomerWishlist = {
      id: `wsh-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      customer_id: customerId,
      product_id: productId,
      created_at: new Date().toISOString(),
    };
    local.push(entry);
    writeLocalWishlists(local);

    if (isSupabaseLive()) {
      try {
        const supabase = createAdminClient();
        await supabase.from("customer_wishlists").upsert(entry);
      } catch (err) {
        console.warn("Failed to sync wishlist to Supabase:", err);
      }
    }
  }

  return true;
}

export async function removeFromWishlist(customerId: string, productId: string): Promise<boolean> {
  if (!customerId || !productId) return false;

  const local = readLocalWishlists();
  const filtered = local.filter(
    (w) => !(w.customer_id === customerId && (w.product_id === productId || w.id === productId))
  );
  writeLocalWishlists(filtered);

  if (isSupabaseLive()) {
    try {
      const supabase = createAdminClient();
      await supabase
        .from("customer_wishlists")
        .delete()
        .eq("customer_id", customerId)
        .eq("product_id", productId);
    } catch (err) {
      console.warn("Failed to delete wishlist item in Supabase:", err);
    }
  }

  return true;
}

export async function mergeGuestWishlist(customerId: string, guestProductIds: string[]): Promise<number> {
  if (!customerId || !Array.isArray(guestProductIds) || guestProductIds.length === 0) {
    return 0;
  }

  let addedCount = 0;
  const local = readLocalWishlists();

  for (const pid of guestProductIds) {
    const exists = local.some((w) => w.customer_id === customerId && w.product_id === pid);
    if (!exists) {
      const entry: CustomerWishlist = {
        id: `wsh-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        customer_id: customerId,
        product_id: pid,
        created_at: new Date().toISOString(),
      };
      local.push(entry);
      addedCount++;
    }
  }

  if (addedCount > 0) {
    writeLocalWishlists(local);
  }

  return addedCount;
}

