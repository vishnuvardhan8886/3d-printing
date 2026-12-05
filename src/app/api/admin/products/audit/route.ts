import { NextRequest, NextResponse } from "next/server";
import { apiError } from "@/lib/apiError";
import { getProducts } from "@/lib/productsStore";
import { checkIsAdmin } from "@/lib/auth";

export async function GET(req: NextRequest) {
  try {
    if (!(await checkIsAdmin(req))) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const allProducts = await getProducts({ admin: true });

    const total = allProducts.length;
    const published = allProducts.filter((p) => p.is_published);
    const drafts = allProducts.filter((p) => !p.is_published);

    const categoriesCount: Record<string, number> = {};
    const approvalStatusCount: Record<string, number> = {
      approved: 0,
      ready_for_approval: 0,
      draft_pending_review: 0,
      rejected: 0,
    };

    const checklistTotals = {
      details_confirmed: 0,
      real_photos_uploaded: 0,
      material_available: 0,
      cost_calculation_valid: 0,
      selling_price_approved: 0,
      delivery_production_correct: 0,
      all_six_confirmed: 0,
    };

    let totalImages = 0;
    let studioPhotos = 0;
    let conceptIllustrations = 0;
    let imagesWithAlt = 0;
    let productsWithCostProfile = 0;
    let verified13Components = 0;

    let totalSuggestedPrice = 0;
    let totalSellingPrice = 0;

    let inventedStockViolations = 0;
    let lowStockCount = 0;
    let madeToOrderCount = 0;

    for (const p of allProducts) {
      // Category count
      const cat = p.category_id || p.category?.slug || "unknown";
      categoriesCount[cat] = (categoriesCount[cat] || 0) + 1;

      // Approval status
      const status = p.approval_status || (p.is_published ? "approved" : "draft_pending_review");
      if (approvalStatusCount[status] !== undefined) {
        approvalStatusCount[status]++;
      }

      // Checklist counts
      const chk = p.approval_checklist;
      if (chk) {
        if (chk.details_confirmed) checklistTotals.details_confirmed++;
        if (chk.real_photos_uploaded) checklistTotals.real_photos_uploaded++;
        if (chk.material_available) checklistTotals.material_available++;
        if (chk.cost_calculation_valid) checklistTotals.cost_calculation_valid++;
        if (chk.selling_price_approved) checklistTotals.selling_price_approved++;
        if (chk.delivery_production_correct) checklistTotals.delivery_production_correct++;

        if (
          chk.details_confirmed &&
          chk.real_photos_uploaded &&
          chk.material_available &&
          chk.cost_calculation_valid &&
          chk.selling_price_approved &&
          chk.delivery_production_correct
        ) {
          checklistTotals.all_six_confirmed++;
        }
      }

      // Cost profile check
      if (p.cost_profile) {
        productsWithCostProfile++;
        const cp = p.cost_profile;
        if (
          cp.material_type &&
          cp.material_grams !== undefined &&
          cp.wastage_percent !== undefined &&
          cp.effective_material_grams !== undefined &&
          cp.material_cost_snapshot !== undefined &&
          cp.print_time_hours !== undefined &&
          cp.electricity_cost !== undefined &&
          cp.machine_depreciation_cost !== undefined &&
          cp.maintenance_cost !== undefined &&
          cp.labour_cost !== undefined &&
          cp.finishing_cost !== undefined &&
          cp.packaging_cost !== undefined &&
          cp.failed_print_allowance !== undefined &&
          cp.design_setup_cost !== undefined &&
          cp.delivery_handling_cost !== undefined
        ) {
          verified13Components++;
        }
      }

      // Price tracking
      if (p.suggested_price) totalSuggestedPrice += Number(p.suggested_price);
      if (p.price) totalSellingPrice += Number(p.price);

      // Inventory check: Draft products MUST have stock = 0 and is_made_to_order = true
      if (!p.is_published && p.stock_quantity > 0) {
        inventedStockViolations++;
      }
      if (p.is_made_to_order) {
        madeToOrderCount++;
      } else if (p.stock_quantity < 5) {
        lowStockCount++;
      }

      // Image audit
      if (p.images && Array.isArray(p.images)) {
        for (const img of p.images) {
          totalImages++;
          if (img.image_type === "studio_photo" || !img.is_illustration) {
            studioPhotos++;
          } else {
            conceptIllustrations++;
          }
          if (img.alt_text && img.alt_text.trim().length > 0) {
            imagesWithAlt++;
          }
        }
      }
    }

    return NextResponse.json({
      success: true,
      timestamp: new Date().toISOString(),
      summary: {
        total_products: total,
        published_count: published.length,
        draft_count: drafts.length,
        category_distribution: categoriesCount,
      },
      approval_workflow: {
        status_breakdown: approvalStatusCount,
        checklist_progress: checklistTotals,
        ready_to_publish_count: checklistTotals.all_six_confirmed,
      },
      cost_and_pricing: {
        products_with_cost_profiles: productsWithCostProfile,
        profiles_with_all_13_components: verified13Components,
        average_suggested_price: total > 0 ? Math.round(totalSuggestedPrice / total) : 0,
        average_listed_price: total > 0 ? Math.round(totalSellingPrice / total) : 0,
      },
      inventory_validation: {
        invented_stock_violations: inventedStockViolations,
        ready_stock_products: published.filter((p) => !p.is_made_to_order).length,
        made_to_order_products: madeToOrderCount,
        low_stock_alerts: lowStockCount,
      },
      photography_workflow: {
        total_images: totalImages,
        studio_photos: studioPhotos,
        concept_illustrations: conceptIllustrations,
        images_with_alt_text: imagesWithAlt,
        consistent_aspect_ratio: "1:1 square standard",
      },
    });
  } catch (err: any) {
    return apiError(err);
  }
}

