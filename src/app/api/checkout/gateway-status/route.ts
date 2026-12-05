import { NextResponse } from "next/server";
import { getRazorpayConfig } from "@/lib/razorpay";

export async function GET() {
  const config = getRazorpayConfig();

  return NextResponse.json({
    success: true,
    mode: config.mode,
    isTestConfigured: config.isTestMode,
    isLiveBlocked: config.isLiveKey,
    keyId: config.isTestMode ? config.keyId : null,
    webhookConfigured: Boolean(config.webhookSecret),
    setupRequired: !config.isTestMode,
    instructions: {
      step1: "Log in to your Razorpay Dashboard (https://dashboard.razorpay.com).",
      step2: "Toggle the environment switch at the top left to 'Test Mode'.",
      step3: "Navigate to Account & Settings > API Keys and click 'Generate Test Key'.",
      step4: "Copy your Key ID (starts with rzp_test_) and Key Secret.",
      step5: "Create or edit .env.local in your project root with:\nRAZORPAY_KEY_ID=\"rzp_test_xxxxxx\"\nNEXT_PUBLIC_RAZORPAY_KEY_ID=\"rzp_test_xxxxxx\"\nRAZORPAY_KEY_SECRET=\"xxxxxx\"\nRAZORPAY_WEBHOOK_SECRET=\"xxxxxx\"",
      step6: "Restart the Next.js development server to activate real Razorpay Test Mode.",
    },
    testInstruments: {
      upi: "success@razorpay",
      cards: [
        {
          type: "Visa / Mastercard Test Card",
          number: "4111 1111 1111 1111",
          expiry: "12/28",
          cvv: "123",
          otp: "123456",
          outcome: "Always Succeeds",
        },
        {
          type: "Declined Test Card",
          number: "4000 0000 0000 0002",
          expiry: "12/28",
          cvv: "123",
          outcome: "Declined by issuing bank",
        },
      ],
    },
  });
}
