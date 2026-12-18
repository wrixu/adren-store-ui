import Link from "next/link";
import { notFound } from "next/navigation";
import { cookies } from "next/headers";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Headphones,
  Loader2,
  RefreshCw,
  XCircle,
} from "lucide-react";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { requireCustomerPage } from "@/lib/auth/guards";
import { StoreShell } from "@/components/layout/StoreShell";
import { VoucherKeyStub } from "@/components/v4/VoucherKeyStub";
import type { Lang } from "@/types/store";

export default async function OrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const ctx = await requireCustomerPage(`/orders/${id}`);
  const supabase = await createServerSupabaseClient();
  const cookieStore = await cookies();
  const lang: Lang = cookieStore.get("adren_lang")?.value === "en" ? "en" : "ar";
  const isAr = lang === "ar";

  const SAFE_ORDER_COLUMNS =
    "id, order_number, user_id, product_id, package_id, quantity, product_name_ar, product_name_en, package_label_ar, package_label_en, delivery_type, unit_price_usd, total_price_usd, exchange_rate_snapshot, vip_tier_snapshot, target_inputs, status, delivery_note, rejection_reason, refunded_at, processed_at, created_at";

  const { data: order } = await supabase
    .from("orders")
    .select(SAFE_ORDER_COLUMNS)
    .eq("id", id)
    .eq("user_id", ctx.user!.id)
    .maybeSingle();

  if (!order) {
    notFound();
  }

  const { data: codes } = await supabase
    .from("digital_codes")
    .select("id, code")
    .eq("claimed_order_id", order.id)
    .eq("claimed_by", ctx.user!.id)
    .eq("status", "claimed");

  const BackIcon = isAr ? ArrowRight : ArrowLeft;
  const targets = Object.entries(
    (order.target_inputs as Record<string, string>) || {}
  );

  return (
    <StoreShell>
      <div className="max-w-2xl mx-auto space-y-4">
        <Link
          href="/orders"
          className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white transition-colors"
        >
          <BackIcon className="w-3.5 h-3.5" />
          <span>{isAr ? "العودة لسجل الطلبات" : "Back to Orders"}</span>
        </Link>

        <div className="rounded-2xl border border-white/[0.09] bg-[#0B0B0F] p-5 sm:p-6 space-y-5">
          <div className="flex items-start justify-between gap-3 border-b border-white/[0.08] pb-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span dir="ltr" className="font-mono text-xs text-zinc-400">
                  #{order.order_number}
                </span>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium border ${
                    order.status === "completed"
                      ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                      : order.status === "rejected"
                      ? "bg-rose-500/10 text-rose-400 border-rose-500/25"
                      : "bg-white/[0.06] text-zinc-200 border-white/15"
                  }`}
                >
                  {order.status === "completed" ? (
                    <CheckCircle2 className="w-3 h-3" />
                  ) : order.status === "rejected" ? (
                    <XCircle className="w-3 h-3" />
                  ) : order.status === "processing" ? (
                    <Loader2 className="w-3 h-3" />
                  ) : (
                    <Clock className="w-3 h-3" />
                  )}
                  <span>{order.status.toUpperCase()}</span>
                </span>
              </div>
              <h1 className="text-lg font-bold text-white">
                {isAr ? order.product_name_ar : order.product_name_en}
              </h1>
              <p className="text-xs text-zinc-400">
                {isAr ? order.package_label_ar : order.package_label_en}
              </p>
            </div>

            <div className="text-end shrink-0">
              <span className="block font-display text-xl font-bold text-emerald-400 tabular-nums">
                ${Number(order.total_price_usd).toFixed(2)}
              </span>
              <span className="text-[11px] text-zinc-400 tabular-nums" dir="ltr">
                {Math.round(
                  Number(order.total_price_usd) *
                    Number(order.exchange_rate_snapshot)
                ).toLocaleString("en-US")}{" "}
                SYP
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
            <div className="rounded-xl border border-white/[0.07] bg-[#050507] p-3">
              <span className="block text-[10px] text-zinc-500">
                {isAr ? "سعر الصرف وقت الطلب" : "Rate Snapshot"}
              </span>
              <span dir="ltr" className="font-mono font-semibold mt-0.5 block">
                1$ ={" "}
                {Math.round(Number(order.exchange_rate_snapshot)).toLocaleString(
                  "en-US"
                )}
              </span>
            </div>
            <div className="rounded-xl border border-white/[0.07] bg-[#050507] p-3">
              <span className="block text-[10px] text-zinc-500">
                {isAr ? "فئة العضوية" : "VIP Snapshot"}
              </span>
              <span className="font-semibold mt-0.5 block">
                {order.vip_tier_snapshot}
              </span>
            </div>
            <div className="rounded-xl border border-white/[0.07] bg-[#050507] p-3 col-span-2 sm:col-span-1">
              <span className="block text-[10px] text-zinc-500">
                {isAr ? "تاريخ الطلب" : "Created At"}
              </span>
              <span className="font-mono text-[11px] mt-0.5 block" dir="ltr">
                {new Date(order.created_at).toLocaleString("en-US")}
              </span>
            </div>
          </div>

          {targets.length > 0 && (
            <div className="rounded-xl border border-white/[0.08] bg-[#050507] p-4 space-y-1.5">
              <p className="text-[11px] font-semibold text-zinc-400">
                {isAr ? "بيانات الشحن المدخلة" : "Fulfillment Inputs"}
              </p>
              {targets.map(([k, v]) => (
                <div
                  key={k}
                  className="flex items-center justify-between text-xs"
                >
                  <span className="text-zinc-400">{k}</span>
                  <code dir="ltr" className="font-mono text-white">
                    {v}
                  </code>
                </div>
              ))}
            </div>
          )}

          {order.delivery_note && (
            <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-4 text-xs text-emerald-300">
              <strong className="block mb-1">
                {isAr ? "ملاحظة الإدارة للتنفيذ:" : "Fulfillment Note:"}
              </strong>
              {order.delivery_note}
            </div>
          )}

          {order.status === "rejected" && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 flex items-start gap-2.5 text-xs text-rose-200">
              <RefreshCw className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-bold text-white">
                  {isAr
                    ? "تم استرداد المبلغ تلقائياً إلى محفظتك"
                    : "Automatically Refunded to Wallet"}
                </p>
                {order.rejection_reason && (
                  <p>{order.rejection_reason}</p>
                )}
              </div>
            </div>
          )}

          {codes && codes.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-zinc-300">
                {isAr ? "الأكواد الرقمية المسلمة" : "Delivered Digital Keys"}
              </p>
              {codes.map((c) => (
                <VoucherKeyStub key={c.id} code={c.code} lang={lang} />
              ))}
            </div>
          )}

          <div className="pt-3 border-t border-white/[0.08] flex justify-end">
            <Link
              href={`/support?order=${order.id}`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.05] hover:bg-white/10 px-3.5 py-2 text-xs font-semibold text-white transition-colors"
            >
              <Headphones className="w-3.5 h-3.5 text-emerald-400" />
              <span>
                {isAr
                  ? "فتح تذكرة دعم بخصوص هذا الطلب"
                  : "Open Support Ticket for this Order"}
              </span>
            </Link>
          </div>
        </div>
      </div>
    </StoreShell>
  );
}
