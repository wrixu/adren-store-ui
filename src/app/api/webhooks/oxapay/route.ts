import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { verifyOxaPayHmac } from "@/lib/crypto/oxapay";
import { notifyAdminAutoDeposit } from "@/lib/telegram";

export const runtime = "nodejs";

export async function POST(request: Request) {
  let rawBody = "";
  try {
    rawBody = await request.text();
  } catch {
    return new Response("Invalid body", { status: 400 });
  }

  const hmacHeader = request.headers.get("hmac");
  if (!verifyOxaPayHmac(rawBody, hmacHeader)) {
    return new Response("Invalid signature", { status: 401 });
  }

  let payload: Record<string, unknown>;
  try {
    payload = JSON.parse(rawBody) as Record<string, unknown>;
  } catch {
    return new Response("Invalid JSON", { status: 400 });
  }

  const status = String(payload.status || "").trim().toLowerCase();
  const trackId = String(payload.track_id || payload.trackId || "").trim();
  const orderId = String(payload.order_id || payload.orderId || "")
    .trim()
    .toLowerCase();

  const admin = createAdminClient();

  // Locate matching deposit row created when the user launched checkout
  let existingDep: {
    id: string;
    user_id: string;
    transaction_ref: string;
    status: string;
  } | null = null;

  if (trackId) {
    const { data } = await admin
      .from("deposits")
      .select("id, user_id, transaction_ref, status")
      .eq("payment_method", "oxapay")
      .eq("external_reference", trackId)
      .maybeSingle();
    if (data) existingDep = data;
  }

  if (!existingDep && orderId) {
    const { data } = await admin
      .from("deposits")
      .select("id, user_id, transaction_ref, status")
      .eq("payment_method", "oxapay")
      .eq("transaction_ref", orderId)
      .maybeSingle();
    if (data) existingDep = data;
  }

  // Intermediate states (Paying / Confirming) acknowledge 200 ok cleanly
  if (status !== "paid") {
    if (
      existingDep &&
      existingDep.status === "pending" &&
      (status === "expired" || status === "failed")
    ) {
      await admin
        .from("deposits")
        .update({
          status: "rejected",
          rejection_reason: `OxaPay status: ${String(payload.status || status)}`,
          onchain_payload: payload,
          reviewed_at: new Date().toISOString(),
        })
        .eq("id", existingDep.id)
        .eq("status", "pending");
      revalidatePath("/wallet");
      revalidatePath("/admin");
    }
    return new Response("ok", { status: 200 });
  }

  if (!existingDep) {
    console.error("OxaPay Paid webhook received for unmatched track/order:", {
      trackId,
      orderId,
    });
    return new Response("ok", { status: 200 });
  }

  const currency = String(payload.currency || "USD").trim().toUpperCase();
  const baseAmountUsd = Number(payload.amount || 0);
  if (currency !== "USD" || !Number.isFinite(baseAmountUsd) || baseAmountUsd <= 0) {
    console.error("OxaPay Paid webhook invalid currency/amount:", {
      trackId,
      currency,
      amount: payload.amount,
    });
    return new Response("ok", { status: 200 });
  }

  // Respect actual sent crypto ratio if OxaPay settled underpaid tolerance
  const requestedValue = Number(payload.value || 0);
  const sentValue = Number(payload.sent_value || 0);
  const settledAmountUsd =
    requestedValue > 0 && sentValue > 0 && sentValue < requestedValue
      ? Number((baseAmountUsd * (sentValue / requestedValue)).toFixed(4))
      : Number(baseAmountUsd.toFixed(4));

  const { data: creditResult, error: rpcErr } = await admin.rpc(
    "system_auto_credit_deposit",
    {
      p_user_id: existingDep.user_id,
      p_payment_method: "oxapay",
      p_amount_usd: settledAmountUsd,
      p_transaction_ref: existingDep.transaction_ref,
      p_verification_source: "oxapay_webhook",
      p_external_reference: trackId || null,
      p_onchain_payload: payload,
      p_user_note: "",
      p_existing_deposit_id: existingDep.id,
    }
  );

  if (rpcErr) {
    console.error("OxaPay system_auto_credit_deposit error:", rpcErr.message);
    return new Response("Error", { status: 500 });
  }

  const resObj = creditResult as {
    already_credited?: boolean;
    deposit?: {
      id?: string;
      deposit_code?: string;
      amount_usd?: number;
      net_credit_usd?: number;
      transaction_ref?: string;
    };
  } | null;

  if (resObj && !resObj.already_credited && resObj.deposit) {
    const { data: buyer } = await admin
      .from("profiles")
      .select("email")
      .eq("id", existingDep.user_id)
      .maybeSingle();

    const payCurrency = String(payload.pay_currency || payload.payCurrency || "").trim();
    const txHash = String(payload.txID || payload.txid || trackId || existingDep.transaction_ref);

    const tgRef = await notifyAdminAutoDeposit({
      depositCode: resObj.deposit.deposit_code || orderId,
      userEmail: buyer?.email || "unknown",
      method: "oxapay",
      methodLabel: payCurrency ? `OxaPay (${payCurrency})` : "OxaPay",
      amountUsd: Number(resObj.deposit.amount_usd ?? settledAmountUsd),
      netCreditUsd: Number(resObj.deposit.net_credit_usd ?? settledAmountUsd),
      transactionRef: txHash,
      verificationLabel: "تلقائي عبر OxaPay 24/7",
    });

    if (tgRef && resObj.deposit.id) {
      await admin
        .from("deposits")
        .update({
          telegram_chat_id: tgRef.chatId,
          telegram_thread_id: tgRef.threadId,
          telegram_message_id: tgRef.messageId,
        })
        .eq("id", resObj.deposit.id);
    }

    revalidatePath("/wallet");
    revalidatePath("/admin");
  }

  return new Response("ok", { status: 200 });
}
