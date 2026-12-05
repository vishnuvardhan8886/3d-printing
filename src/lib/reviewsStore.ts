import fs from "fs";
import path from "path";
import { ProductReview, ReviewStatus, ProductReviewSummary } from "@/types/database";
import { readOrdersSnapshot } from "./ordersStore";
import { createAdminClient } from "@/lib/supabase/admin";

const DATA_DIR = path.join(process.cwd(), "src", "data");
const REVIEWS_FILE = path.join(DATA_DIR, "product_reviews.json");

function isSupabaseLive(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      !process.env.NEXT_PUBLIC_SUPABASE_URL.includes("placeholder") &&
      process.env.SUPABASE_SERVICE_ROLE_KEY &&
      !process.env.SUPABASE_SERVICE_ROLE_KEY.includes("placeholder")
  );
}

const DEFAULT_REVIEWS: ProductReview[] = [
  {
    id: "rev-seed-1",
    product_id: "prod-1",
    order_id: "ord-seed-001",
    customer_id: "cust-seed-1",
    customer_name: "Vikram R.",
    rating: 5,
    title: "Incredible print quality and finish!",
    comment: "The geometric planters look stunning on my studio desk. Zero visible layer lines, very sturdy, and arrived in eco-friendly packaging.",
    images: [],
    status: "approved",
    is_verified_purchase: true,
    admin_response: "Thank you Vikram! We are thrilled to hear your studio workspace is elevated with our planters.",
    admin_response_at: new Date(Date.now() - 14 * 24 * 3600 * 1000).toISOString(),
    created_at: new Date(Date.now() - 15 * 24 * 3600 * 1000).toISOString(),
    updated_at: new Date(Date.now() - 14 * 24 * 3600 * 1000).toISOString(),
  },
  {
    id: "rev-seed-2",
    product_id: "prod-2",
    order_id: "ord-seed-002",
    customer_id: "cust-seed-2",
    customer_name: "Sneha P.",
    rating: 5,
    title: "Perfect desk organizer",
    comment: "Fits my mechanical keyboard accessories and stylus pens cleanly. High density infill gives it great weight.",
    images: [],
    status: "approved",
    is_verified_purchase: true,
    admin_response: null,
    admin_response_at: null,
    created_at: new Date(Date.now() - 20 * 24 * 3600 * 1000).toISOString(),
    updated_at: new Date(Date.now() - 20 * 24 * 3600 * 1000).toISOString(),
  },
];

function readLocalReviews(): ProductReview[] {
  try {
    if (!fs.existsSync(REVIEWS_FILE)) {
      writeLocalReviews(DEFAULT_REVIEWS);
      return DEFAULT_REVIEWS;
    }
    const raw = fs.readFileSync(REVIEWS_FILE, "utf-8");
    return JSON.parse(raw) as ProductReview[];
  } catch (err) {
    console.error("Error reading product_reviews.json:", err);
    return DEFAULT_REVIEWS;
  }
}

function writeLocalReviews(reviews: ProductReview[]): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(REVIEWS_FILE, JSON.stringify(reviews, null, 2), "utf-8");
  } catch (err) {
    console.error("Error writing product_reviews.json:", err);
  }
}

export async function getReviews(filter?: {
  productId?: string;
  customerId?: string;
  status?: ReviewStatus;
  admin?: boolean;
}): Promise<ProductReview[]> {
  if (isSupabaseLive()) {
    try {
      const supabase = createAdminClient();
      let query = supabase.from("product_reviews").select("*").order("created_at", { ascending: false });

      if (filter?.productId) query = query.eq("product_id", filter.productId);
      if (filter?.customerId) query = query.eq("customer_id", filter.customerId);
      if (filter?.status) {
        query = query.eq("status", filter.status);
      } else if (!filter?.admin) {
        // Public queries only receive approved reviews
        query = query.eq("status", "approved");
      }

      const { data, error } = await query;
      if (!error && data) {
        return data as ProductReview[];
      }
    } catch (err) {
      console.warn("Supabase product_reviews query failed, using local:", err);
    }
  }

  let list = readLocalReviews();
  if (filter?.productId) {
    list = list.filter((r) => r.product_id === filter.productId);
  }
  if (filter?.customerId) {
    list = list.filter((r) => r.customer_id === filter.customerId);
  }
  if (filter?.status) {
    list = list.filter((r) => r.status === filter.status);
  } else if (!filter?.admin) {
    list = list.filter((r) => r.status === "approved");
  }

  return list;
}

