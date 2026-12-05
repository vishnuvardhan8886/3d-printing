import fs from "fs";
import path from "path";
import { Coupon, CouponRedemption, CouponDiscountType } from "@/types/database";
import { createAdminClient } from "@/lib/supabase/admin";

const DATA_DIR = path.join(process.cwd(), "src", "data");
const COUPONS_FILE = path.join(DATA_DIR, "coupons.json");
const REDEMPTIONS_FILE = path.join(DATA_DIR, "coupon_redemptions.json");

function isSupabaseLive(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      !process.env.NEXT_PUBLIC_SUPABASE_URL.includes("placeholder") &&
      process.env.SUPABASE_SERVICE_ROLE_KEY &&
      !process.env.SUPABASE_SERVICE_ROLE_KEY.includes("placeholder")
  );
}

const DEFAULT_COUPONS: Coupon[] = [
  {
    id: "cpn-welcome10",
    code: "WELCOME10",
    discount_type: "percentage",
    discount_value: 10,
    min_order_amount: 499,
    max_discount_amount: 200,
    start_date: new Date(Date.now() - 30 * 24 * 3600 * 1000).toISOString(),
    expiry_date: new Date(Date.now() + 180 * 24 * 3600 * 1000).toISOString(),
    total_usage_limit: 1000,
    per_customer_limit: 1,
    allowed_product_ids: null,
    allowed_category_ids: null,
    applies_to_custom_quotes: false,
    is_active: true,
    used_count: 3,
    created_at: new Date(Date.now() - 30 * 24 * 3600 * 1000).toISOString(),
  },
  {
    id: "cpn-printfest",
    code: "PRINTFEST",
    discount_type: "fixed",
    discount_value: 150,
    min_order_amount: 999,
    max_discount_amount: null,
    start_date: new Date(Date.now() - 10 * 24 * 3600 * 1000).toISOString(),
    expiry_date: new Date(Date.now() + 60 * 24 * 3600 * 1000).toISOString(),
    total_usage_limit: 500,
    per_customer_limit: 2,
    allowed_product_ids: null,
    allowed_category_ids: null,
    applies_to_custom_quotes: false,
    is_active: true,
    used_count: 5,
    created_at: new Date(Date.now() - 10 * 24 * 3600 * 1000).toISOString(),
  },
];

function readLocalFile<T>(filePath: string, fallback: T): T {
  try {
    if (!fs.existsSync(filePath)) {
      writeLocalFile(filePath, fallback);
      return fallback;
    }
    const raw = fs.readFileSync(filePath, "utf-8");
    return JSON.parse(raw) as T;
  } catch (err) {
    console.error(`Error reading ${filePath}:`, err);
    return fallback;
  }
}

function writeLocalFile<T>(filePath: string, data: T): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), "utf-8");
  } catch (err) {
    console.error(`Error writing ${filePath}:`, err);
  }
}

export async function getCoupons(options?: { activeOnly?: boolean }): Promise<Coupon[]> {
  if (isSupabaseLive()) {
    try {
      const supabase = createAdminClient();
      let query = supabase.from("coupons").select("*").order("created_at", { ascending: false });
      if (options?.activeOnly) {
        query = query.eq("is_active", true);
      }
      const { data, error } = await query;
      if (!error && data && data.length > 0) {
        return data as Coupon[];
      }
    } catch (err) {
      console.warn("Supabase coupons query error, fallback to local:", err);
    }
  }

  const coupons = readLocalFile<Coupon[]>(COUPONS_FILE, DEFAULT_COUPONS);
  if (options?.activeOnly) {
    const now = new Date();
    return coupons.filter(
      (c) => c.is_active && new Date(c.start_date) <= now && new Date(c.expiry_date) >= now
    );
  }
  return coupons;
}

export async function getCouponByCode(code: string): Promise<Coupon | null> {
  const normalized = code.trim().toUpperCase();
  const coupons = await getCoupons();
  return coupons.find((c) => c.code.toUpperCase() === normalized) || null;
}

export interface CreateCouponInput {
  code: string;
  discountType: CouponDiscountType;
  discountValue: number;
  minOrderAmount?: number;
  maxDiscountAmount?: number | null;
  startDate: string;
  expiryDate: string;
  totalUsageLimit?: number | null;
  perCustomerLimit?: number | null;
  allowedProductIds?: string[] | null;
  allowedCategoryIds?: string[] | null;
  appliesToCustomQuotes?: boolean;
  isActive?: boolean;
}

