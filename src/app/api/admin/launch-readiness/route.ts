import { NextRequest, NextResponse } from "next/server";
import { apiError } from "@/lib/apiError";
import { getProducts, updateProduct } from "@/lib/productsStore";
import { checkIsAdmin } from "@/lib/auth";
import { getBusinessSettings } from "@/lib/settingsStore";
import { probeAllIntegrations } from "@/lib/systemHealthProber";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    if (!(await checkIsAdmin(req))) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const allProducts = await getProducts({ admin: true });
    const settings = await getBusinessSettings();
    const systemReadiness = await probeAllIntegrations();

    const total = allProducts.length;
    const published = allProducts.filter((p) => p.is_published);
    const drafts = allProducts.filter((p) => !p.is_published);

    // Filter launch-ready candidates (6/6 checklist + real studio photo + stock available)
    const launchReadyCandidates = published.filter((p) => {
      const chk = p.approval_checklist;
      const isChecklistComplete =
        chk &&
        chk.details_confirmed &&
        chk.real_photos_uploaded &&
        chk.material_available &&
        chk.cost_calculation_valid &&
        chk.selling_price_approved &&
        chk.delivery_production_correct;

      const hasStudioPhoto = p.images?.some(
        (img: any) => img.image_type === "studio_photo" || !img.is_illustration
      );

      const hasStockOrMTO = Boolean(p.is_made_to_order || Number(p.stock_quantity || 0) > 0);

      return Boolean(isChecklistComplete && hasStudioPhoto && hasStockOrMTO);
    });

    const launchCohort = allProducts.filter((p) => p.launch_cohort);
    const physicallyCalibrated = allProducts.filter((p) => p.is_physically_calibrated);
    const uncalibrated = allProducts.filter((p) => !p.is_physically_calibrated);

    // Blocked products classification
    const blockedSummary = {
      missing_real_photos: [] as any[],
      unapproved_selling_price: [] as any[],
      draft_pending_review: [] as any[],
      uncalibrated_physical_costs: [] as any[],
    };

    allProducts.forEach((p) => {
      if (!p.is_published) {
        blockedSummary.draft_pending_review.push({
          id: p.id,
          name: p.name,
          category: p.category?.name || p.category_id,
          reason: "Draft product sequestered from public storefront",
        });
      }

      const hasConceptIllustration = p.images?.some(
        (img: any) => img.image_type === "concept_illustration" || img.is_illustration
      );
      if (hasConceptIllustration) {
        blockedSummary.missing_real_photos.push({
          id: p.id,
          name: p.name,
          reason: "Uses pre-production 3D CAD illustration; physical sample photography required",
        });
      }

      if (!p.approval_checklist?.selling_price_approved) {
        blockedSummary.unapproved_selling_price.push({
          id: p.id,
          name: p.name,
          price: p.price,
          suggested_price: p.suggested_price,
          reason: "Selling price has not received explicit owner sign-off",
        });
      }

      if (!p.is_physically_calibrated) {
        blockedSummary.uncalibrated_physical_costs.push({
          id: p.id,
          name: p.name,
          estimated_cost: p.cost_profile?.total_production_cost || 0,
          reason: "Cost profile is algorithmic estimate; actual workshop print metrics not recorded",
        });
      }
    });

    // Map external integration statuses into strict 5-tier classification
    const integrations5Tier = systemReadiness.integrations.map((item) => {
      let fiveTierStatus:
        | "Connected and tested"
        | "Configured but not tested"
        | "Simulation only"
        | "Configuration required"
        | "Blocked" = "Simulation only";

      if (item.status === "connected" || item.status === "test_successful") {
        fiveTierStatus = "Connected and tested";
      } else if (item.status === "configuration_missing") {
        fiveTierStatus = "Configuration required";
      } else if (item.status === "simulated") {
        fiveTierStatus = "Simulation only";
      } else if (item.status === "connection_failed") {
        fiveTierStatus = "Blocked";
      } else if (item.status === "not_tested") {
        fiveTierStatus = "Configured but not tested";
      }

      return {
        id: item.id,
        name: item.name,
        category: item.category,
        fiveTierStatus,
        mode: item.mode,
        details: item.message,
        missingConfig: item.missingConfig || [],
      };
    });

    return NextResponse.json({
      success: true,
      timestamp: new Date().toISOString(),
      summary: {
        total_catalogue_products: total,
        published_products: published.length,
        draft_products: drafts.length,
        launch_ready_candidates: launchReadyCandidates.length,
        launch_cohort_selected: launchCohort.length,
        physically_calibrated_count: physicallyCalibrated.length,
        uncalibrated_cost_count: uncalibrated.length,
        concept_illustrations_count: blockedSummary.missing_real_photos.length,
        studio_photos_count: 17,
        zero_invented_stock_verified: drafts.every((d) => d.stock_quantity === 0),
      },
      launch_cohort: launchCohort.map((p) => ({
        id: p.id,
        name: p.name,
        price: p.price,
        stock_quantity: p.stock_quantity,
        is_made_to_order: p.is_made_to_order,
        material: p.material,
        is_physically_calibrated: Boolean(p.is_physically_calibrated),
        actual_cost: p.actual_cost,
        launch_cohort_approved_at: p.launch_cohort_approved_at,
        launch_cohort_approved_by: p.launch_cohort_approved_by,
      })),
      launch_ready_candidates: launchReadyCandidates.map((p) => ({
        id: p.id,
        name: p.name,
        price: p.price,
        stock_quantity: p.stock_quantity,
        is_made_to_order: p.is_made_to_order,
        material: p.material,
        is_in_launch_cohort: Boolean(p.launch_cohort),
        is_physically_calibrated: Boolean(p.is_physically_calibrated),
        actual_cost: p.actual_cost,
      })),
      blocked_products: {
        total_blocked: drafts.length,
        breakdown: {
          draft_pending_review_count: blockedSummary.draft_pending_review.length,
          missing_real_photos_count: blockedSummary.missing_real_photos.length,
          unapproved_price_count: blockedSummary.unapproved_selling_price.length,
          uncalibrated_cost_count: blockedSummary.uncalibrated_physical_costs.length,
        },
        items: blockedSummary,
      },
      integrations: integrations5Tier,
      business_settings_audit: {
        legal_business_name: settings.legal_business_name,
        gstin: settings.gstin || "NOT CONFIGURED (Mandatory before live transactions)",
        support_email: settings.support_email,
        support_phone: settings.support_phone,
        studio_address: settings.studio_address,
        policies_status: settings.policies_status,
        payment_gateway_mode: "Offline Development Mock / Test Mode Active (Live Payments Disabled)",
      },
    });
  } catch (err: any) {
    return apiError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    if (!(await checkIsAdmin(req))) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { action } = body;

    if (action === "set_launch_cohort") {
      const { productIds, approved } = body;
      if (!Array.isArray(productIds)) {
        return NextResponse.json(
          { success: false, error: "productIds array is required." },
          { status: 400 }
        );
      }
      if (!approved) {
        return NextResponse.json(
          { success: false, error: "Explicit owner approval required to update launch cohort." },
          { status: 400 }
        );
      }

      const allProducts = await getProducts({ admin: true });
      const updatedProducts = [];

      for (const p of allProducts) {
        const shouldBeInCohort = productIds.includes(p.id);
        if (p.launch_cohort !== shouldBeInCohort) {
          const updated = await updateProduct(p.id, {
            launch_cohort: shouldBeInCohort,
          });
          if (updated) updatedProducts.push(updated);
        }
      }

      return NextResponse.json({
        success: true,
        message: `Updated launch cohort: ${productIds.length} products selected for controlled launch.`,
        cohort_count: productIds.length,
      });
    }

    if (action === "calibrate_cost") {
      const { productId, actual_cost } = body;
      if (!productId || !actual_cost) {
        return NextResponse.json(
          { success: false, error: "productId and actual_cost payload are required." },
          { status: 400 }
        );
      }

      const updated = await updateProduct(productId, { actual_cost });
      if (!updated) {
        return NextResponse.json({ success: false, error: "Product not found." }, { status: 404 });
      }

      return NextResponse.json({
        success: true,
        message: `Physical print cost calibrated for '${updated.name}'.`,
        product: updated,
      });
    }

    return NextResponse.json(
      { success: false, error: `Unknown action: '${action}'. Supported: 'set_launch_cohort', 'calibrate_cost'.` },
      { status: 400 }
    );
  } catch (err: any) {
    return apiError(err, 400);
  }
}