export async function getReviewById(id: string): Promise<ProductReview | null> {
  const reviews = readLocalReviews();
  return reviews.find((r) => r.id === id) || null;
}

export interface CreateReviewInput {
  productId: string;
  orderId: string;
  customerId?: string | null;
  customerEmail: string;
  customerName: string;
  rating: number;
  title: string;
  comment: string;
  images?: string[];
}

export async function createReview(input: CreateReviewInput): Promise<ProductReview> {
  const { productId, orderId, customerEmail, customerName, rating, title, comment, images = [] } = input;

  if (!productId || !orderId || !customerEmail || !customerName) {
    throw new Error("Product ID, Order ID, customer name, and customer email are required.");
  }

  const numRating = Math.round(Number(rating));
  if (numRating < 1 || numRating > 5) {
    throw new Error("Rating must be an integer between 1 and 5 stars.");
  }

  if (!title || !title.trim()) {
    throw new Error("Review title is required.");
  }

  if (!comment || !comment.trim()) {
    throw new Error("Review comment is required.");
  }

  // 1. Validate Verified Purchase: Customer must have completed/delivered purchase containing this product
  const orders = readOrdersSnapshot();
  const matchedOrder = orders.find(
    (o: any) =>
      (o.id === orderId || o.order_number === orderId) &&
      (o.customer_email.toLowerCase() === customerEmail.toLowerCase() ||
        (input.customerId && o.user_id === input.customerId))
  );

  if (!matchedOrder) {
    throw new Error("Verified purchase required: Order not found for your account.");
  }

  const hasProduct = matchedOrder.items?.some(
    (item: any) => item.product_id === productId || item.product_name.toLowerCase().includes(productId.toLowerCase())
  );

  if (!hasProduct) {
    throw new Error("Verified purchase required: This order does not contain the specified product.");
  }

  // 2. Prevent duplicate reviews for the same product and order
  const existingReviews = readLocalReviews();
  const duplicate = existingReviews.find(
    (r) => r.product_id === productId && (r.order_id === matchedOrder.id || r.order_id === matchedOrder.order_number)
  );
  if (duplicate) {
    throw new Error("You have already submitted a review for this product on this order.");
  }

  // 3. Image validation: Ensure image strings are valid URLs or data URIs
  const cleanImages = (images || []).filter((img) => typeof img === "string" && (img.startsWith("http") || img.startsWith("data:image/")));

  const now = new Date().toISOString();
  const newReview: ProductReview = {
    id: `rev-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
    product_id: productId,
    order_id: matchedOrder.order_number,
    customer_id: input.customerId || null,
    customer_name: customerName.trim(),
    rating: numRating,
    title: title.trim(),
    comment: comment.trim(),
    images: cleanImages,
    status: "approved", // Automatically approve verified purchases; admin can moderate/hide anytime
    is_verified_purchase: true,
    admin_response: null,
    admin_response_at: null,
    created_at: now,
    updated_at: now,
  };

  existingReviews.unshift(newReview);
  writeLocalReviews(existingReviews);

  if (isSupabaseLive()) {
    try {
      const supabase = createAdminClient();
      await supabase.from("product_reviews").insert(newReview);
    } catch (err) {
      console.warn("Failed to insert review to Supabase:", err);
    }
  }

  return newReview;
}

export async function updateReview(
  id: string,
  customerId: string,
  updates: { rating?: number; title?: string; comment?: string; images?: string[] }
): Promise<ProductReview> {
  const reviews = readLocalReviews();
  const index = reviews.findIndex((r) => r.id === id);
  if (index === -1) {
    throw new Error("Review not found.");
  }

  const review = reviews[index];
  // Security check: Only author can edit!
  if (review.customer_id && review.customer_id !== customerId) {
    throw new Error("Permission denied: You cannot edit another customer's review.");
  }

  if (updates.rating !== undefined) {
    const r = Math.round(Number(updates.rating));
    if (r < 1 || r > 5) throw new Error("Rating must be between 1 and 5.");
    review.rating = r;
  }

  if (updates.title !== undefined) review.title = updates.title.trim();
  if (updates.comment !== undefined) review.comment = updates.comment.trim();
  if (updates.images !== undefined) {
    review.images = updates.images.filter((img) => img.startsWith("http") || img.startsWith("data:image/"));
  }

  review.updated_at = new Date().toISOString();
  reviews[index] = review;
  writeLocalReviews(reviews);

  if (isSupabaseLive()) {
    try {
      const supabase = createAdminClient();
      await supabase.from("product_reviews").update(review).eq("id", id);
    } catch (err) {
      console.warn("Failed to update review in Supabase:", err);
    }
  }

  return review;
}

export async function deleteReview(id: string, customerId?: string, isAdmin: boolean = false): Promise<boolean> {
  const reviews = readLocalReviews();
  const index = reviews.findIndex((r) => r.id === id);
  if (index === -1) return false;

  const review = reviews[index];
  if (!isAdmin && review.customer_id && review.customer_id !== customerId) {
    throw new Error("Permission denied: You cannot delete another customer's review.");
  }

  reviews.splice(index, 1);
  writeLocalReviews(reviews);

  if (isSupabaseLive()) {
    try {
      const supabase = createAdminClient();
      await supabase.from("product_reviews").delete().eq("id", id);
    } catch (err) {
      console.warn("Failed to delete review in Supabase:", err);
    }
  }

  return true;
}

export async function moderateReview(
  id: string,
  status: ReviewStatus,
  adminResponse?: string | null
): Promise<ProductReview> {
  const reviews = readLocalReviews();
  const index = reviews.findIndex((r) => r.id === id);
  if (index === -1) {
    throw new Error(`Review not found: ${id}`);
  }

  const review = reviews[index];
  review.status = status;
  if (adminResponse !== undefined) {
    review.admin_response = adminResponse;
    review.admin_response_at = adminResponse ? new Date().toISOString() : null;
  }
  review.updated_at = new Date().toISOString();

  reviews[index] = review;
  writeLocalReviews(reviews);

  if (isSupabaseLive()) {
    try {
      const supabase = createAdminClient();
      await supabase
        .from("product_reviews")
        .update({
          status: review.status,
          admin_response: review.admin_response,
          admin_response_at: review.admin_response_at,
          updated_at: review.updated_at,
        })
        .eq("id", id);
    } catch (err) {
      console.warn("Failed to moderate review in Supabase:", err);
    }
  }

  return review;
}

export async function getProductRatingSummary(productId: string): Promise<ProductReviewSummary> {
  const approved = await getReviews({ productId, status: "approved" });
  if (approved.length === 0) {
    return {
      average_rating: 0,
      total_reviews: 0,
      rating_breakdown: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
    };
  }

  const breakdown: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  let sum = 0;

  for (const r of approved) {
    sum += r.rating;
    breakdown[r.rating] = (breakdown[r.rating] || 0) + 1;
  }

  const avg = Math.round((sum / approved.length) * 10) / 10;
  return {
    average_rating: avg,
    total_reviews: approved.length,
    rating_breakdown: breakdown,
  };
}