export async function createCoupon(input: CreateCouponInput): Promise<Coupon> {
  const normalizedCode = input.code.trim().toUpperCase();
  if (!normalizedCode) {
    throw new Error("Coupon code is required.");
  }

  const existing = await getCouponByCode(normalizedCode);
  if (existing) {
    throw new Error(`Coupon code '${normalizedCode}' already exists.`);
  }

  const rawInput = input as any;
  const discountType: CouponDiscountType = rawInput.discountType || rawInput.discount_type || "percentage";
  const discountValue = Number(rawInput.discountValue ?? rawInput.discount_value);

  if (isNaN(discountValue) || discountValue <= 0) {
    throw new Error("Discount value must be greater than zero.");
  }

  const minOrderAmount = Math.max(0, Number(rawInput.minOrderAmount ?? rawInput.min_order_amount) || 0);
  const maxDiscountAmount = (rawInput.maxDiscountAmount ?? rawInput.max_discount_amount)
    ? Number(rawInput.maxDiscountAmount ?? rawInput.max_discount_amount)
    : null;

  const startDate = (rawInput.startDate || rawInput.start_date)
    ? new Date(rawInput.startDate || rawInput.start_date).toISOString()
    : new Date().toISOString();

  const expiryDate = (rawInput.expiryDate || rawInput.expiry_date)
    ? new Date(rawInput.expiryDate || rawInput.expiry_date).toISOString()
    : new Date(Date.now() + 30 * 86400000).toISOString();

  const newCoupon: Coupon = {
    id: `cpn-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    code: normalizedCode,
    discount_type: discountType,
    discount_value: discountValue,
    min_order_amount: minOrderAmount,
    max_discount_amount: maxDiscountAmount,
    start_date: startDate,
    expiry_date: expiryDate,
    total_usage_limit: (rawInput.totalUsageLimit ?? rawInput.total_usage_limit) ? Number(rawInput.totalUsageLimit ?? rawInput.total_usage_limit) : null,
    per_customer_limit: (rawInput.perCustomerLimit ?? rawInput.per_customer_limit) ? Number(rawInput.perCustomerLimit ?? rawInput.per_customer_limit) : 1,
    allowed_product_ids: rawInput.allowedProductIds || rawInput.allowed_product_ids || null,
    allowed_category_ids: rawInput.allowedCategoryIds || rawInput.allowed_category_ids || null,
    applies_to_custom_quotes: rawInput.appliesToCustomQuotes ?? rawInput.applies_to_custom_quotes ?? false,
    is_active: rawInput.isActive ?? rawInput.is_active ?? true,
    used_count: 0,
    created_at: new Date().toISOString(),
  };

  const list = readLocalFile<Coupon[]>(COUPONS_FILE, DEFAULT_COUPONS);
  list.unshift(newCoupon);
  writeLocalFile(COUPONS_FILE, list);

  if (isSupabaseLive()) {
    try {
      const supabase = createAdminClient();
      await supabase.from("coupons").insert(newCoupon);
    } catch (err) {
      console.warn("Failed to sync coupon to Supabase:", err);
    }
  }

  return newCoupon;
}

export async function updateCoupon(id: string, updates: Partial<Coupon>): Promise<Coupon> {
  const list = readLocalFile<Coupon[]>(COUPONS_FILE, DEFAULT_COUPONS);
  const index = list.findIndex((c) => c.id === id);
  if (index === -1) {
    throw new Error(`Coupon not found: ${id}`);
  }

  const updated: Coupon = {
    ...list[index],
    ...updates,
    id: list[index].id,
  };

  list[index] = updated;
  writeLocalFile(COUPONS_FILE, list);

  if (isSupabaseLive()) {
    try {
      const supabase = createAdminClient();
      await supabase.from("coupons").update(updates).eq("id", id);
    } catch (err) {
      console.warn("Failed to update coupon in Supabase:", err);
    }
  }

  return updated;
}

export async function deleteCoupon(id: string): Promise<boolean> {
  const list = readLocalFile<Coupon[]>(COUPONS_FILE, DEFAULT_COUPONS);
  const filtered = list.filter((c) => c.id !== id);
  writeLocalFile(COUPONS_FILE, filtered);

  if (isSupabaseLive()) {
    try {
      const supabase = createAdminClient();
      await supabase.from("coupons").delete().eq("id", id);
    } catch (err) {
      console.warn("Failed to delete coupon in Supabase:", err);
    }
  }

  return true;
}

export interface CouponValidationResult {
  valid: boolean;
  coupon?: Coupon;
  discountAmount: number;
  finalSubtotal: number;
  error?: string;
}

export async function validateCoupon(params: {
  code: string;
  subtotal: number;
  items?: { productId: string; categoryId?: string; price: number; quantity: number }[];
  customerEmail?: string;
  isCustomQuote?: boolean;
}): Promise<CouponValidationResult> {
  const { code, subtotal, items = [], customerEmail, isCustomQuote = false } = params;

  if (!code || !code.trim()) {
    return { valid: false, discountAmount: 0, finalSubtotal: subtotal, error: "Please enter a coupon code." };
  }

  const coupon = await getCouponByCode(code.trim());
  if (!coupon) {
    return { valid: false, discountAmount: 0, finalSubtotal: subtotal, error: `Invalid coupon code '${code.trim().toUpperCase()}'.` };
  }

  if (!coupon.is_active) {
    return { valid: false, discountAmount: 0, finalSubtotal: subtotal, error: "This coupon is currently inactive." };
  }

  const now = new Date();
  if (new Date(coupon.start_date) > now) {
    return { valid: false, discountAmount: 0, finalSubtotal: subtotal, error: "This coupon campaign has not started yet." };
  }

  if (new Date(coupon.expiry_date) < now) {
    return { valid: false, discountAmount: 0, finalSubtotal: subtotal, error: "This coupon has expired." };
  }

  if (isCustomQuote && !coupon.applies_to_custom_quotes) {
    return {
      valid: false,
      discountAmount: 0,
      finalSubtotal: subtotal,
      error: "This coupon cannot be applied to custom 3D printing quotations.",
    };
  }

  if (coupon.min_order_amount > 0 && subtotal < coupon.min_order_amount) {
    return {
      valid: false,
      discountAmount: 0,
      finalSubtotal: subtotal,
      error: `Minimum order amount of ₹${coupon.min_order_amount} required to use this coupon.`,
    };
  }

  if (coupon.total_usage_limit != null && coupon.used_count >= coupon.total_usage_limit) {
    return { valid: false, discountAmount: 0, finalSubtotal: subtotal, error: "This coupon redemption limit has been reached." };
  }

  // Check per customer redemption limit
  if (customerEmail && coupon.per_customer_limit) {
    const redemptions = readLocalFile<CouponRedemption[]>(REDEMPTIONS_FILE, []);
    const userRedemptions = redemptions.filter(
      (r) => r.coupon_id === coupon.id && r.customer_email.toLowerCase() === customerEmail.toLowerCase()
    );
    if (userRedemptions.length >= coupon.per_customer_limit) {
      return {
        valid: false,
        discountAmount: 0,
        finalSubtotal: subtotal,
        error: `You have already redeemed this coupon the maximum allowed times (${coupon.per_customer_limit}).`,
      };
    }
  }

  // Check product or category restrictions
  let eligibleSubtotal = subtotal;
  if (coupon.allowed_product_ids && coupon.allowed_product_ids.length > 0) {
    const eligibleItems = items.filter((i) => coupon.allowed_product_ids!.includes(i.productId));
    if (eligibleItems.length === 0) {
      return {
        valid: false,
        discountAmount: 0,
        finalSubtotal: subtotal,
        error: "This coupon is not valid for any items in your cart.",
      };
    }
    eligibleSubtotal = eligibleItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
  }

  if (coupon.allowed_category_ids && coupon.allowed_category_ids.length > 0) {
    const eligibleItems = items.filter(
      (i) => i.categoryId && coupon.allowed_category_ids!.includes(i.categoryId)
    );
    if (eligibleItems.length === 0) {
      return {
        valid: false,
        discountAmount: 0,
        finalSubtotal: subtotal,
        error: "This coupon is not valid for the product categories in your cart.",
      };
    }
    eligibleSubtotal = eligibleItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
  }

  // Compute discount
  let discount = 0;
  if (coupon.discount_type === "percentage") {
    discount = (eligibleSubtotal * coupon.discount_value) / 100;
    if (coupon.max_discount_amount && discount > coupon.max_discount_amount) {
      discount = coupon.max_discount_amount;
    }
  } else {
    discount = coupon.discount_value;
  }

  // Prevent negative totals: discount cannot exceed subtotal
  discount = Math.min(discount, subtotal);
  discount = Math.round(discount * 100) / 100;

  const finalSubtotal = Math.max(0, Math.round((subtotal - discount) * 100) / 100);

  return {
    valid: true,
    coupon,
    discountAmount: discount,
    finalSubtotal,
  };
}

class AsyncMutex {
  private queue: Promise<any> = Promise.resolve();

  async runExclusive<T>(fn: () => Promise<T>): Promise<T> {
    const result = this.queue.then(() => fn());
    this.queue = result.then(() => {}, () => {});
    return result;
  }
}

const couponMutex = new AsyncMutex();

export async function redeemCouponAtomic(
  code: string,
  orderId: string,
  options?: { customerEmail?: string; customerId?: string | null; discountApplied?: number }
): Promise<{ success: boolean; coupon?: Coupon; error?: string }> {
  return couponMutex.runExclusive(async () => {
    const coupons = readLocalFile<Coupon[]>(COUPONS_FILE, DEFAULT_COUPONS);
    const couponIndex = coupons.findIndex((c) => c.code.toUpperCase() === code.trim().toUpperCase());
    if (couponIndex === -1) {
      return { success: false, error: "Coupon not found" };
    }

    const coupon = coupons[couponIndex];
    if (!coupon.is_active) {
      return { success: false, error: "Coupon is inactive" };
    }

    if (coupon.total_usage_limit != null && coupon.used_count >= coupon.total_usage_limit) {
      return { success: false, error: "Coupon usage limit reached" };
    }

    if (options?.customerEmail && coupon.per_customer_limit) {
      const redemptions = readLocalFile<CouponRedemption[]>(REDEMPTIONS_FILE, []);
      const userRedemptions = redemptions.filter(
        (r) => r.coupon_id === coupon.id && r.customer_email.toLowerCase() === options.customerEmail!.toLowerCase()
      );
      if (userRedemptions.length >= coupon.per_customer_limit) {
        return { success: false, error: "Per-customer redemption limit reached" };
      }
    }

    // Atomic increment
    coupon.used_count += 1;
    writeLocalFile(COUPONS_FILE, coupons);

    const redemptions = readLocalFile<CouponRedemption[]>(REDEMPTIONS_FILE, []);
    const entry: CouponRedemption = {
      id: `red-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      coupon_id: coupon.id,
      coupon_code: coupon.code,
      order_id: orderId,
      customer_id: options?.customerId || null,
      customer_email: options?.customerEmail || "anonymous",
      discount_applied: options?.discountApplied || 0,
      redeemed_at: new Date().toISOString(),
    };
    redemptions.unshift(entry);
    writeLocalFile(REDEMPTIONS_FILE, redemptions);

    if (isSupabaseLive()) {
      try {
        const supabase = createAdminClient();
        await supabase.from("coupon_redemptions").insert(entry);
        await supabase.from("coupons").update({ used_count: coupon.used_count }).eq("id", coupon.id);
      } catch (err) {
        console.warn("Failed to update Supabase in redeemCouponAtomic:", err);
      }
    }

    return { success: true, coupon };
  });
}

