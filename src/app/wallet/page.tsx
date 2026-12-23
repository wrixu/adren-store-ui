import { Suspense } from "react";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { requireCustomerPage } from "@/lib/auth/guards";
import { isOxaPayConfigured } from "@/lib/crypto/oxapay";
import { WalletClient } from "@/components/wallet/WalletClient";
import type {
  DepositRecord,
  PaymentMethodRecord,
  WalletTransactionRecord,
} from "@/types/store";

export default async function WalletPage() {
  const ctx = await requireCustomerPage("/wallet");
  const supabase = await createServerSupabaseClient();

  const [methodsRes, depositsRes, txRes] = await Promise.all([
    supabase
      .from("payment_methods")
      .select("*")
      .eq("is_enabled", true)
      .order("sort_order", { ascending: true }),
    supabase
      .from("deposits")
      .select("*")
      .eq("user_id", ctx.user!.id)
      .order("created_at", { ascending: false })
      .limit(25),
    supabase
      .from("wallet_transactions")
      .select("*")
      .eq("user_id", ctx.user!.id)
      .order("created_at", { ascending: false })
      .limit(40),
  ]);

  const paymentMethods: PaymentMethodRecord[] = (methodsRes.data ?? [])
    .map((m) => ({
      id: m.id,
      name_ar: m.name_ar,
      name_en: m.name_en,
      instructions_ar: m.instructions_ar ?? "",
      instructions_en: m.instructions_en ?? "",
      account_address: m.account_address ?? "",
      account_label_ar: m.account_label_ar ?? "",
      account_label_en: m.account_label_en ?? "",
      fee_percent: Number(m.fee_percent ?? 0),
      bonus_percent: Number(m.bonus_percent ?? 0),
      min_deposit_usd: Number(m.min_deposit_usd ?? 1),
      max_deposit_usd: Number(m.max_deposit_usd ?? 5000),
      mode: m.mode,
      is_enabled: Boolean(m.is_enabled),
      sort_order: Number(m.sort_order ?? 0),
    }))
    .filter((m) => m.id === "oxapay" || m.account_address.trim().length > 0)
    .sort((a, b) => {
      if (a.mode !== b.mode) return a.mode === "auto" ? -1 : 1;
      return a.sort_order - b.sort_order;
    });

  const deposits: DepositRecord[] = (depositsRes.data ?? []).map((d) => ({
    id: d.id,
    deposit_code: d.deposit_code,
    user_id: d.user_id,
    payment_method: d.payment_method,
    amount_usd: Number(d.amount_usd),
    fee_usd: Number(d.fee_usd ?? 0),
    bonus_usd: Number(d.bonus_usd ?? 0),
    net_credit_usd: Number(d.net_credit_usd),
    exchange_rate_snapshot: Number(d.exchange_rate_snapshot),
    transaction_ref: d.transaction_ref,
    receipt_path: d.receipt_path ?? "",
    user_note: d.user_note ?? "",
    status: d.status,
    verification_source: d.verification_source ?? "manual",
    external_reference: d.external_reference ?? null,
    admin_note: d.admin_note ?? "",
    rejection_reason: d.rejection_reason ?? "",
    created_at: d.created_at,
    reviewed_at: d.reviewed_at ?? null,
  }));

  const transactions: WalletTransactionRecord[] = (txRes.data ?? []).map(
    (t) => ({
      id: t.id,
      tx_code: t.tx_code,
      user_id: t.user_id,
      type: t.type,
      amount_usd: Number(t.amount_usd),
      balance_before: Number(t.balance_before),
      balance_after: Number(t.balance_after),
      reference_type: t.reference_type,
      reference_id: t.reference_id,
      title_ar: t.title_ar,
      title_en: t.title_en,
      note: t.note ?? "",
      created_at: t.created_at,
    })
  );

  return (
    <Suspense fallback={null}>
      <WalletClient
        paymentMethods={paymentMethods}
        deposits={deposits}
        transactions={transactions}
        oxapayConfigured={isOxaPayConfigured()}
      />
    </Suspense>
  );
}
