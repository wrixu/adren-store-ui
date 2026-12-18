if (typeof window !== "undefined") {
  throw new Error("oxapay.ts must only run on the server");
}

import crypto from "node:crypto";

const OXAPAY_API_BASE = "https://api.oxapay.com/v1";
const OXAPAY_TIMEOUT_MS = 8000;

export function getOxaPayMerchantApiKey(): string {
  return (process.env.OXAPAY_MERCHANT_API_KEY || "").trim();
}

export function isOxaPayConfigured(): boolean {
  return getOxaPayMerchantApiKey().length > 0;
}

export interface CreateOxaPayInvoiceInput {
  amountUsd: number;
  orderId: string;
  email?: string;
  description?: string;
  callbackUrl: string;
  returnUrl: string;
}

export type CreateOxaPayInvoiceResult =
  | { ok: true; trackId: string; paymentUrl: string }
  | { ok: false; error: string };

export async function createOxaPayInvoice(
  input: CreateOxaPayInvoiceInput
): Promise<CreateOxaPayInvoiceResult> {
  const apiKey = getOxaPayMerchantApiKey();
  if (!apiKey) {
    return { ok: false, error: "OXAPAY_NOT_CONFIGURED" };
  }

  try {
    const res = await fetch(`${OXAPAY_API_BASE}/payment/invoice`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        merchant_api_key: apiKey,
      },
      body: JSON.stringify({
        amount: Number(input.amountUsd.toFixed(2)),
        currency: "USD",
        order_id: input.orderId,
        lifetime: 60,
        fee_paid_by_payer: 0,
        under_paid_coverage: 0,
        callback_url: input.callbackUrl,
        return_url: input.returnUrl,
        description: input.description || `ADREN STORE Wallet ${input.orderId}`,
        email: input.email || undefined,
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(OXAPAY_TIMEOUT_MS),
    });

    const json = (await res.json().catch(() => null)) as {
      status?: number;
      result?: number;
      message?: string;
      data?: {
        track_id?: string | number;
        payment_url?: string;
      };
    } | null;

    const trackId =
      json?.data?.track_id !== undefined ? String(json.data.track_id) : "";
    const paymentUrl = json?.data?.payment_url || "";

    if (!res.ok || !trackId || !paymentUrl) {
      return {
        ok: false,
        error: json?.message || `OxaPay HTTP ${res.status}`,
      };
    }

    return { ok: true, trackId, paymentUrl };
  } catch (err) {
    return {
      ok: false,
      error: (err as Error)?.message || "OxaPay request failed",
    };
  }
}

export function verifyOxaPayHmac(
  rawBody: string,
  hmacHeader: string | null
): boolean {
  const apiKey = getOxaPayMerchantApiKey();
  if (!apiKey || !hmacHeader) return false;

  const incoming = hmacHeader.trim().toLowerCase();
  if (!/^[a-f0-9]{128}$/.test(incoming)) return false;

  const expected = crypto
    .createHmac("sha512", apiKey)
    .update(rawBody, "utf8")
    .digest("hex")
    .toLowerCase();

  const a = Buffer.from(incoming, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length) return false;

  return crypto.timingSafeEqual(a, b);
}
