import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getAuthenticatedContext } from "@/lib/auth/guards";
import { createAdminClient } from "@/lib/supabase/admin";
import { createOxaPayInvoice, isOxaPayConfigured } from "@/lib/crypto/oxapay";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const ctx = await getAuthenticatedContext();
  if (!ctx.user || !ctx.profile) {
    return NextResponse.json(
      { ok: false, error: "UNAUTHORIZED" },
      { status: 401 }
    );
  }

  if (ctx.profile.is_banned) {
    return NextResponse.json(
      { ok: false, error: "ACCOUNT_RESTRICTED" },
      { status: 403 }
    );
  }

  if (!isOxaPayConfigured()) {
    return NextResponse.json(
      { ok: false, error: "OXAPAY_NOT_CONFIGURED" },
      { status: 503 }
    );
  }

  let body: { amountUsd?: unknown; userNote?: unknown } = {};
  try {
    body = (await request.json()) as { amountUsd?: unknown; userNote?: unknown };
  } catch {
    return NextResponse.json(
      { ok: false, error: "INVALID_REQUEST_BODY" },
      { status: 400 }
    );
  }

  const amountUsd = Number(body.amountUsd);
  if (!Number.isFinite(amountUsd) || amountUsd <= 0) {
    return NextResponse.json(
      { ok: false, error: "INVALID_AMOUNT" },
      { status: 400 }
    );
  }

  const admin = createAdminClient();
  const [{ data: method }, { data: settings }] = await Promise.all([
    admin.from("payment_methods").select("*").eq("id", "oxapay").maybeSingle(),
    admin.from("store_settings").select("usd_to_syp_rate").eq("id", 1).maybeSingle(),
  ]);

  if (!method || !method.is_enabled) {
    return NextResponse.json(
      { ok: false, error: "PAYMENT_METHOD_UNAVAILABLE" },
      { status: 400 }
    );
  }

  const minAmt = Number(method.min_deposit_usd ?? 2);
  const maxAmt = Number(method.max_deposit_usd ?? 10000);
  if (amountUsd < minAmt || amountUsd > maxAmt) {
    return NextResponse.json(
      {
        ok: false,
        error: "AMOUNT_OUT_OF_RANGE",
        min: minAmt,
        max: maxAmt,
      },
      { status: 400 }
    );
  }

  const rate = Number(settings?.usd_to_syp_rate ?? 15200);
  const feePct = Number(method.fee_percent ?? 0);
  const bonusPct = Number(method.bonus_percent ?? 0);
  const roundedAmount = Number(amountUsd.toFixed(4));
  const feeUsd = Number((roundedAmount * (feePct / 100)).toFixed(4));
  const bonusUsd = Number((roundedAmount * (bonusPct / 100)).toFixed(4));
  const netCreditUsd = Math.max(
    0.01,
    Number((roundedAmount - feeUsd + bonusUsd).toFixed(4))
  );

  const orderId = `oxa_${crypto.randomUUID().replace(/-/g, "").slice(0, 20)}`;
  const userNote = String(body.userNote || "").trim().slice(0, 160);

  const { data: pendingDep, error: insertErr } = await admin
    .from("deposits")
    .insert({
      user_id: ctx.user.id,
      payment_method: "oxapay",
      amount_usd: roundedAmount,
      fee_usd: feeUsd,
      bonus_usd: bonusUsd,
      net_credit_usd: netCreditUsd,
      exchange_rate_snapshot: rate,
      transaction_ref: orderId,
      receipt_path: "",
      user_note: userNote,
      status: "pending",
      verification_source: "oxapay_pending",
    })
    .select("id, deposit_code, transaction_ref")
    .single();

  if (insertErr || !pendingDep) {
    return NextResponse.json(
      { ok: false, error: insertErr?.message || "FAILED_TO_CREATE_DEPOSIT" },
      { status: 500 }
    );
  }

  const baseUrl = (
    process.env.NEXT_PUBLIC_SITE_URL || "https://adren-store-ui.vercel.app"
  ).replace(/\/+$/, "");

  const invoice = await createOxaPayInvoice({
    amountUsd: roundedAmount,
    orderId,
    email: ctx.profile.email,
    description: `ADREN STORE #${pendingDep.deposit_code}`,
    callbackUrl: `${baseUrl}/api/webhooks/oxapay`,
    returnUrl: `${baseUrl}/wallet?deposit=success&track=${encodeURIComponent(orderId)}`,
  });

  if (!invoice.ok) {
    // Remove uninitialized pending deposit row cleanly so failed gateway init doesn't leave orphans
    await admin.from("deposits").delete().eq("id", pendingDep.id);
    return NextResponse.json(
      { ok: false, error: invoice.error },
      { status: 502 }
    );
  }

  await admin
    .from("deposits")
    .update({
      external_reference: invoice.trackId,
      onchain_payload: {
        orderId,
        trackId: invoice.trackId,
        paymentUrl: invoice.paymentUrl,
      },
    })
    .eq("id", pendingDep.id);

  return NextResponse.json({
    ok: true,
    depositCode: pendingDep.deposit_code,
    trackId: invoice.trackId,
    paymentUrl: invoice.paymentUrl,
  });
}
