"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCart } from "@/context/CartContext";
import { BRAND_CONFIG } from "@/config/brand";
import {
  ShoppingBag,
  Truck,
  Building2,
  ShieldCheck,
  CreditCard,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  Trash2,
  ArrowLeft,
  Lock,
  Tag,
  X,
  XCircle,
  RefreshCw,
  ExternalLink,
} from "lucide-react";

interface GatewayStatus {
  success: boolean;
  mode: "razorpay_test" | "simulation" | "live_blocked";
  isTestConfigured: boolean;
  isLiveBlocked: boolean;
  keyId: string | null;
  webhookConfigured: boolean;
  setupRequired: boolean;
  instructions?: Record<string, string>;
  testInstruments?: {
    upi: string;
    cards: Array<{
      type: string;
      number: string;
      expiry: string;
      cvv: string;
      otp?: string;
      outcome: string;
    }>;
  };
}

export default function CheckoutPage() {
  const router = useRouter();
  const { items, updateQuantity, removeFromCart, clearCart, subtotal } = useCart();

  // Form State
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [deliveryType, setDeliveryType] = useState<"courier" | "pickup">("courier");

  // Address State
  const [recipientName, setRecipientName] = useState("");
  const [recipientPhone, setRecipientPhone] = useState("");
  const [addressLine1, setAddressLine1] = useState("");
  const [addressLine2, setAddressLine2] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [postalCode, setPostalCode] = useState("");

  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Gateway Status & Payment Mode
  const [gatewayStatus, setGatewayStatus] = useState<GatewayStatus | null>(null);
  const [selectedPaymentMode, setSelectedPaymentMode] = useState<"razorpay_test" | "simulation">("simulation");

  // Test Mode Payment Simulation Modal
  const [showSimulatedModal, setShowSimulatedModal] = useState(false);
  const [createdOrderData, setCreatedOrderData] = useState<any>(null);

  // Modal Dismissal & Recovery State
  const [dismissedPendingOrder, setDismissedPendingOrder] = useState<{
    orderId: string;
    orderNumber: string;
    customerToken: string;
    razorpayOrder: any;
  } | null>(null);

  // Network Recovery State for Verification
  const [pendingVerificationData, setPendingVerificationData] = useState<{
    orderId: string;
    razorpayOrderId: string;
    razorpayPaymentId: string;
    razorpaySignature: string;
    customerToken: string;
  } | null>(null);
  const [verificationRetrying, setVerificationRetrying] = useState(false);

  // Coupon State
  const [couponCodeInput, setCouponCodeInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discountAmount: number } | null>(null);
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponError, setCouponError] = useState<string | null>(null);

  // Delivery and grand total calculation
  const discountAmount = appliedCoupon?.discountAmount || 0;
  const discountedSubtotal = Math.max(0, subtotal - discountAmount);
  const courierFee = deliveryType === "pickup" ? 0 : discountedSubtotal >= 1500 ? 0 : 99;
  const grandTotal = Math.max(0, discountedSubtotal + courierFee);

  // Fetch gateway configuration on mount
  useEffect(() => {
    async function fetchGatewayStatus() {
      try {
        const res = await fetch("/api/checkout/gateway-status");
        const data = await res.json();
        if (res.ok && data.success) {
          setGatewayStatus(data);
          if (data.isTestConfigured) {
            setSelectedPaymentMode("razorpay_test");
          } else {
            setSelectedPaymentMode("simulation");
          }
        }
      } catch (err) {
        console.warn("Failed fetching Razorpay gateway status:", err);
      }
    }
    fetchGatewayStatus();
  }, []);

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    setCouponError(null);
    if (!couponCodeInput.trim()) return;

    try {
      setCouponLoading(true);
      const res = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: couponCodeInput.trim(),
          subtotal,
          items: items.map((i) => ({ productId: i.productId, price: i.price, quantity: i.quantity })),
          customerEmail,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Invalid coupon code");
      }

      setAppliedCoupon({
        code: data.coupon.code,
        discountAmount: data.discountAmount,
      });
      setCouponCodeInput("");
    } catch (err: any) {
      setCouponError(err.message || "Failed to apply coupon");
    } finally {
      setCouponLoading(false);
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponError(null);
  };

  const loadRazorpayScript = (): Promise<boolean> => {
    return new Promise((resolve) => {
      if (typeof window === "undefined") {
        resolve(false);
        return;
      }
      if ((window as any).Razorpay) {
        resolve(true);
        return;
      }
      const existingScript = document.querySelector('script[src="https://checkout.razorpay.com/v1/checkout.js"]');
      if (existingScript) {
        existingScript.addEventListener("load", () => resolve(true));
        existingScript.addEventListener("error", () => resolve(false));
        return;
      }
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.async = true;
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  const launchRazorpayModal = (order: any, razorpayOrder: any, customerToken: string) => {
    const keyToUse = razorpayOrder.keyId || gatewayStatus?.keyId;
    if (!keyToUse) {
      setErrorMsg("Razorpay Key ID is missing. Please verify your .env.local configuration.");
      setLoading(false);
      return;
    }

    const options = {
      key: keyToUse,
      amount: razorpayOrder.amount,
      currency: razorpayOrder.currency || "INR",
      name: BRAND_CONFIG.name,
      description: `Order ${order.order_number}`,
      order_id: razorpayOrder.id,
      prefill: {
        name: customerName,
        email: customerEmail,
        contact: customerPhone,
      },
      theme: {
        color: "#253047",
      },
      handler: async function (response: any) {
        await handlePaymentSuccess(
          order.id,
          response.razorpay_order_id || razorpayOrder.id,
          response.razorpay_payment_id,
          response.razorpay_signature,
          customerToken
        );
      },
      modal: {
        ondismiss: function () {
          setLoading(false);
          setDismissedPendingOrder({
            orderId: order.id,
            orderNumber: order.order_number,
            customerToken,
            razorpayOrder,
          });
          setErrorMsg(
            `Payment checkout window was closed. Order ${order.order_number} is pending. Your cart items are preserved. You may retry payment or cancel the order below.`
          );
        },
      },
    };

    try {
      const rzp = new (window as any).Razorpay(options);
      rzp.on("payment.failed", async function (response: any) {
        // Record failure in backend audit log
        try {
          await fetch("/api/checkout/record-failure", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              orderId: order.id,
              razorpayOrderId: response.error?.metadata?.order_id || razorpayOrder.id,
              razorpayPaymentId: response.error?.metadata?.payment_id,
              errorCode: response.error?.code || "PAYMENT_FAILED",
              errorDescription: response.error?.description || "Payment failed or declined at gateway",
            }),
          });
        } catch (e) {
          console.warn("Failed to record payment failure:", e);
        }

        setLoading(false);
        setErrorMsg(
          `Payment declined by gateway: ${response.error?.description || "Card declined"}. (Reason: ${response.error?.reason || "declined"}). Your cart items remain intact.`
        );
      });
      rzp.open();
    } catch (err: any) {
      console.error("Error opening Razorpay modal:", err);
      setErrorMsg(`Failed to launch Razorpay Checkout: ${err.message}`);
      setLoading(false);
    }
  };

  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setDismissedPendingOrder(null);
    setPendingVerificationData(null);

    if (items.length === 0) {
      setErrorMsg("Your cart is empty. Add products before checking out.");
      return;
    }

    if (!customerName || !customerEmail || !customerPhone) {
      setErrorMsg("Please complete all required customer contact details.");
      return;
    }

    if (deliveryType === "courier" && (!addressLine1 || !city || !postalCode)) {
      setErrorMsg("Please provide your delivery address, city, and PIN code.");
      return;
    }

    // Safety check if user selected Razorpay Test Mode but keys are missing
    if (selectedPaymentMode === "razorpay_test" && !gatewayStatus?.isTestConfigured) {
      setErrorMsg(
        "Razorpay Test Mode keys are not configured in your environment. Add RAZORPAY_KEY_ID (starts with rzp_test_) and RAZORPAY_KEY_SECRET to .env.local, or switch to Simulation Mode below."
      );
      return;
    }

    try {
      setLoading(true);

      // 1. Create order on server (validates server-side prices & reserves stock)
      const res = await fetch("/api/checkout/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName,
          customerEmail,
          customerPhone,
          items: items.map((i) => ({
            productId: i.productId,
            quantity: i.quantity,
            color: i.color,
          })),
          deliveryType,
          address: {
            recipientName: recipientName || customerName,
            recipientPhone: recipientPhone || customerPhone,
            addressLine1,
            addressLine2,
            city,
            state,
            postalCode,
          },
          pickupLocation: `${BRAND_CONFIG.studio.name}, ${BRAND_CONFIG.studio.city}`,
          internalNotes: notes,
          couponCode: appliedCoupon?.code,
          paymentMode: selectedPaymentMode,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to process checkout order");
      }

      const { order, razorpayOrder, customerToken } = data;
      setCreatedOrderData({ order, razorpayOrder, customerToken });

      // 2. Launch selected payment flow
      if (selectedPaymentMode === "razorpay_test") {
        const isScriptLoaded = await loadRazorpayScript();
        if (!isScriptLoaded || !(window as any).Razorpay) {
          throw new Error("Unable to load Razorpay Checkout script. Check internet connection or switch to Simulation Mode.");
        }
        launchRazorpayModal(order, razorpayOrder, customerToken);
      } else {
        // Simulation mode
        setShowSimulatedModal(true);
        setLoading(false);
      }
    } catch (err: any) {
      setErrorMsg(err.message || "Checkout failed. Please try again.");
      setLoading(false);
    }
  };

  const handlePaymentSuccess = async (
    orderId: string,
    razorpayOrderId: string,
    razorpayPaymentId: string,
    razorpaySignature: string,
    customerToken: string
  ) => {
    try {
      setLoading(true);
      const verifyRes = await fetch("/api/checkout/verify-payment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId,
          razorpayOrderId,
          razorpayPaymentId,
          razorpaySignature,
          paymentType: "full",
        }),
      });

      const verifyData = await verifyRes.json();
      if (!verifyRes.ok || !verifyData.success) {
        throw new Error(verifyData.error || "Payment signature verification failed");
      }

      // Clear local cart
      clearCart();
      setPendingVerificationData(null);

      // Redirect to customer order tracking page
      router.push(`/orders/track/${orderId}?token=${customerToken}&status=success`);
    } catch (err: any) {
      // Save data for retry in case of network interruption
      setPendingVerificationData({
        orderId,
        razorpayOrderId,
        razorpayPaymentId,
        razorpaySignature,
        customerToken,
      });
      setErrorMsg(
        `Payment was captured by gateway (ID: ${razorpayPaymentId}), but server verification encountered an issue: ${err.message}. You can retry verification below.`
      );
      setLoading(false);
    }
  };

  const handleRetryVerification = async () => {
    if (!pendingVerificationData) return;
    setVerificationRetrying(true);
    await handlePaymentSuccess(
      pendingVerificationData.orderId,
      pendingVerificationData.razorpayOrderId,
      pendingVerificationData.razorpayPaymentId,
      pendingVerificationData.razorpaySignature,
      pendingVerificationData.customerToken
    );
    setVerificationRetrying(false);
  };

  const handleResumeCheckout = async (dismissed: any) => {
    setLoading(true);
    setErrorMsg(null);
    const isScriptLoaded = await loadRazorpayScript();
    if (isScriptLoaded && (window as any).Razorpay) {
      launchRazorpayModal(
        { id: dismissed.orderId, order_number: dismissed.orderNumber },
        dismissed.razorpayOrder,
        dismissed.customerToken
      );
    } else {
      setErrorMsg("Failed to reload Razorpay Checkout script. Please refresh.");
      setLoading(false);
    }
  };

  const handleCancelPendingOrder = async (orderId: string) => {
    try {
      setLoading(true);
      const res = await fetch(`/api/orders/${orderId}/cancel`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reason: "Customer cancelled checkout after closing payment window",
          actor: "customer_checkout",
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to cancel order");
      }
      setDismissedPendingOrder(null);
      setErrorMsg("Order was cancelled and reserved stock was released. Your cart items remain intact.");
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to cancel pending order");
    } finally {
      setLoading(false);
    }
  };

  const handleSimulatedPayment = async () => {
    if (!createdOrderData) return;
    const { order, razorpayOrder, customerToken } = createdOrderData;

    try {
      setLoading(true);
      const testPaymentId = `pay_sim_${Date.now()}`;
      const res = await fetch("/api/checkout/verify-payment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: order.id,
          razorpayOrderId: razorpayOrder.id,
          razorpayPaymentId: testPaymentId,
          razorpaySignature: "simulated_test_signature",
          paymentType: "full",
        }),
      });

      const verifyData = await res.json();
      if (!res.ok || !verifyData.success) {
        throw new Error(verifyData.error || "Simulation verification failed");
      }

      clearCart();
      setShowSimulatedModal(false);
      router.push(`/orders/track/${order.id}?token=${customerToken}&status=success`);
    } catch (err: any) {
      setErrorMsg(err.message);
      setLoading(false);
    }
  };

  const handleSimulatedFailure = async () => {
    if (!createdOrderData) return;
    const { order, razorpayOrder } = createdOrderData;

    try {
      setLoading(true);
      await fetch("/api/checkout/record-failure", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: order.id,
          razorpayOrderId: razorpayOrder.id,
          razorpayPaymentId: `pay_declined_${Date.now()}`,
          errorCode: "ERR_BANK_DECLINED",
          errorDescription: "Simulated test bank decline (Insufficient test funds)",
        }),
      });

      setShowSimulatedModal(false);
      setLoading(false);
      setErrorMsg(
        `[SIMULATION] Payment declined by issuing bank (ERR_BANK_DECLINED). Order ${order.order_number} marked unpaid. Reserved inventory and cart items are preserved.`
      );
    } catch (err: any) {
      setShowSimulatedModal(false);
      setLoading(false);
      setErrorMsg(`[SIMULATION] Payment declined: ${err.message}. Your cart is preserved.`);
    }
  };

  const handleSimulatedCancellation = async () => {
    if (!createdOrderData) return;
    const { order } = createdOrderData;

    try {
      setLoading(true);
      await fetch(`/api/orders/${order.id}/cancel`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reason: "Customer cancelled payment checkout simulation",
          actor: "customer_simulation",
        }),
      });

      setShowSimulatedModal(false);
      setLoading(false);
      setErrorMsg(
        `[SIMULATION] Checkout cancelled by customer. Order ${order.order_number} was voided, reserved stock was restored, and your cart items remain intact.`
      );
    } catch {
      setShowSimulatedModal(false);
      setLoading(false);
      setErrorMsg("[SIMULATION] Checkout modal closed. Your cart items are preserved.");
    }
  };

  if (items.length === 0) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center p-4 bg-[#FAFBFD]">
        <div className="text-center max-w-md space-y-4">
          <div className="w-16 h-16 rounded-3xl bg-accent-blue/30 text-primary flex items-center justify-center mx-auto">
            <ShoppingBag className="w-8 h-8" />
          </div>
          <h1 className="text-xl font-bold text-content-primary">Your Cart is Empty</h1>
          <p className="text-xs text-content-secondary">
            Explore our curated collection of precision 3D printed desk accessories, decor, and tools.
          </p>
          <Link
            href="/products"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-white text-xs font-semibold hover:bg-primary-hover shadow-soft"
          >
            <span>Browse Products</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAFBFD] py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Navigation Breadcrumb */}
        <div className="flex items-center justify-between">
          <Link
            href="/products"
            className="inline-flex items-center gap-2 text-xs font-semibold text-content-secondary hover:text-content-primary transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Continue Shopping</span>
          </Link>
          <div className="flex items-center gap-1.5 text-xs text-emerald-700 font-semibold bg-[#DDF3E7] px-3 py-1 rounded-full">
            <Lock className="w-3.5 h-3.5" />
            <span>Razorpay 256-bit Encrypted Checkout</span>
          </div>
        </div>

        {/* Global Error Notice */}
        {errorMsg && (
          <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center gap-2 animate-in fade-in">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            <span className="flex-1 leading-relaxed">{errorMsg}</span>
            <button
              type="button"
              onClick={() => setErrorMsg(null)}
              className="text-rose-500 hover:text-rose-700 p-1"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Dismissed Pending Order Recovery Banner */}
        {dismissedPendingOrder && (
          <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 animate-in fade-in">
            <div className="flex items-center gap-2.5">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <div>
                <span className="font-bold">Pending Checkout (Order {dismissedPendingOrder.orderNumber})</span>
                <p className="text-[11px] text-amber-800 mt-0.5">
                  The payment window was closed before completing checkout. Your items and stock reservation are held.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => handleResumeCheckout(dismissedPendingOrder)}
                className="px-3.5 py-1.5 rounded-xl bg-primary text-white font-semibold text-xs shadow-soft hover:bg-primary-hover"
              >
                Resume Payment
              </button>
              <button
                type="button"
                onClick={() => handleCancelPendingOrder(dismissedPendingOrder.orderId)}
                className="px-3.5 py-1.5 rounded-xl border border-amber-300 bg-white text-amber-800 font-semibold text-xs hover:bg-amber-100"
              >
                Cancel Order & Restock
              </button>
            </div>
          </div>
        )}

        {/* Network Retry Banner */}
        {pendingVerificationData && (
          <div className="p-4 rounded-xl bg-sky-50 border border-sky-200 text-xs text-sky-900 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 animate-in fade-in">
            <div className="flex items-center gap-2.5">
              <RefreshCw className={`w-4 h-4 text-sky-600 shrink-0 ${verificationRetrying ? "animate-spin" : ""}`} />
              <div>
                <span className="font-bold">Payment Captured — Verification Pending</span>
                <p className="text-[11px] text-sky-800 mt-0.5">
                  Razorpay captured your payment (<code className="font-mono">{pendingVerificationData.razorpayPaymentId}</code>). Click retry to finalize order tracking.
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={verificationRetrying}
              onClick={handleRetryVerification}
              className="px-3.5 py-1.5 rounded-xl bg-sky-600 text-white font-semibold text-xs hover:bg-sky-700 shadow-soft shrink-0 disabled:opacity-60"
            >
              {verificationRetrying ? "Verifying..." : "Retry Verification"}
            </button>
          </div>
        )}

        <form onSubmit={handleCheckoutSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Column: Contact & Delivery Info */}
          <div className="lg:col-span-7 space-y-6">
            {/* 1. Customer Information */}
            <div className="bg-surface rounded-2xl border border-border p-6 shadow-soft space-y-4">
              <h2 className="text-sm font-bold text-content-primary border-b border-border pb-3 flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-accent-blue text-primary flex items-center justify-center text-xs">
                  1
                </span>
                <span>Contact Details</span>
              </h2>

              <div className="space-y-3 text-xs">
                <div>
                  <label className="block font-semibold text-content-primary mb-1">
                    Full Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Vikram Malhotra"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-[#FAFBFD] focus:outline-none focus:border-primary text-xs"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-content-primary mb-1">
                      Email Address <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="email"
                      required
                      placeholder="vikram@example.com"
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-[#FAFBFD] focus:outline-none focus:border-primary text-xs"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-content-primary mb-1">
                      Phone Number (WhatsApp updates) <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="tel"
                      required
                      placeholder="+91 98765 43210"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-[#FAFBFD] focus:outline-none focus:border-primary text-xs"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* 2. Delivery Method */}
            <div className="bg-surface rounded-2xl border border-border p-6 shadow-soft space-y-4">
              <h2 className="text-sm font-bold text-content-primary border-b border-border pb-3 flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-accent-blue text-primary flex items-center justify-center text-xs">
                  2
                </span>
                <span>Fulfillment Method</span>
              </h2>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div
                  onClick={() => setDeliveryType("courier")}
                  className={`p-4 rounded-xl border cursor-pointer transition-all ${
                    deliveryType === "courier"
                      ? "border-primary bg-accent-blue/15 shadow-soft"
                      : "border-border hover:border-slate-300"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Truck className="w-4 h-4 text-primary" />
                    <span className="font-bold text-content-primary">Courier Delivery</span>
                  </div>
                  <p className="text-[11px] text-content-secondary mt-1">
                    Insured nationwide courier to your doorstep. Free over ₹1,500.
                  </p>
                </div>

                <div
                  onClick={() => setDeliveryType("pickup")}
                  className={`p-4 rounded-xl border cursor-pointer transition-all ${
                    deliveryType === "pickup"
                      ? "border-primary bg-accent-blue/15 shadow-soft"
                      : "border-border hover:border-slate-300"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-primary" />
                    <span className="font-bold text-content-primary">Local Studio Pickup</span>
                  </div>
                  <p className="text-[11px] text-content-secondary mt-1">
                    Free local pickup from our Bengaluru studio upon completion.
                  </p>
                </div>
              </div>

              {/* Delivery Address fields */}
              {deliveryType === "courier" && (
                <div className="space-y-3 pt-2 text-xs border-t border-border animate-in fade-in">
                  <div>
                    <label className="block font-semibold text-content-primary mb-1">
                      Street Address <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Flat, House No., Building, Apartment"
                      value={addressLine1}
                      onChange={(e) => setAddressLine1(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-[#FAFBFD] focus:outline-none focus:border-primary"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-content-primary mb-1">
                      Area, Sector, Landmark (Optional)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Near Indiranagar Metro"
                      value={addressLine2}
                      onChange={(e) => setAddressLine2(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-border bg-[#FAFBFD] focus:outline-none focus:border-primary"
                    />
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="block font-semibold text-content-primary mb-1">
                        City <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="Bengaluru"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-border bg-[#FAFBFD] focus:outline-none focus:border-primary"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-content-primary mb-1">State</label>
                      <input
                        type="text"
                        placeholder="Karnataka"
                        value={state}
                        onChange={(e) => setState(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-border bg-[#FAFBFD] focus:outline-none focus:border-primary"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-content-primary mb-1">
                        PIN Code <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="560038"
                        value={postalCode}
                        onChange={(e) => setPostalCode(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-border bg-[#FAFBFD] focus:outline-none focus:border-primary font-mono"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* 3. Payment Gateway Mode Selection */}
            <div className="bg-surface rounded-2xl border border-border p-6 shadow-soft space-y-4">
              <h2 className="text-sm font-bold text-content-primary border-b border-border pb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-accent-blue text-primary flex items-center justify-center text-xs">
                    3
                  </span>
                  <span>Payment Gateway Mode</span>
                </div>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-primary/10 text-primary font-semibold">
                  Pre-Hardware Validation
                </span>
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                {/* Mode A: Razorpay Standard Checkout (Test Mode) */}
                <div
                  onClick={() => setSelectedPaymentMode("razorpay_test")}
                  className={`p-4 rounded-xl border cursor-pointer transition-all ${
                    selectedPaymentMode === "razorpay_test"
                      ? "border-primary bg-accent-blue/15 shadow-soft ring-1 ring-primary/40"
                      : "border-border hover:border-slate-300"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <CreditCard className="w-4 h-4 text-primary" />
                      <span className="font-bold text-content-primary">Razorpay Test Mode</span>
                    </div>
                    {gatewayStatus?.isTestConfigured ? (
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                        Sandbox Ready
                      </span>
                    ) : (
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200">
                        Setup Required
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-content-secondary mt-1.5 leading-relaxed">
                    Official Razorpay Checkout popup (checkout.js). Tests UPI, card &amp; netbanking in sandbox.
                  </p>
                </div>

                {/* Mode B: Offline Sandbox Simulation Mode */}
                <div
                  onClick={() => setSelectedPaymentMode("simulation")}
                  className={`p-4 rounded-xl border cursor-pointer transition-all ${
                    selectedPaymentMode === "simulation"
                      ? "border-primary bg-accent-blue/15 shadow-soft ring-1 ring-primary/40"
                      : "border-border hover:border-slate-300"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-emerald-600" />
                      <span className="font-bold text-content-primary">Simulation Mode</span>
                    </div>
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200">
                      Zero Setup
                    </span>
                  </div>
                  <p className="text-[11px] text-content-secondary mt-1.5 leading-relaxed">
                    Browser modal simulator. Simulates success, decline &amp; cancel without external API calls.
                  </p>
                </div>
              </div>

              {/* Mode A: Test Keys Missing Guidance Card */}
              {selectedPaymentMode === "razorpay_test" && !gatewayStatus?.isTestConfigured && (
                <div className="p-4 rounded-xl bg-amber-50/80 border border-amber-200 text-xs text-amber-900 space-y-2.5 animate-in fade-in">
                  <div className="flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold block">Razorpay Test API Keys Required</span>
                      <p className="text-[11px] text-amber-800 mt-0.5 leading-relaxed">
                        To open the real Razorpay popup checkout, add your sandbox credentials to <code>.env.local</code>:
                      </p>
                    </div>
                  </div>

                  <div className="bg-white/90 p-3 rounded-lg border border-amber-200 font-mono text-[11px] text-slate-800 space-y-1 overflow-x-auto shadow-xs">
                    <div>RAZORPAY_KEY_ID="rzp_test_YourKeyIdHere"</div>
                    <div>NEXT_PUBLIC_RAZORPAY_KEY_ID="rzp_test_YourKeyIdHere"</div>
                    <div>RAZORPAY_KEY_SECRET="YourRazorpaySecretHere"</div>
                  </div>

                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 pt-1 text-[11px]">
                    <a
                      href="https://dashboard.razorpay.com"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-primary hover:underline font-semibold"
                    >
                      <span>Razorpay Dashboard &gt; Settings &gt; API Keys</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                    <button
                      type="button"
                      onClick={() => setSelectedPaymentMode("simulation")}
                      className="px-2.5 py-1 rounded-lg bg-amber-200 hover:bg-amber-300 text-amber-900 font-semibold transition-colors"
                    >
                      Switch to Simulation Mode for now
                    </button>
                  </div>
                </div>
              )}

              {/* Mode A: Active Sandbox Connected Card */}
              {selectedPaymentMode === "razorpay_test" && gatewayStatus?.isTestConfigured && (
                <div className="p-3.5 rounded-xl bg-emerald-50/80 border border-emerald-200 text-xs text-emerald-900 space-y-1.5 animate-in fade-in">
                  <div className="flex items-center gap-1.5 font-bold text-emerald-800">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>Razorpay Sandbox Connected: <code className="font-mono text-[11px]">{gatewayStatus.keyId}</code></span>
                  </div>
                  <p className="text-[11px] text-emerald-700 leading-relaxed">
                    Test instruments: Card <code>4111 1111 1111 1111</code> (OTP: <code>123456</code>) · UPI <code>success@razorpay</code>
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Order Summary & Razorpay Action */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-surface rounded-2xl border border-border p-6 shadow-soft space-y-4">
              <h2 className="text-sm font-bold text-content-primary border-b border-border pb-3 flex items-center justify-between">
                <span>Order Summary</span>
                <span className="text-xs text-content-secondary font-normal">
                  {items.length} {items.length === 1 ? "item" : "items"}
                </span>
              </h2>

              {/* Items List */}
              <div className="max-h-60 overflow-y-auto divide-y divide-border pr-1 space-y-2">
                {items.map((item) => (
                  <div key={`${item.productId}-${item.color}`} className="pt-2 flex items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-2.5">
                      <div className="w-10 h-10 rounded-lg bg-slate-100 shrink-0 overflow-hidden border border-border">
                        <img
                          src={item.image || "/placeholder.png"}
                          alt={item.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div>
                        <span className="font-bold text-content-primary block leading-tight">
                          {item.name}
                        </span>
                        <span className="text-[11px] text-content-secondary">
                          {item.color} · {item.material}
                        </span>
                        <div className="flex items-center gap-2 mt-1">
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.productId, item.color, Math.max(1, item.quantity - 1))}
                            className="px-1.5 py-0.5 rounded border border-border text-[10px] font-bold text-content-secondary hover:text-content-primary"
                          >
                            -
                          </button>
                          <span className="font-mono text-xs">{item.quantity}</span>
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.productId, item.color, item.quantity + 1)}
                            className="px-1.5 py-0.5 rounded border border-border text-[10px] font-bold text-content-secondary hover:text-content-primary"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="text-right">
                      <span className="font-bold text-content-primary block font-mono">
                        ₹{(item.price * item.quantity).toLocaleString("en-IN")}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.productId, item.color)}
                        className="text-rose-500 hover:text-rose-700 p-1 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Coupon Code Section */}
              <div className="border-t border-border pt-3">
                {appliedCoupon ? (
                  <div className="flex items-center justify-between p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs">
                    <div className="flex items-center gap-2">
                      <Tag className="w-3.5 h-3.5 text-emerald-600" />
                      <div>
                        <span className="font-bold text-emerald-800">{appliedCoupon.code}</span>
                        <span className="text-emerald-700 ml-1.5 font-medium">(-₹{appliedCoupon.discountAmount})</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleRemoveCoupon}
                      className="text-emerald-600 hover:text-emerald-800 p-1"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Promo or coupon code"
                        value={couponCodeInput}
                        onChange={(e) => setCouponCodeInput(e.target.value.toUpperCase())}
                        className="flex-1 px-3 py-2 rounded-xl bg-background border border-border text-xs uppercase font-mono font-bold focus:outline-none focus:border-primary"
                      />
                      <button
                        type="button"
                        onClick={handleApplyCoupon}
                        disabled={couponLoading || !couponCodeInput.trim()}
                        className="px-4 py-2 rounded-xl bg-primary text-white text-xs font-bold shadow-soft hover:bg-primary-hover disabled:opacity-50"
                      >
                        {couponLoading ? "Checking..." : "Apply"}
                      </button>
                    </div>
                    {couponError && (
                      <p className="text-[11px] text-rose-500 font-medium">{couponError}</p>
                    )}
                  </div>
                )}
              </div>

              {/* Financial Calculation */}
              <div className="border-t border-border pt-3 space-y-1.5 text-xs">
                <div className="flex justify-between text-content-secondary">
                  <span>Product Subtotal</span>
                  <span className="font-semibold text-content-primary">₹{subtotal.toLocaleString("en-IN")}</span>
                </div>

                {appliedCoupon && (
                  <div className="flex justify-between text-emerald-700 font-medium">
                    <span>Coupon Discount ({appliedCoupon.code})</span>
                    <span className="font-mono">-₹{appliedCoupon.discountAmount.toLocaleString("en-IN")}</span>
                  </div>
                )}

                <div className="flex justify-between text-content-secondary">
                  <span>Delivery Charges</span>
                  <span className="font-semibold text-content-primary">
                    {deliveryType === "pickup" ? (
                      <span className="text-[#1e5631] font-bold">Free (Studio Pickup)</span>
                    ) : courierFee === 0 ? (
                      <span className="text-[#1e5631] font-bold">Free Shipping</span>
                    ) : (
                      `₹${courierFee}`
                    )}
                  </span>
                </div>

                <div className="border-t border-border pt-2 flex justify-between text-base font-extrabold text-content-primary">
                  <span>Grand Total</span>
                  <span className="font-mono text-primary">₹{grandTotal.toLocaleString("en-IN")}</span>
                </div>
              </div>

              {/* Pay Button */}
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold shadow-soft transition-all flex items-center justify-center gap-2 disabled:opacity-60"
              >
                <CreditCard className="w-4 h-4" />
                <span>
                  {loading
                    ? "Processing Checkout..."
                    : selectedPaymentMode === "razorpay_test"
                    ? `Pay ₹${grandTotal.toLocaleString("en-IN")} via Razorpay Test Checkout`
                    : `Simulate Payment (₹${grandTotal.toLocaleString("en-IN")})`}
                </span>
              </button>

              <div className="flex items-center justify-center gap-2 text-[10px] text-content-secondary pt-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                <span>
                  {selectedPaymentMode === "razorpay_test"
                    ? "Official Razorpay Standard Modal • Sandbox Test Mode"
                    : "Zero-Setup Offline Sandbox Simulation Mode"}
                </span>
              </div>
            </div>
          </div>
        </form>
      </div>

      {/* DEV / TEST MODE SIMULATOR MODAL */}
      {showSimulatedModal && createdOrderData && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-surface rounded-2xl border border-border shadow-2xl max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div className="flex items-center gap-2 text-primary font-bold">
                <CreditCard className="w-5 h-5 text-accent-blue" />
                <span>Razorpay Checkout Simulator [Pre-Hardware Testing]</span>
              </div>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200">
                SANDBOX / SIMULATION
              </span>
            </div>
            <p className="text-xs text-content-secondary leading-relaxed">
              Order <strong className="text-content-primary">{createdOrderData.order.order_number}</strong> created with Simulated Order ID <code className="text-xs bg-slate-100 p-1 rounded font-mono">{createdOrderData.razorpayOrder.id}</code>. You can test each outcome safely below.
            </p>
            <div className="p-3 rounded-xl bg-[#FAFBFD] border border-border text-xs space-y-1">
              <div className="flex justify-between">
                <span className="text-content-secondary">Amount Payable:</span>
                <span className="font-bold text-content-primary">₹{createdOrderData.order.total_amount.toLocaleString("en-IN")}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-content-secondary">Fulfillment:</span>
                <span className="font-semibold text-content-primary">{createdOrderData.order.delivery_type === "pickup" ? "Studio Pickup (Free)" : "Standard Courier"}</span>
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-border">
              <button
                type="button"
                disabled={loading}
                onClick={handleSimulatedPayment}
                className="w-full py-2.5 px-4 rounded-xl bg-primary text-white text-xs font-semibold hover:bg-primary-hover shadow-soft transition-colors flex items-center justify-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>Simulate Successful Payment (Capture &amp; Confirm)</span>
              </button>

              <button
                type="button"
                disabled={loading}
                onClick={handleSimulatedFailure}
                className="w-full py-2 px-4 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 text-xs font-semibold hover:bg-rose-100 transition-colors flex items-center justify-center gap-2"
              >
                <AlertTriangle className="w-4 h-4 text-rose-600" />
                <span>Simulate Failed Payment (Card Declined - Retain Cart)</span>
              </button>

              <button
                type="button"
                disabled={loading}
                onClick={handleSimulatedCancellation}
                className="w-full py-2 px-4 rounded-xl border border-border text-xs font-semibold text-content-secondary hover:bg-slate-50 transition-colors flex items-center justify-center gap-2"
              >
                <XCircle className="w-4 h-4 text-slate-500" />
                <span>Simulate Customer Cancellation (Restore Stock &amp; Keep Cart)</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
