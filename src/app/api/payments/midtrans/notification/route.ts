import { NextResponse } from "next/server";
import { isValidSignature } from "@/lib/midtrans";
import { applyPremiumPayment } from "@/lib/payments";

// Midtrans HTTP notification. Public: authenticity comes from the signature,
// and the payment status is then re-read from the Midtrans API.
export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (!isValidSignature(body)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  try {
    const outcome = await applyPremiumPayment(body.order_id as string);
    // 200 for every handled outcome, so Midtrans stops retrying
    return NextResponse.json({ ok: true, result: outcome.result });
  } catch (error) {
    // 503 rather than 500: Midtrans retries a 503 up to four times over a
    // few hours, a 500 only once. An admin can also re-check the order.
    console.error("Midtrans notification error:", error);
    return NextResponse.json({ error: "Processing failed" }, { status: 503 });
  }
}