export async function recordCouponRedemption(params: {
  couponId: string;
  couponCode: string;
  orderId: string;
  customerEmail: string;
  discountApplied: number;
  customerId?: string | null;
}): Promise<void> {
  return couponMutex.runExclusive(async () => {
    // Atomically check usage limit before incrementing
    const coupons = readLocalFile<Coupon[]>(COUPONS_FILE, DEFAULT_COUPONS);
    const cIndex = coupons.findIndex((c) => c.id === params.couponId || c.code.toUpperCase() === params.couponCode.toUpperCase());
    if (cIndex !== -1) {
      if (coupons[cIndex].total_usage_limit != null && coupons[cIndex].used_count >= coupons[cIndex].total_usage_limit) {
        throw new Error("Coupon usage limit reached");
      }
      coupons[cIndex].used_count += 1;
      writeLocalFile(COUPONS_FILE, coupons);
    }

    const redemptions = readLocalFile<CouponRedemption[]>(REDEMPTIONS_FILE, []);
    const entry: CouponRedemption = {
      id: `red-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      coupon_id: params.couponId,
      coupon_code: params.couponCode,
      order_id: params.orderId,
      customer_id: params.customerId || null,
      customer_email: params.customerEmail,
      discount_applied: params.discountApplied,
      redeemed_at: new Date().toISOString(),
    };

    redemptions.unshift(entry);
    writeLocalFile(REDEMPTIONS_FILE, redemptions);

    if (isSupabaseLive()) {
      try {
        const supabase = createAdminClient();
        await supabase.from("coupon_redemptions").insert(entry);
        if (cIndex !== -1) {
          await supabase
            .from("coupons")
            .update({ used_count: coupons[cIndex].used_count })
            .eq("id", params.couponId);
        }
      } catch (err) {
        console.warn("Failed to record redemption in Supabase:", err);
      }
    }
  });
}
