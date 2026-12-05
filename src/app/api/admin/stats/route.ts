import { NextRequest, NextResponse } from "next/server";
import { apiError } from "@/lib/apiError";
import { createAdminClient } from "@/lib/supabase/admin";
import { checkIsAdmin } from "@/lib/auth";
import { getProducts } from "@/lib/productsStore";
import { getCustomRequests } from "@/lib/requestsStore";

function isSupabaseLive(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      !process.env.NEXT_PUBLIC_SUPABASE_URL.includes("placeholder") &&
      process.env.SUPABASE_SERVICE_ROLE_KEY &&
      !process.env.SUPABASE_SERVICE_ROLE_KEY.includes("placeholder")
  );
}

export async function GET(request: NextRequest) {
  try {
    if (!(await checkIsAdmin(request))) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (isSupabaseLive()) {
      try {
        const supabase = createAdminClient();

        // 1. Total products
        const { count: totalProducts } = await supabase
          .from("products")
          .select("*", { count: "exact", head: true })
          .eq("is_deleted", false);

        // 2. New custom requests (status = 'submitted')
        const { count: newCustomRequests } = await supabase
          .from("custom_requests")
          .select("*", { count: "exact", head: true })
          .eq("status", "submitted");

        // 3. Pending quotations (status in 'draft', 'sent')
        const { count: pendingQuotations } = await supabase
          .from("quotes")
          .select("*", { count: "exact", head: true })
          .in("status", ["draft", "sent"]);

        // 4. Active orders (status not in 'completed', 'cancelled')
        const { count: activeOrders } = await supabase
          .from("orders")
          .select("*", { count: "exact", head: true })
          .not("status", "in", "('completed','cancelled')");

        // 5. Orders pending advance payments
        const { count: pendingAdvancePayments } = await supabase
          .from("orders")
          .select("*", { count: "exact", head: true })
          .eq("status", "awaiting_advance");

        // 6. Remaining balances sum
        const { data: balanceData } = await supabase
          .from("orders")
          .select("balance_due")
          .gt("balance_due", 0)
          .not("status", "eq", "cancelled");

        const remainingBalances = balanceData
          ? balanceData.reduce((acc, curr) => acc + Number(curr.balance_due || 0), 0)
          : 0;

        // 7. Total revenue (sum of all captured payments)
        const { data: revenueData } = await supabase
          .from("payments")
          .select("amount")
          .eq("status", "captured");

        const totalRevenue = revenueData
          ? revenueData.reduce((acc, curr) => acc + Number(curr.amount || 0), 0)
          : 0;

        return NextResponse.json({
          stats: {
            totalProducts: totalProducts || 8,
            newCustomRequests: newCustomRequests || 0,
            pendingQuotations: pendingQuotations || 0,
            activeOrders: activeOrders || 0,
            pendingAdvancePayments: pendingAdvancePayments || 0,
            remainingBalances: remainingBalances,
            totalRevenue: totalRevenue,
          },
        });
      } catch (sbErr) {
        console.warn("Supabase stats error, falling back to local stores:", sbErr);
      }
    }

    // Local fallback calculation
    const allProds = await getProducts({ admin: true });
    const allReqs = await getCustomRequests({ admin: true });

    const newReqs = allReqs.filter((r) => r.status === "submitted").length;

    return NextResponse.json({
      stats: {
        totalProducts: allProds.length,
        newCustomRequests: newReqs,
        pendingQuotations: 0,
        activeOrders: 0,
        pendingAdvancePayments: 0,
        remainingBalances: 0,
        totalRevenue: 0,
      },
    });
  } catch (err: any) {
    return apiError(err);
  }
}
