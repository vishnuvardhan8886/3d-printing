import fs from "fs";
import path from "path";
import { BusinessSettings } from "@/types/database";
import { createAdminClient } from "@/lib/supabase/admin";
import { BRAND_CONFIG } from "@/config/brand";

const DATA_DIR = path.join(process.cwd(), "src", "data");
const SETTINGS_FILE = path.join(DATA_DIR, "business_settings.json");

export const DEFAULT_BUSINESS_SETTINGS: BusinessSettings = {
  id: "default",
  business_name: BRAND_CONFIG.name,
  support_email: BRAND_CONFIG.supportEmail,
  support_phone: BRAND_CONFIG.phone,
  whatsapp_number: "+918041234567",
  studio_address: `${BRAND_CONFIG.studio.name}, ${BRAND_CONFIG.studio.line1}, ${BRAND_CONFIG.studio.city}, ${BRAND_CONFIG.studio.state} ${BRAND_CONFIG.studio.postalCode}`,
  currency: "INR",
  free_shipping_threshold: 1500,
  flat_shipping_fee: 99,
  default_advance_percent: 50,
  default_quote_validity_days: 14,
  low_filament_threshold_grams: 500,
  low_product_stock_threshold: 5,
  email_notifications_enabled: true,
  legal_business_name: BRAND_CONFIG.legalNameDraft,
  gstin: null,
  business_hours: "Monday – Saturday: 10:00 AM – 07:00 PM IST (Closed Sundays)",
  shipping_policy: `### Shipping & Delivery Policy (Draft)
- **Standard Processing**: Ready-made products dispatch within 24–48 business hours. Custom 3D prints dispatch upon completion and successful quality inspection.
- **Courier Partners**: All parcels are routed via tier-1 insured carriers (BlueDart, Delhivery, DTDC, India Post Speed Post).
- **Transit Times**: Metro cities: 2–3 business days. Rest of India: 4–6 business days.
- **Local Studio Pickup**: Complimentary collection is available at our Indiranagar studio in Bengaluru once the order status shows Ready for Pickup. A 6-digit verification PIN is sent upon packing.
- **Packaging Standard**: High-density anti-static bubble wrap, moisture-absorbing silica desiccant, and reinforced cardboard boxes with bold Fragile markings.`,
  refund_policy: `### Return & Refund Policy (Draft)
- **Ready-Made Products**: Returns accepted within 7 days of delivery for defective or damaged items. Return requests must include unboxing photos or video evidence.
- **Custom 3D Prints**: Custom print orders are custom-manufactured to customer-specified CAD geometry. Because raw material and machine time are uniquely committed, custom prints cannot be returned for buyer remorse or design errors in the provided CAD file.
- **Manufacturing Defects**: If a custom print fails dimensional tolerance specifications (exceeding ±0.2mm standard FDM variance) or arrives broken in transit, ${BRAND_CONFIG.name} will reprint the part at no additional charge or issue a full refund upon verification.
- **Refund Settlement**: Approved refunds are credited back to the original payment source (UPI/Card/Netbanking) within 5–7 business days via Razorpay.`,
  cancellation_policy: `### Cancellation Policy (Draft)
- **Ready-Made Products**: Orders may be cancelled anytime prior to courier dispatch for a 100% full refund.
- **Custom 3D Printing Requests**: Custom print orders may be cancelled before the 50% advance payment is captured. Once the advance payment is captured and the G-code job card is queued or active on a printer, material allocation has commenced and the advance deposit is non-refundable.`,
  privacy_policy: `### Privacy & Data Protection Policy (Draft)
- **CAD Confidentiality**: We treat all customer 3D models (.STL, .OBJ, .3MF, .STEP) as strictly proprietary intellectual property. Files are never shared, published, open-sourced, or commercialized without explicit written permission.
- **Customer Information**: Contact details, delivery addresses, and billing records are stored securely with encrypted access solely for order fulfillment, shipping notifications, and tax invoices.
- **Payment Security**: Payment transactions are processed directly through Razorpay's PCI-DSS Level 1 compliant gateway. ${BRAND_CONFIG.name} never stores or logs credit card numbers or banking passwords.`,
  terms_conditions: `### Terms of Service (Draft)
- **Website Use**: By accessing ${BRAND_CONFIG.domain} or placing orders, users agree to standard commercial terms, accurate representation of shipping addresses, and fair use.
- **Customer Warranties**: Customers submitting CAD files warrant that they hold the necessary design rights, patents, or licenses, and that models do not constitute prohibited or hazardous items.
- **Limitation of Liability**: ${BRAND_CONFIG.name} manufactures parts according to provided digital CAD files. Fitness for a particular functional application remains the responsibility of the customer.`,
  custom_printing_agreement: `### Custom 3D Printing Agreement & Standards (Draft)
- **Tolerances**: Standard FDM printing maintains an engineering tolerance of ±0.2mm or 0.3%, whichever is greater. High-precision resin SLA maintains ±0.05mm.
- **Surface Texture**: Layer lines and micro-seams are inherent natural characteristics of FDM additive manufacturing and do not constitute manufacturing defects.
- **Two-Stage Payments**: Production requires a 50% non-refundable advance upon quotation approval. The final 50% balance must be settled following quality inspection clearance before dispatch or studio release.`,
  policies_status: "draft",
  legal_disclaimer: "These policies and business disclosures are draft operational templates prepared for the business owner's review and legal counsel approval. They do not claim finalized legal compliance.",
  updated_at: new Date().toISOString(),
};

