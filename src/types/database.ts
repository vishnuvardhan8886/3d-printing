export type UserRole = "admin" | "customer" | "staff";

export interface Profile {
  id: string;
  full_name: string;
  email: string;
  phone?: string | null;
  role: UserRole;
  created_at: string;
  updated_at: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  image_url?: string | null;
  display_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ProductImage {
  id: string;
  product_id: string;
  image_url: string;
  storage_path?: string | null;
  display_order: number;
  is_primary: boolean;
  alt_text?: string | null;
  image_type?: "studio_photo" | "cad_render" | "concept_illustration" | "dimension_drawing";
  is_illustration?: boolean;
  created_at: string;
}

export interface ProductApprovalChecklist {
  details_confirmed: boolean;          // 1. Product details are correct
  real_photos_uploaded: boolean;       // 2. Real product photographs are uploaded
  material_available: boolean;         // 3. Material is available
  cost_calculation_valid: boolean;     // 4. Cost calculation is valid
  selling_price_approved: boolean;     // 5. Selling price is approved
  delivery_production_correct: boolean;// 6. Delivery and production details are correct
  approved_by?: string | null;
  approved_at?: string | null;
  approval_notes?: string | null;
}

export interface Material {
  id: string;
  name: string;
  type: string;
  brand?: string | null;
  color: string;
  density_g_cm3: number;
  purchase_price: number;
  spool_weight_grams: number;
  cost_per_gram: number;
  current_stock_grams: number;
  min_stock_threshold_grams: number;
  low_stock_threshold?: number;
  supplier_name?: string | null;
  storage_location?: string | null;
  notes?: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface MaterialPurchase {
  id: string;
  material_id: string;
  purchase_date: string;
  supplier_name: string;
  brand?: string | null;
  purchase_price: number;
  weight_grams: number;
  cost_per_gram: number;
  invoice_number?: string | null;
  notes?: string | null;
  created_by?: string | null;
  created_at: string;
  material?: Material;
}

export interface MaterialStock {
  id: string;
  material_id: string;
  transaction_type: "purchase" | "production_usage" | "spoilage" | "adjustment";
  quantity_grams: number;
  balance_after_grams: number;
  reference_type?: string | null;
  reference_id?: string | null;
  notes?: string | null;
  created_at: string;
}

export interface PricingSetting {
  id: string;
  setting_key: string;
  setting_name: string;
  value: number;
  unit: string;
  description?: string | null;
  updated_at: string;
}

export interface ActualProductionCost {
  actual_filament_grams: number;
  actual_print_time_hours: number;
  actual_material_cost: number;
  actual_electricity_cost: number;
  actual_labour_cost: number;
  actual_finishing_cost: number;
  actual_packaging_cost: number;
  actual_failed_print_allowance: number;
  actual_machine_cost: number;
  actual_maintenance_cost: number;
  actual_total_cost: number;
  actual_gross_profit: number; // selling_price - actual_total_cost
  actual_margin_percent: number; // (actual_gross_profit / selling_price) * 100
  variance_amount: number; // actual_total_cost - estimated_total_cost
  variance_percent: number; // ((actual_total_cost - estimated_total_cost) / estimated_total_cost) * 100
  is_physically_calibrated: boolean;
  calibrated_at?: string;
  calibrated_by?: string;
  notes?: string;
}

export interface ProductCostProfile {
  id: string;
  product_id: string;
  material_id?: string | null;
  material_type?: string;
  material_grams: number;
  wastage_percent: number;
  effective_material_grams: number;
  material_cost_snapshot: number;
  print_time_hours: number;
  electricity_cost: number;
  machine_depreciation_cost?: number;
  machine_cost: number;
  maintenance_cost?: number;
  labour_cost: number;
  finishing_cost: number;
  packaging_cost: number;
  failed_print_allowance?: number;
  design_setup_cost?: number;
  delivery_handling_cost?: number;
  other_expenses: number;
  total_production_cost: number;
  profit_markup_percent: number;
  suggested_price: number;
  manual_override_price?: number | null;
  multi_materials?: any[] | null;
  created_at: string;
  updated_at: string;
  material?: Material | null;
}

export interface OrderCostSnapshot {
  id: string;
  order_id: string;
  order_item_id?: string | null;
  product_id?: string | null;
  product_name: string;
  materials_breakdown: any[];
  total_material_cost: number;
  electricity_cost: number;
  machine_cost: number;
  labour_cost: number;
  finishing_cost: number;
  packaging_cost: number;
  other_expenses: number;
  total_production_cost: number;
  profit_markup_percent: number;
  profit_amount: number;
  selling_price: number;
  created_at: string;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  description: string;
  category_id?: string | null;
  category?: Category | null;
  price: number;
  discount_price?: number | null;
  suggested_price?: number | null;
  material: string;
  colors: string[];
  dimensions?: string | null;
  length_mm?: number | null;
  width_mm?: number | null;
  height_mm?: number | null;
  weight_grams?: number | null;
  estimated_print_time_hours?: number | null;
  stock_quantity: number;
  is_made_to_order: boolean;
  is_featured: boolean;
  is_published: boolean;
  is_deleted: boolean;
  approval_status?: "draft_pending_review" | "ready_for_approval" | "approved" | "rejected";
  approval_checklist?: ProductApprovalChecklist;
  is_physically_calibrated?: boolean;
  actual_cost?: ActualProductionCost | null;
  launch_cohort?: boolean;
  launch_cohort_approved_at?: string | null;
  launch_cohort_approved_by?: string | null;
  images?: ProductImage[];
  cost_profile?: ProductCostProfile | null;
  created_at: string;
  updated_at: string;
}

export type CustomRequestStatus =
  | "submitted"
  | "under_review"
  | "need_more_info"
  | "ready_for_quotation"
  | "quoted"
  | "accepted"
  | "rejected"
  | "cancelled";

export interface RequestStatusHistoryEntry {
  status: CustomRequestStatus;
  note?: string;
  updated_at: string;
  updated_by?: string;
}

export interface CustomRequest {
  id: string;
  request_number: string;
  user_id?: string | null;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  model_description: string;
  quantity: number;
  dimensions?: string | null;
  length_mm?: number | null;
  width_mm?: number | null;
  height_mm?: number | null;
  preferred_material?: string | null;
  preferred_color?: string | null;
  deadline?: string | null;
  delivery_preference: "courier" | "pickup";
  additional_instructions?: string | null;
  status: CustomRequestStatus;
  admin_notes?: string | null;
  customer_token?: string | null;
  status_history?: RequestStatusHistoryEntry[];
  files?: RequestFile[];
  created_at: string;
  updated_at: string;
}

export interface RequestFile {
  id: string;
  request_id: string;
  file_name: string;
  file_size_bytes: number;
  file_type: string;
  file_category?: "model" | "reference_image" | "document";
  mime_type?: string;
  file_extension?: string;
  storage_path: string;
  file_url?: string | null;
  is_model: boolean;
  created_at: string;
}

export type QuoteStatus =
  | "draft"
  | "sent"
  | "accepted"
  | "rejected"
  | "changes_requested"
  | "expired";

export interface Quote {
  id: string;
  quote_number: string;
  request_id?: string | null;
  customer_id?: string | null;
  customer_name: string;
  customer_email: string;
  customer_phone?: string | null;
  material_cost: number;
  printing_cost: number;
  finishing_cost: number;
  delivery_fee: number;
  discount_amount: number;
  subtotal: number;
  tax_amount: number;
  total_amount: number;
  advance_percentage: number;
  advance_amount: number;
  balance_amount: number;
  valid_until?: string | null;
  status: QuoteStatus;
  change_request_notes?: string | null;
  internal_notes?: string | null;
  created_by?: string | null;
  items?: QuoteItem[];
  created_at: string;
  updated_at: string;
}

export interface QuoteItem {
  id: string;
  quote_id: string;
  description: string;
  quantity: number;
  unit_price: number;
  total_price: number;
  created_at: string;
}

export interface QuoteCostBreakdown {
  id: string;
  quote_id: string;
  material_id?: string | null;
  material_name: string;
  material_grams: number;
  wastage_percent: number;
  material_cost_per_gram: number;
  total_material_cost: number;
  print_time_hours: number;
  electricity_cost: number;
  machine_cost: number;
  labour_cost: number;
  finishing_cost: number;
  packaging_cost: number;
  other_expenses: number;
  total_production_cost: number;
  profit_markup_percent: number;
  profit_amount: number;
  delivery_fee: number;
  quoted_total: number;
  price_source_type?: "market_reference" | "actual_inventory";
  price_source_label?: string;
  price_source_date?: string;
  is_stale_warning?: boolean;
  created_at: string;
}

export type OrderStatus =
  | "awaiting_advance"
  | "payment_pending"
  | "confirmed"
  | "queued_for_production"
  | "printing"
  | "post_processing"
  | "quality_check"
  | "ready_for_dispatch"
  | "shipped"
  | "delivered"
  | "ready_for_pickup"
  | "picked_up"
  | "cancelled"
  | "refunded";

export type OrderPaymentStatus =
  | "unpaid"
  | "partially_paid"
  | "fully_paid"
  | "refunded";

export interface OrderStatusHistoryEntry {
  id?: string;
  order_id?: string;
  old_status?: string | null;
  new_status: OrderStatus | string;
  notes?: string | null;
  changed_by?: string | null;
  created_at: string;
}

export interface Order {
  id: string;
  order_number: string;
  user_id?: string | null;
  customer_token?: string | null;
  quote_id?: string | null;
  request_id?: string | null;
  order_type: "custom" | "catalog";
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  status: OrderStatus;
  payment_status: OrderPaymentStatus;
  delivery_type: "courier" | "pickup";
  subtotal: number;
  tax_amount: number;
  delivery_fee: number;
  total_amount: number;
  advance_amount_required: number;
  amount_paid: number;
  balance_due: number;
  coupon_code?: string | null;
  discount_amount?: number;
  invoice_number?: string | null;
  internal_notes?: string | null;
  cancellation_reason?: string | null;
  items?: OrderItem[];
  shipment?: Shipment | null;
  status_history?: OrderStatusHistoryEntry[];
  created_at: string;
  updated_at: string;
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id?: string | null;
  product_name: string;
  material?: string | null;
  color?: string | null;
  quantity: number;
  unit_price: number;
  total_price: number;
  created_at: string;
}

export interface Payment {
  id: string;
  payment_number: string;
  order_id: string;
  payment_type: "advance" | "balance" | "full";
  amount: number;
  currency: string;
  payment_method?: string | null;
  status: "pending" | "captured" | "failed" | "refunded" | "refund_pending";
  razorpay_order_id?: string | null;
  razorpay_payment_id?: string | null;
  razorpay_signature?: string | null;
  refund_id?: string | null;
  refund_amount?: number | null;
  refund_reason?: string | null;
  refunded_at?: string | null;
  error_code?: string | null;
  error_description?: string | null;
  created_at: string;
  updated_at: string;
}

export type ShipmentDeliveryStatus =
  | "manifested"
  | "in_transit"
  | "out_for_delivery"
  | "delivered"
  | "ready_for_pickup"
  | "picked_up"
  | "failed_attempt"
  | "returned";

export interface Shipment {
  id: string;
  order_id: string;
  delivery_type: "courier" | "pickup";
  recipient_name?: string | null;
  recipient_phone?: string | null;
  address_line1?: string | null;
  address_line2?: string | null;
  city?: string | null;
  state?: string | null;
  postal_code?: string | null;
  courier_name?: string | null;
  tracking_number?: string | null;
  pickup_location?: string | null;
  pickup_instructions?: string | null;
  ready_for_pickup_at?: string | null;
  shipped_at?: string | null;
  delivered_at?: string | null;
  shipping_provider?: string | null;
  dispatch_date?: string | null;
  expected_delivery_date?: string | null;
  delivery_status?: ShipmentDeliveryStatus;
  pickup_confirmation_code?: string | null;
  delivery_notes?: string | null;
  tracking_url?: string | null;
  created_at: string;
  updated_at: string;
}

export interface OrderStatusHistory {
  id: string;
  order_id: string;
  old_status?: string | null;
  new_status: string;
  notes?: string | null;
  changed_by?: string | null;
  created_at: string;
}

export interface DashboardStats {
  totalProducts: number;
  newCustomRequests: number;
  pendingQuotations: number;
  activeOrders: number;
  pendingAdvancePayments: number;
  remainingBalances: number;
  totalRevenue: number;
}

export type MarketPriceStatus = "current" | "stale" | "unavailable" | "needs_review";

export type MarketPriceChangeType =
  | "scheduled_check"
  | "manual_refresh"
  | "admin_correction"
  | "approved"
  | "rejected"
  | "supplier_added";

export interface MarketMaterialPrice {
  id: string;
  material_type: string;
  material_name: string;
  material_brand: string;
  supplier_name: string;
  product_url: string;
  spool_weight_grams: number;
  listed_price_inr: number;
  delivery_charge_inr: number;
  cost_per_gram: number;
  previous_price_inr?: number | null;
  price_change_percent: number;
  is_approved: boolean;
  approved_cost_per_gram?: number | null;
  approved_at?: string | null;
  approved_by?: string | null;
  is_preferred: boolean;
  status: MarketPriceStatus;
  last_checked_at: string;
  last_error?: string | null;
  created_at: string;
  updated_at: string;
}

export interface MarketPriceHistoryEntry {
  id: string;
  market_price_id: string;
  supplier_name: string;
  material_type: string;
  material_brand: string;
  listed_price_inr: number;
  spool_weight_grams: number;
  cost_per_gram: number;
  previous_price_inr?: number | null;
  price_change_percent: number;
  status: MarketPriceStatus;
  change_type: MarketPriceChangeType;
  notes?: string | null;
  recorded_by?: string | null;
  created_at: string;
}

export interface TrackedSupplier {
  name: string;
  website: string;
  currency: string;
  is_indian: boolean;
  default_delivery_charge: number;
}

// -----------------------------------------------------------------------------
// PHASE 4: PRODUCTION MANAGEMENT, INVENTORY & DELIVERY TYPES
// -----------------------------------------------------------------------------
export type PrinterStatus = "available" | "printing" | "maintenance" | "offline";

export interface Printer {
  id: string;
  name: string;
  model: string;
  serial_number?: string | null;
  status: PrinterStatus;
  build_volume_x: number;
  build_volume_y: number;
  build_volume_z: number;
  nozzle_diameter_mm: number;
  nozzle_type: string;
  current_job_id?: string | null;
  total_print_hours: number;
  maintenance_notes?: string | null;
  created_at: string;
  updated_at: string;
}

export interface PrinterMaintenance {
  id: string;
  printer_id: string;
  maintenance_date: string;
  type: "routine" | "nozzle_replacement" | "bed_leveling" | "belt_tensioning" | "extruder_cleaning" | "firmware" | "repair";
  notes: string;
  technician_name: string;
  cost?: number;
  parts_cost?: number;
  created_at: string;
}

export type ProductionStage =
  | "payment_confirmed"
  | "production_queue"
  | "design_prep"
  | "slicing"
  | "printing"
  | "post_processing"
  | "quality_inspection"
  | "packaging"
  | "ready_for_dispatch"
  | "completed";

export interface JobCardStageHistoryEntry {
  id: string;
  job_card_id: string;
  stage: ProductionStage;
  staff_name: string;
  notes?: string | null;
  estimated_completion_at?: string | null;
  actual_completion_at?: string | null;
  created_at: string;
}

export interface JobCard {
  id: string;
  job_number: string;
  order_id: string;
  order_number: string;
  customer_name: string;
  customer_email: string;
  model_name: string;
  model_file_url?: string | null;
  material_type: string;
  color: string;
  quantity: number;
  printer_id?: string | null;
  printer_name?: string | null;
  nozzle_size_mm: number;
  layer_height_mm: number;
  infill_percentage: number;
  print_temp_c: number;
  bed_temp_c: number;
  slicer_software: string;
  estimated_material_grams: number;
  estimated_print_time_hours: number;
  confirmed_filament_grams?: number;
  confirmed_print_hours?: number;
  actual_material_grams?: number | null;
  actual_print_time_hours?: number | null;
  stage: ProductionStage;
  assigned_staff?: string | null;
  operator_name?: string | null;
  started_at?: string | null;
  estimated_completion_at?: string | null;
  completed_at?: string | null;
  production_notes?: string | null;
  stage_history?: JobCardStageHistoryEntry[];
  created_at: string;
  updated_at: string;
}

export interface QualityChecklist {
  dimensions_verified: boolean;
  surface_finish_checked: boolean;
  no_visible_cracks: boolean;
  no_layer_defects: boolean;
  correct_color: boolean;
  correct_quantity: boolean;
  functional_fit_checked: boolean;
  packaging_inspected: boolean;
}

export interface QualityInspection {
  id: string;
  job_card_id: string;
  order_number: string;
  checklist: QualityChecklist;
  status: "passed" | "failed" | "rework_required";
  inspector_name: string;
  inspection_notes?: string | null;
  rework_instructions?: string | null;
  inspected_at: string;
}

export interface FailedPrint {
  id: string;
  order_number: string;
  job_card_id?: string | null;
  printer_id?: string | null;
  printer_name?: string | null;
  material_type: string;
  material_id?: string | null;
  wasted_grams: number;
  failure_reason:
    | "layer_shift"
    | "bed_adhesion"
    | "nozzle_clog"
    | "power_outage"
    | "dimension_error"
    | "material_defect"
    | "user_cancellation"
    | "other";
  staff_notes?: string | null;
  reprint_required: boolean;
  date: string;
  created_by: string;
}

export interface ProductionAnalytics {
  average_print_time_hours: number;
  average_completion_time_hours: number;
  printer_utilization_percent: number;
  total_material_consumption_grams: number;
  failed_print_rate_percent: number;
  total_wasted_grams: number;
  wastage_by_material: Record<string, number>;
  orders_completed: number;
  delayed_orders_count: number;
}

// =============================================================================
// PHASE 5: BUSINESS INTELLIGENCE, SALES & CUSTOMER EXPERIENCE TYPES
// =============================================================================

export type CouponDiscountType = "percentage" | "fixed";

export interface Coupon {
  id: string;
  code: string;
  discount_type: CouponDiscountType;
  discount_value: number;
  min_order_amount: number;
  max_discount_amount?: number | null;
  start_date: string;
  expiry_date: string;
  total_usage_limit?: number | null;
  per_customer_limit?: number | null;
  allowed_product_ids?: string[] | null;
  allowed_category_ids?: string[] | null;
  applies_to_custom_quotes: boolean;
  is_active: boolean;
  used_count: number;
  created_at: string;
}

export interface CouponRedemption {
  id: string;
  coupon_id: string;
  coupon_code: string;
  order_id: string;
  customer_id?: string | null;
  customer_email: string;
  discount_applied: number;
  redeemed_at: string;
}

export type ReviewStatus = "pending" | "approved" | "rejected" | "hidden";

export interface ProductReview {
  id: string;
  product_id: string;
  order_id: string;
  customer_id?: string | null;
  customer_name: string;
  rating: number;
  title: string;
  comment: string;
  images: string[];
  status: ReviewStatus;
  is_verified_purchase: boolean;
  admin_response?: string | null;
  admin_response_at?: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProductReviewSummary {
  average_rating: number;
  total_reviews: number;
  rating_breakdown: Record<number, number>;
}

export interface CustomerWishlist {
  id: string;
  customer_id: string;
  product_id: string;
  created_at: string;
}

export type TicketCategory =
  | "order_issue"
  | "print_quality"
  | "quotation_inquiry"
  | "shipping_delivery"
  | "refund_return"
  | "technical"
  | "other";

export type TicketPriority = "low" | "medium" | "high" | "urgent";

export type TicketStatus = "open" | "in_progress" | "waiting_for_customer" | "resolved" | "closed";

export interface TicketMessage {
  id: string;
  ticket_id: string;
  sender: "customer" | "admin" | "system";
  sender_name: string;
  message: string;
  attachments: string[];
  is_internal_note: boolean;
  created_at: string;
}

export interface SupportTicket {
  id: string;
  customer_id?: string | null;
  customer_name: string;
  customer_email: string;
  customer_phone?: string | null;
  order_number?: string | null;
  category: TicketCategory;
  priority: TicketPriority;
  subject: string;
  description: string;
  status: TicketStatus;
  messages?: TicketMessage[];
  internal_notes?: string[] | null;
  created_at: string;
  updated_at: string;
}

export interface BusinessSettings {
  id: string;
  business_name: string;
  support_email: string;
  support_phone: string;
  whatsapp_number: string;
  studio_address: string;
  currency: string;
  free_shipping_threshold: number;
  flat_shipping_fee: number;
  default_advance_percent: number;
  default_quote_validity_days: number;
  low_filament_threshold_grams: number;
  low_product_stock_threshold: number;
  email_notifications_enabled: boolean;
  legal_business_name?: string | null;
  gstin?: string | null;
  business_hours?: string | null;
  shipping_policy?: string | null;
  refund_policy?: string | null;
  cancellation_policy?: string | null;
  privacy_policy?: string | null;
  terms_conditions?: string | null;
  custom_printing_agreement?: string | null;
  policies_status?: "draft" | "approved";
  legal_disclaimer?: string | null;
  updated_at: string;
}

export interface ProductSalesMetric {
  product_id: string;
  product_name: string;
  slug: string;
  category: string;
  units_sold: number;
  revenue: number;
  estimated_production_cost: number;
  estimated_profit: number;
  current_stock: number;
  needs_restocking: boolean;
  return_or_cancellation_count: number;
}

export interface LowStockAlert {
  id: string;
  type: "low_filament" | "empty_spool" | "low_product_stock" | "reorder_threshold";
  target_id: string;
  target_name: string;
  current_level: number;
  threshold: number;
  unit: "grams" | "units";
  severity: "warning" | "critical";
  status: "active" | "resolved";
  created_at: string;
}

export interface BusinessAnalytics {
  revenue: {
    total_revenue: number;
    daily_revenue: number;
    weekly_revenue: number;
    monthly_revenue: number;
    yearly_revenue: number;
    ready_made_revenue: number;
    custom_printing_revenue: number;
    advance_payments_received: number;
    outstanding_customer_balances: number;
    refund_totals: number;
    average_order_value: number;
  };
  expenses: {
    material_purchases: number;
    actual_material_consumption_cost: number;
    electricity_expenses: number;
    printer_maintenance: number;
    labour_expenses: number;
    packaging_expenses: number;
    delivery_expenses: number;
    other_business_expenses: number;
    total_expenses: number;
  };
  profit: {
    gross_profit: number;
    net_operating_profit: number;
    realized_profit: number;
    estimated_profit: number;
    profit_margin_percent: number;
  };
  charts: {
    revenue_over_time: { date: string; amount: number }[];
    expenses_over_time: { date: string; amount: number }[];
    profit_over_time: { date: string; amount: number }[];
    category_performance: { category: string; revenue: number; units: number }[];
    order_type_split: { catalog: number; custom: number };
    payment_method_distribution: Record<string, number>;
    monthly_order_count: { month: string; orders: number }[];
  };
  alerts: LowStockAlert[];
}



