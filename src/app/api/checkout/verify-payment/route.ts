import { NextRequest, NextResponse } from "next/server";
import { apiError } from "@/lib/apiError";
import { verifyPaymentSignature, getRazorpayConfig } from "@/lib/razorpay";
import { recordPayment, getOrderById } from "@/lib/ordersStore";
import Razorpay from "razorpay";

export async function POST(req: NextRequest) {
  try {
    const isProduction = process.env.NODE_ENV === "production";
    const body = await req.json();
    const orderId = body.orderId || body.orderNumber;
    const razorpayOrderId = body.razorpayOrderId || body.razorpay_order_id;
    const razorpayPaymentId = body.razorpayPaymentId || body.razorpay_payment_id;
    const razorpaySignature = body.razorpaySignature || body.razorpay_signature;
    const paymentType = body.paymentType || body.payment_type || "full";

    if (!orderId || !razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
      return NextResponse.json(
        {
          success: false,
          error: "Missing required payment verification parameters (orderId, razorpayOrderId, razorpayPaymentId, razorpaySignature).",
        },
        { status: 400 }
      );
    }

    // In production, strictly reject simulated test orders and signatures
    if (isProduction) {
      if (
        razorpayOrderId.startsWith("order_sim_") ||
        razorpayOrderId.startsWith("order_mock_") ||
        razorpaySignature === "simulated_test_signature" ||
        razorpaySignature === "mock_signature"
      ) {
        return NextResponse.json(
          {
            success: false,
            error: "Simulated payment signatures are strictly forbidden in production mode.",
          },
          { status: 403 }
        );
      }
    }

    // 1. Verify cryptographic HMAC-SHA256 signature
    const isValid = verifyPaymentSignature({
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature,
    });

    if (!isValid) {
      // Record failed transaction attempt
      try {
        await recordPayment({
          orderId,
          paymentType,
          amount: 0,
          razorpayOrderId,
          razorpayPaymentId,
          razorpaySignature,
          status: "failed",
          errorCode: "BAD_SIGNATURE",
          errorDescription: "Cryptographic signature verification failed",
        });
      } catch {
        // Continue
      }

      return NextResponse.json(
        {
          success: false,
          error: "Invalid Razorpay payment signature. Payment could not be verified.",
        },
        { status: 400 }
      );
    }

    // 2. Fetch order to verify expected payable amount
    const order = await getOrderById(orderId);
    if (!order) {
      return NextResponse.json(
        { success: false, error: `Order not found: ${orderId}` },
        { status: 404 }
      );
    }

    // Determine expected amount
    let paidAmount = 0;
    if (paymentType === "advance") {
      paidAmount = order.advance_amount_required;
    } else if (paymentType === "balance") {
      paidAmount = order.balance_due;
    } else {
      paidAmount = order.total_amount;
    }

    // 2b. Direct Gateway Verification via Razorpay API (status === "captured" and amount === expectedPaise)
    const config = getRazorpayConfig();
    if (config.keyId && config.keySecret && !razorpayPaymentId.startsWith("pay_sim_") && !razorpayPaymentId.startsWith("pay_mock_")) {
      try {
        const razorpay = new Razorpay({ key_id: config.keyId, key_secret: config.keySecret });
        const paymentData: any = await razorpay.payments.fetch(razorpayPaymentId);
        const expectedPaise = Math.round(paidAmount * 100);

        if (paymentData.status !== "captured" && paymentData.status !== "authorized") {
          return NextResponse.json(
            { success: false, error: `Payment not captured on gateway (status: ${paymentData.status})` },
            { status: 400 }
          );
        }

        if (paymentData.amount !== expectedPaise) {
          return NextResponse.json(
            { success: false, error: `Payment amount mismatch: gateway ${paymentData.amount} does not match expected ${expectedPaise} paise.` },
            { status: 400 }
          );
        }
      } catch (err: any) {
        console.warn("[PAYMENT_VERIFY] Razorpay direct fetch warning:", err.message);
        if (isProduction) {
          return NextResponse.json(
            { success: false, error: `Direct gateway verification failed: ${err.message}` },
            { status: 400 }
          );
        }
      }
    } else if (isProduction) {
      return NextResponse.json(
        { success: false, error: "Direct gateway verification is required in production." },
        { status: 400 }
      );
    }

    // 3. Record payment idempotently and update order financial state
    const result = await recordPayment({
      orderId: order.id,
      paymentType,
      amount: paidAmount,
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature,
      status: "captured",
    });

    return NextResponse.json({
      success: true,
      message: "Payment successfully verified and captured.",
      order: result.order,
      payment: result.payment,
    });
  } catch (err: any) {
    console.error("POST /api/checkout/verify-payment error:", err);
    return apiError(err);
  }
}