/**
 * Reads settings from local JSON file fallback.
 */
function readLocalSettings(): BusinessSettings {
  try {
    if (fs.existsSync(SETTINGS_FILE)) {
      const data = fs.readFileSync(SETTINGS_FILE, "utf-8");
      return { ...DEFAULT_BUSINESS_SETTINGS, ...JSON.parse(data) };
    }
  } catch (err) {
    console.error("Failed to read local business settings:", err);
  }
  return DEFAULT_BUSINESS_SETTINGS;
}

/**
 * Writes settings to local JSON file.
 */
function writeLocalSettings(settings: BusinessSettings): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(SETTINGS_FILE, JSON.stringify(settings, null, 2), "utf-8");
  } catch (err) {
    console.error("Failed to write local business settings:", err);
  }
}

/**
 * Retrieves the business settings.
 * Checks Supabase first; if table doesn't exist or DB unreachable, falls back to local JSON.
 */
export async function getBusinessSettings(): Promise<BusinessSettings> {
  const supabase = createAdminClient();

  if (supabase) {
    try {
      const { data, error } = await supabase
        .from("business_settings")
        .select("*")
        .eq("id", "default")
        .maybeSingle();

      if (!error && data) {
        return {
          ...DEFAULT_BUSINESS_SETTINGS,
          ...data,
          // Guarantee non-empty string fallback for critical legal sections
          legal_business_name: data.legal_business_name || DEFAULT_BUSINESS_SETTINGS.legal_business_name,
          shipping_policy: data.shipping_policy || DEFAULT_BUSINESS_SETTINGS.shipping_policy,
          refund_policy: data.refund_policy || DEFAULT_BUSINESS_SETTINGS.refund_policy,
          cancellation_policy: data.cancellation_policy || DEFAULT_BUSINESS_SETTINGS.cancellation_policy,
          privacy_policy: data.privacy_policy || DEFAULT_BUSINESS_SETTINGS.privacy_policy,
          terms_conditions: data.terms_conditions || DEFAULT_BUSINESS_SETTINGS.terms_conditions,
          custom_printing_agreement: data.custom_printing_agreement || DEFAULT_BUSINESS_SETTINGS.custom_printing_agreement,
          policies_status: data.policies_status || DEFAULT_BUSINESS_SETTINGS.policies_status,
          legal_disclaimer: data.legal_disclaimer || DEFAULT_BUSINESS_SETTINGS.legal_disclaimer,
        };
      }
    } catch {
      // Fallback silently to local JSON
    }
  }

  return readLocalSettings();
}

/**
 * Updates business settings.
 * Persists to Supabase if available, and always mirrors to local JSON file.
 */
export async function updateBusinessSettings(
  partial: Partial<BusinessSettings>
): Promise<BusinessSettings> {
  const current = await getBusinessSettings();
  const updated: BusinessSettings = {
    ...current,
    ...partial,
    updated_at: new Date().toISOString(),
  };

  // 1. Mirror to local JSON immediately
  writeLocalSettings(updated);

  // 2. Persist to Supabase if configured
  const supabase = createAdminClient();
  if (supabase) {
    try {
      await supabase
        .from("business_settings")
        .upsert(updated, { onConflict: "id" });
    } catch (err) {
      console.warn("Failed to update business_settings in Supabase (persisted locally):", err);
    }
  }

  return updated;
}
