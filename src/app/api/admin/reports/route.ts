import { NextRequest, NextResponse } from "next/server";
import { apiError } from "@/lib/apiError";
import { checkIsAdmin } from "@/lib/auth";
// TODO: migrate xlsx → exceljs (GHSA-4r6h-8v6p-xvw6) - exported natively as CSV for security
import { readOrdersSnapshot } from "@/lib/ordersStore";
import { getMaterials, getMaterialPurchases } from "@/lib/materialsStore";
import { getProducts } from "@/lib/productsStore";
import { getJobCards, getPrinterMaintenanceHistory, getFailedPrints } from "@/lib/productionStore";
import { getReviews } from "@/lib/reviewsStore";
import { getBusinessAnalytics } from "@/lib/analyticsStore";

export async function GET(request: NextRequest) {
  try {
    if (!(await checkIsAdmin(request))) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const type = searchParams.get("type") || "sales";
    const format = (searchParams.get("format") || "xlsx").toLowerCase();
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");

    let dataToExport: any[] = [];
    const dateStr = new Date().toISOString().slice(0, 10);
    let filename = `viforge-${type}-${dateStr}.${format === "csv" ? "csv" : "xlsx"}`;

    const filterByDate = (dateVal?: string | null) => {
      if (!dateVal) return true;
      const t = new Date(dateVal).getTime();
      if (startDate && t < new Date(startDate).getTime()) return false;
      if (endDate && t > new Date(endDate).getTime()) return false;
      return true;
    };

    switch (type) {
      case "sales":
      case "orders": {
        const orders = readOrdersSnapshot().filter((o: any) => filterByDate(o.created_at));
        dataToExport = orders.map((o: any) => ({
          "Order Number": o.order_number,
          "Order Type": o.order_type.toUpperCase(),
          "Customer Name": o.customer_name,
          "Customer Email": o.customer_email.replace(/(.{2})(.*)(@.*)/, "$1***$3"), // Mask PII
          Status: o.status,
          "Payment Status": o.payment_status,
          "Delivery Type": o.delivery_type,
          "Subtotal (INR)": o.subtotal,
          "Discount (INR)": o.discount_amount || 0,
          "Delivery Fee (INR)": o.delivery_fee,
          "Total Amount (INR)": o.total_amount,
          "Amount Paid (INR)": o.amount_paid,
          "Balance Due (INR)": o.balance_due,
          "Invoice Number": o.invoice_number || "N/A",
          "Created Date": o.created_at.slice(0, 10),
        }));
        break;
      }

      case "payments": {
        const analytics = await getBusinessAnalytics({ startDate: startDate || undefined, endDate: endDate || undefined });
        const orders = readOrdersSnapshot();
        const paymentsList: any[] = [];

        for (const o of orders) {
          if (o.amount_paid > 0 && filterByDate(o.created_at)) {
            paymentsList.push({
              "Order Number": o.order_number,
              "Payment Status": o.payment_status,
              "Amount Captured (INR)": o.amount_paid,
              "Currency": "INR",
              "Payment Method": "Razorpay_Standard",
              "Customer": o.customer_name,
              "Date": o.created_at.slice(0, 10),
            });
          }
        }
        dataToExport = paymentsList;
        break;
      }

      case "refunds": {
        const orders = readOrdersSnapshot().filter((o: any) => o.status === "refunded" && filterByDate(o.created_at));
        dataToExport = orders.map((o: any) => ({
          "Order Number": o.order_number,
          "Customer Name": o.customer_name,
          "Refund Amount (INR)": o.amount_paid,
          "Currency": "INR",
          "Status": "Refunded",
          "Reason": o.cancellation_reason || "Customer request",
          "Date": o.updated_at.slice(0, 10),
        }));
        break;
      }

      case "expenses": {
        const analytics = await getBusinessAnalytics({ startDate: startDate || undefined, endDate: endDate || undefined });
        dataToExport = [
          { "Expense Category": "Material Purchases", "Amount (INR)": analytics.expenses.material_purchases, "Basis": "Recorded supplier purchases" },
          { "Expense Category": "Actual Material Consumption", "Amount (INR)": analytics.expenses.actual_material_consumption_cost, "Basis": "Grams consumed on bed" },
          { "Expense Category": "Electricity", "Amount (INR)": analytics.expenses.electricity_expenses, "Basis": "Kilowatt-hours on printer fleet" },
          { "Expense Category": "Printer Maintenance & Parts", "Amount (INR)": analytics.expenses.printer_maintenance, "Basis": "Logged maintenance events" },
          { "Expense Category": "Technical Labour", "Amount (INR)": analytics.expenses.labour_expenses, "Basis": "Print supervision & post-processing" },
          { "Expense Category": "Protective Packaging", "Amount (INR)": analytics.expenses.packaging_expenses, "Basis": "Eco-friendly box & custom foam inserts" },
          { "Expense Category": "Delivery & Logistics", "Amount (INR)": analytics.expenses.delivery_expenses, "Basis": "Courier partners" },
          { "Expense Category": "TOTAL EXPENSES", "Amount (INR)": analytics.expenses.total_expenses, "Basis": "Consolidated" },
        ];
        break;
      }

      case "profit_loss": {
        const analytics = await getBusinessAnalytics({ startDate: startDate || undefined, endDate: endDate || undefined });
        dataToExport = [
          { Metric: "Total Realized Revenue", "Value (INR)": analytics.revenue.total_revenue },
          { Metric: "Total Operating Expenses", "Value (INR)": analytics.expenses.total_expenses },
          { Metric: "Gross Profit", "Value (INR)": analytics.profit.gross_profit },
          { Metric: "Net Operating Profit", "Value (INR)": analytics.profit.net_operating_profit },
          { Metric: "Profit Margin %", "Value (INR)": `${analytics.profit.profit_margin_percent}%` },
          { Metric: "Estimated Profit (Projected)", "Value (INR)": analytics.profit.estimated_profit },
          { Metric: "Outstanding Receivables", "Value (INR)": analytics.revenue.outstanding_customer_balances },
          { Metric: "Processed Refunds", "Value (INR)": analytics.revenue.refund_totals },
        ];
        break;
      }

      case "products": {
        const products = await getProducts({ admin: true });
        dataToExport = products.map((p) => ({
          "Product Name": p.name,
          Category: p.category || "Everyday Products",
          "Selling Price (INR)": p.price,
          "Production Cost (INR)": p.cost_profile?.production_cost || "N/A",
          "Material Used": p.material || "PLA",
          "Current Stock": p.stock_quantity ?? 0,
          "Status": p.is_published ? "Published" : "Draft",
          "Featured": p.is_featured ? "Yes" : "No",
        }));
        break;
      }

      case "inventory": {
        const materials = await getMaterials();
        dataToExport = materials.map((m) => ({
          Brand: m.brand,
          "Polymer Name": m.name,
          Type: m.type,
          Color: m.color || "Standard",
          "Remaining Stock (g)": m.current_stock_grams,
          "Spool Weight (g)": m.spool_weight_grams,
          "Cost Per Gram (INR)": m.cost_per_gram,
          "Purchase Price (INR)": m.purchase_price,
          "Storage Location": m.storage_location || "Shelf A1",
          "Low Stock Threshold (g)": (m as any).low_stock_threshold || (m as any).min_stock_threshold_grams || 500,
          "Status": m.is_active ? "Active" : "Inactive",
        }));
        break;
      }

      case "purchases": {
        const purchases = await getMaterialPurchases();
        dataToExport = purchases.filter((p: any) => filterByDate(p.purchase_date)).map((p: any) => ({
          "Material Name": p.material_name,
          Supplier: p.supplier || "Official Distributor",
          "Weight (g)": p.spool_weight_grams,
          "Purchase Price (INR)": p.purchase_price,
          "Cost Per Gram (INR)": p.cost_per_gram,
          "Invoice Reference": p.invoice_number || "N/A",
          "Purchase Date": p.purchase_date.slice(0, 10),
        }));
        break;
      }

      case "production": {
        const jobs = await getJobCards();
        dataToExport = jobs.filter((j: any) => filterByDate(j.created_at)).map((j: any) => ({
          "Job Number": j.job_number,
          "Order Number": j.order_number,
          "Assigned Printer": j.printer_name || "Unassigned",
          "Stage": j.stage,
          "Slicer Estimated Grams": (j as any).confirmed_filament_grams || j.estimated_material_grams,
          "Actual Consumed Grams": j.actual_material_grams || (j as any).confirmed_filament_grams || j.estimated_material_grams,
          "Slicer Estimated Hours": (j as any).confirmed_print_hours || j.estimated_print_time_hours,
          "Actual Print Hours": (j as any).actual_print_time_hours || (j as any).actual_print_hours || (j as any).confirmed_print_hours || j.estimated_print_time_hours,
          "Technician": (j as any).operator_name || j.assigned_staff || "Staff",
          "Created Date": j.created_at.slice(0, 10),
        }));
        break;
      }

      case "scrap_failures": {
        const fails = await getFailedPrints();
        dataToExport = fails.filter((f) => filterByDate(f.date)).map((f) => ({
          "Order Number": f.order_number,
          "Printer": f.printer_name || "N/A",
          "Polymer Type": f.material_type,
          "Wasted Grams": f.wasted_grams,
          "Failure Reason": f.failure_reason,
          "Reprint Required": f.reprint_required ? "Yes" : "No",
          "Staff Notes": f.staff_notes || "",
          "Logged By": f.created_by,
          "Date": f.date.slice(0, 10),
        }));
        break;
      }

      case "reviews": {
        const reviews = await getReviews({ admin: true });
        dataToExport = reviews.filter((r) => filterByDate(r.created_at)).map((r) => ({
          "Product ID": r.product_id,
          "Order Reference": r.order_id,
          "Customer Name": r.customer_name,
          "Rating": `${r.rating} / 5`,
          "Title": r.title,
          "Comment": r.comment,
          "Verified Purchase": r.is_verified_purchase ? "Yes" : "No",
          "Status": r.status,
          "Admin Response": r.admin_response || "None",
          "Date": r.created_at.slice(0, 10),
        }));
        break;
      }

      default:
        return NextResponse.json({ error: "Invalid report type requested." }, { status: 400 });
    }

    if (dataToExport.length === 0) {
      dataToExport = [{ Message: "No records found for the selected date range and criteria." }];
    }

    // Convert to Excel or CSV natively without vulnerable xlsx library
    // TODO: migrate xlsx → exceljs (GHSA-4r6h-8v6p-xvw6)
    const generateCsv = (items: Record<string, any>[]): string => {
      if (items.length === 0) return "";
      const headers = Object.keys(items[0]);
      const headerLine = headers.map((h) => `"${String(h).replace(/"/g, '""')}"`).join(",");
      const dataLines = items.map((row) =>
        headers
          .map((h) => {
            const val = row[h] === null || row[h] === undefined ? "" : String(row[h]);
            return `"${val.replace(/"/g, '""')}"`;
          })
          .join(",")
      );
      return [headerLine, ...dataLines].join("\r\n");
    };

    // Prepend UTF-8 BOM so Excel opens the file cleanly without garbled characters
    const csvContent = "\uFEFF" + generateCsv(dataToExport);

    if (format === "csv") {
      return new NextResponse(csvContent, {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="${filename}"`,
        },
      });
    }

    // Return as CSV with spreadsheet content type for Excel compatibility
    return new NextResponse(csvContent, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename.replace(/\.xlsx$/, '.csv')}"`,
      },
    });
  } catch (err: any) {
    return apiError(err);
  }
}
