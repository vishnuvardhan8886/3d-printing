import { NextRequest, NextResponse } from "next/server";
import { apiError } from "@/lib/apiError";
import { generateInvoice, getOrderById } from "@/lib/ordersStore";
import { checkIsAdmin, getCurrentUser } from "@/lib/adminAuth";
import { getCustomerByToken } from "@/lib/customerAuth";
import { safeEqual } from "@/lib/safeEqual";

function escapeHtml(s: unknown): string {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const order = await getOrderById(params.id);
    if (!order) {
      return NextResponse.json(
        { success: false, error: "Order or invoice not found" },
        { status: 404 }
      );
    }

    const isAdmin = await checkIsAdmin(req);

    // Check customer session
    const authHeader = req.headers.get("authorization");
    const cookieToken = req.cookies.get("customer_token")?.value;
    const token = authHeader?.startsWith("Bearer ") ? authHeader.substring(7) : cookieToken;
    let customerUserId: string | null = null;
    if (token) {
      const customer = await getCustomerByToken(token);
      if (customer) customerUserId = customer.id;
    }
    if (!customerUserId) {
      const supUser = await getCurrentUser();
      if (supUser) customerUserId = supUser.id;
    }

    // Check query ?token= for guest orders
    const { searchParams } = new URL(req.url);
    const guestToken = searchParams.get("token") || req.headers.get("x-customer-token");

    const isAllowed = Boolean(
      isAdmin ||
      (customerUserId && order.user_id === customerUserId) ||
      (guestToken && order.customer_token && safeEqual(guestToken, order.customer_token))
    );

    if (!isAllowed) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const invoice = await generateInvoice(params.id);

    if (!invoice) {
      return NextResponse.json(
        { success: false, error: "Order or invoice not found" },
        { status: 404 }
      );
    }

    const format = searchParams.get("format");

    if (format === "html") {
      // Clean, printable HTML invoice matching VIFORGE 3D design
      const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Invoice ${escapeHtml(invoice.invoiceNumber)} — VIFORGE 3D</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; margin: 40px; color: #253047; background: #fff; }
    .header { display: flex; justify-content: space-between; border-bottom: 2px solid #E8ECF2; padding-bottom: 20px; }
    .brand { font-size: 24px; font-weight: 800; color: #172033; letter-spacing: -0.5px; }
    .brand-sub { font-size: 11px; text-transform: uppercase; color: #788397; font-weight: 600; letter-spacing: 1px; }
    .invoice-title { font-size: 20px; font-weight: 700; text-align: right; color: #253047; }
    .invoice-meta { font-size: 12px; color: #788397; text-align: right; margin-top: 4px; }
    .details { display: flex; justify-content: space-between; margin: 30px 0; font-size: 13px; line-height: 1.6; }
    table { width: 100%; border-collapse: collapse; margin-top: 20px; font-size: 13px; }
    th { background: #FAFBFD; border-bottom: 2px solid #E8ECF2; padding: 12px; text-align: left; font-weight: 600; color: #788397; }
    td { padding: 12px; border-bottom: 1px solid #E8ECF2; }
    .totals { width: 300px; margin-left: auto; margin-top: 20px; font-size: 13px; line-height: 1.8; }
    .total-row { display: flex; justify-content: space-between; }
    .grand-total { font-size: 16px; font-weight: 800; border-top: 2px solid #E8ECF2; padding-top: 8px; margin-top: 8px; }
    .status-badge { display: inline-block; padding: 4px 10px; border-radius: 999px; font-size: 11px; font-weight: 700; text-transform: uppercase; background: #DDF3E7; color: #1e5631; }
    .footer { margin-top: 50px; font-size: 11px; color: #788397; text-align: center; border-top: 1px solid #E8ECF2; padding-top: 20px; }
    @media print { body { margin: 20px; } }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="brand">${escapeHtml(invoice.business.brand)}</div>
      <div class="brand-sub">${escapeHtml(invoice.business.legalName)}</div>
      <div style="font-size: 11px; color: #788397; margin-top: 6px;">${escapeHtml(invoice.business.city)}, ${escapeHtml(invoice.business.country)} · ${escapeHtml(invoice.business.email)}</div>
    </div>
    <div>
      <div class="invoice-title">TAX INVOICE</div>
      <div class="invoice-meta">
        <div><strong>Invoice #:</strong> ${escapeHtml(invoice.invoiceNumber)}</div>
        <div><strong>Date:</strong> ${escapeHtml(invoice.invoiceDate)}</div>
        <div><strong>Order Ref:</strong> ${escapeHtml(invoice.orderNumber)}</div>
      </div>
    </div>
  </div>

  <div class="details">
    <div>
      <strong style="color: #788397; text-transform: uppercase; font-size: 11px;">Billed To:</strong>
      <div style="font-weight: 700; font-size: 14px; margin-top: 4px;">${escapeHtml(invoice.customer.name)}</div>
      <div>${escapeHtml(invoice.customer.email)}</div>
      <div>${escapeHtml(invoice.customer.phone)}</div>
    </div>
    <div style="text-align: right;">
      <strong style="color: #788397; text-transform: uppercase; font-size: 11px;">Delivery Method:</strong>
      <div style="font-weight: 600; margin-top: 4px;">${escapeHtml(invoice.deliveryType)}</div>
      <div style="margin-top: 6px;"><span class="status-badge">${escapeHtml(invoice.paymentStatus.replace("_", " "))}</span></div>
    </div>
  </div>

  <table>
    <thead>
      <tr>
        <th>Description / Service</th>
        <th>Material / Spec</th>
        <th style="text-align: center;">Qty</th>
        <th style="text-align: right;">Rate (₹)</th>
        <th style="text-align: right;">Amount (₹)</th>
      </tr>
    </thead>
    <tbody>
      ${invoice.items
          .map(
            (item) => `<tr>
        <td><strong>${escapeHtml(item.product_name)}</strong></td>
        <td>${escapeHtml(item.material || "Standard")} ${item.color ? `· ${escapeHtml(item.color)}` : ""}</td>
        <td style="text-align: center;">${escapeHtml(item.quantity)}</td>
        <td style="text-align: right;">₹${escapeHtml(item.unit_price.toFixed(2))}</td>
        <td style="text-align: right; font-weight: 700;">₹${escapeHtml(item.total_price.toFixed(2))}</td>
      </tr>`
          )
          .join("")}
    </tbody>
  </table>

  <div class="totals">
    <div class="total-row"><span>Subtotal:</span> <span>₹${escapeHtml(invoice.subtotal.toFixed(2))}</span></div>
    <div class="total-row"><span>Courier / Shipping:</span> <span>${invoice.deliveryFee > 0 ? `₹${escapeHtml(invoice.deliveryFee.toFixed(2))}` : "Free"}</span></div>
    <div class="total-row grand-total"><span>Total Payable:</span> <span>₹${escapeHtml(invoice.totalAmount.toFixed(2))}</span></div>
    <div class="total-row" style="color: #1e5631; font-weight: 700;"><span>Amount Paid:</span> <span>₹${escapeHtml(invoice.amountPaid.toFixed(2))}</span></div>
    <div class="total-row" style="color: #788397;"><span>Balance Outstanding:</span> <span>₹${escapeHtml(invoice.balanceDue.toFixed(2))}</span></div>
  </div>

  <div class="footer">
    This is a computer-generated invoice issued by VIFORGE 3D. No physical signature is required.<br>
    Questions about this invoice? Contact us at support@viforge3d.com
  </div>
</body>
</html>`;

      return new NextResponse(html, {
        headers: {
          "Content-Type": "text/html; charset=utf-8",
          "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline';",
        },
      });
    }

    return NextResponse.json({
      success: true,
      invoice,
    });
  } catch (err: any) {
    console.error("GET /api/orders/[id]/invoice error:", err);
    return apiError(err);
  }
}

