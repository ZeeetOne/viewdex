import { createHash, timingSafeEqual } from "node:crypto";

// Midtrans Snap (redirect flow). Server-only: uses the server key.
const isProduction = process.env.MIDTRANS_IS_PRODUCTION === "true";
const SNAP_URL = isProduction
  ? "https://app.midtrans.com/snap/v1/transactions"
  : "https://app.sandbox.midtrans.com/snap/v1/transactions";
const API_BASE = isProduction
  ? "https://api.midtrans.com"
  : "https://api.sandbox.midtrans.com";

export const PREMIUM_PRICE_IDR = 11111;
export const PREMIUM_DAYS = 30;

function serverKey(): string {
  const key = process.env.MIDTRANS_SERVER_KEY;
  if (!key) throw new Error("MIDTRANS_SERVER_KEY is not set");
  return key;
}

// Midtrans signs notifications with the Signature Secret Key, a separate key
// from the server keys used for API auth
function signatureKey(): string {
  const key = process.env.MIDTRANS_SIGNATURE_KEY;
  if (!key) throw new Error("MIDTRANS_SIGNATURE_KEY is not set");
  return key;
}

function authHeader(): string {
  return `Basic ${Buffer.from(`${serverKey()}:`).toString("base64")}`;
}

// Order ids carry the user id, so a paid order can be matched to its user
// without storing pending orders. Only our server creates orders (with our
// key), and every order is re-checked with Midtrans before it counts.
// Max length is 50: "vdx-" (4) + uuid (36) + "-" (1) + base36 time (<= 9).
export function createOrderId(userId: string): string {
  return `vdx-${userId}-${Date.now().toString(36)}`;
}

const ORDER_ID_PATTERN =
  /^vdx-([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})-[0-9a-z]+$/;

export function userIdFromOrderId(orderId: string): string | null {
  return ORDER_ID_PATTERN.exec(orderId)?.[1] ?? null;
}

export async function createSnapTransaction(params: {
  orderId: string;
  email: string;
  username: string;
  finishUrl: string;
}): Promise<{ redirectUrl: string }> {
  const response = await fetch(SNAP_URL, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      Authorization: authHeader(),
    },
    body: JSON.stringify({
      transaction_details: {
        order_id: params.orderId,
        gross_amount: PREMIUM_PRICE_IDR,
      },
      item_details: [
        {
          id: "premium-30d",
          price: PREMIUM_PRICE_IDR,
          quantity: 1,
          name: `Viewdex Premium ${PREMIUM_DAYS} hari`,
        },
      ],
      customer_details: {
        first_name: params.username,
        email: params.email,
      },
      // QRIS and GoPay only: flat-fee methods like bank VA cost too much at
      // this price
      enabled_payments: ["other_qris", "gopay"],
      expiry: { unit: "minutes", duration: 30 },
      callbacks: { finish: params.finishUrl },
    }),
  });

  if (!response.ok) {
    throw new Error(`Midtrans Snap error ${response.status}`);
  }

  const data = (await response.json()) as { redirect_url?: string };
  if (!data.redirect_url) {
    throw new Error("Midtrans Snap response has no redirect_url");
  }
  return { redirectUrl: data.redirect_url };
}

export interface MidtransStatus {
  order_id: string;
  status_code: string;
  transaction_status: string;
  fraud_status?: string;
  gross_amount: string;
  currency?: string;
  payment_type?: string;
  transaction_id?: string;
  transaction_time?: string;
  settlement_time?: string;
  signature_key?: string;
}

// Midtrans signs notifications with
// SHA512(order_id + status_code + gross_amount + signature secret key)
export function isValidSignature(body: {
  order_id?: unknown;
  status_code?: unknown;
  gross_amount?: unknown;
  signature_key?: unknown;
}): boolean {
  const { order_id, status_code, gross_amount, signature_key } = body;
  if (
    typeof order_id !== "string" ||
    typeof status_code !== "string" ||
    typeof gross_amount !== "string" ||
    typeof signature_key !== "string"
  ) {
    return false;
  }

  const expected = createHash("sha512")
    .update(order_id + status_code + gross_amount + signatureKey())
    .digest("hex");

  const a = Buffer.from(expected);
  const b = Buffer.from(signature_key);
  return a.length === b.length && timingSafeEqual(a, b);
}

// The current status straight from Midtrans; null if the order is unknown
export async function getTransactionStatus(
  orderId: string
): Promise<MidtransStatus | null> {
  const response = await fetch(
    `${API_BASE}/v2/${encodeURIComponent(orderId)}/status`,
    {
      headers: { Accept: "application/json", Authorization: authHeader() },
      cache: "no-store",
    }
  );
  // Unknown orders come back as HTTP 200 with status_code "404" (sandbox),
  // but accept a plain HTTP 404 as well
  if (response.status === 404) return null;
  if (!response.ok) {
    throw new Error(`Midtrans status error ${response.status}`);
  }

  const data = (await response.json()) as MidtransStatus;
  if (data.status_code === "404") return null;
  return data;
}

export function isPaid(status: MidtransStatus): boolean {
  return (
    status.transaction_status === "settlement" ||
    (status.transaction_status === "capture" && status.fraud_status === "accept")
  );
}
