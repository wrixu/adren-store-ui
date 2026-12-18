"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Loader2,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Wallet,
  XCircle,
  Zap,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import {
  adminAdjustUserBalanceAction,
  adminApproveDepositAction,
  adminRejectDepositAction,
  adminSyncSupplierOrderAction,
  adminUpdateOrderStatusAction,
  adminUpdatePaymentMethodAction,
  adminUpdateStoreSettingsAction,
} from "@/lib/actions/admin";
import { getReceiptSignedUrlAction } from "@/lib/actions/store";
import type { AdminDepositItem, AdminOrderItem, AdminUserItem } from "@/lib/data/admin";
import type { PaymentMethodRecord, StoreSettings } from "@/types/store";

export function AdminOrdersTab({ orders }: { orders: AdminOrderItem[] }) {
  const router = useRouter();
  const { lang, showToast } = useStore();
  const isAr = lang === "ar";

  const [filter, setFilter] = useState<string>("pending");
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [syncingId, setSyncingId] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleSyncSupplier = async (orderId: string) => {
    setSyncingId(orderId);
    try {
      const res = await adminSyncSupplierOrderAction(orderId, lang);
      if (!res.ok) {
        showToast(res.error, "error");
        return;
      }
      router.refresh();
      showToast(
        isAr
          ? `تمت مزامنة حالة المورد (${res.supplierStatus || res.status})`
          : `Supplier status synced (${res.supplierStatus || res.status})`
      );
    } finally {
      setSyncingId(null);
    }
  };

  const visible = orders.filter((o) =>
    filter === "all" ? true : o.status === filter
  );

  const copyText = async (key: string, val: string) => {
    try {
      await navigator.clipboard.writeText(val);
    } catch {
      // ignore
    }
    setCopiedKey(key);
    showToast(isAr ? "تم النسخ" : "Copied");
    setTimeout(() => setCopiedKey(null), 1500);
  };

  const handleTransition = async (
    orderId: string,
    status: "processing" | "completed" | "rejected"
  ) => {
    setBusyId(orderId);
    try {
      const res = await adminUpdateOrderStatusAction(
        orderId,
        status,
        notes[orderId] || "",
        lang
      );
      if (!res.ok) {
        showToast(res.error, "error");
        return;
      }
      router.refresh();
      showToast(
        status === "rejected"
          ? isAr
            ? "تم رفض الطلب ورد المبلغ تلقائياً للمحفظة"
            : "Order rejected and wallet automatically refunded"
          : isAr
          ? "تم تحديث حالة الطلب"
          : "Order status updated"
      );
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1.5">
        {["pending", "processing", "completed", "rejected", "all"].map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setFilter(st)}
            className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
              filter === st
                ? "border-white bg-white text-[#050507] font-bold"
                : "border-white/10 bg-[#0B0B0F] text-zinc-300"
            }`}
          >
            {st.toUpperCase()}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {visible.length === 0 ? (
          <div className="rounded-2xl border border-white/[0.08] bg-[#0B0B0F] p-8 text-center text-xs text-zinc-400">
            {isAr ? "لا توجد طلبات في هذه الحالة." : "No orders match this status."}
          </div>
        ) : (
          visible.map((order) => {
            const targetEntries = Object.entries(order.target_inputs || {});
            const isActionable =
              order.status === "pending" || order.status === "processing";

            return (
              <div
                key={order.id}
                className="rounded-2xl border border-white/[0.09] bg-[#0B0B0F] p-4 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span dir="ltr" className="font-mono text-xs font-bold text-white">
                        #{order.order_number}
                      </span>
                      <span className="text-[11px] text-zinc-400" dir="ltr">
                        {order.user_email}
                      </span>
                      <span className="rounded-full border border-white/12 px-2 py-0.5 text-[10px] text-zinc-300">
                        {order.status}
                      </span>
                      {order.supplier_provider && (
                        <span
                          dir="ltr"
                          className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-mono text-emerald-300"
                        >
                          {order.supplier_provider}
                          {order.supplier_order_id ? ` #${order.supplier_order_id.slice(0, 8)}` : ""}
                          {order.supplier_status ? ` · ${order.supplier_status}` : ""}
                        </span>
                      )}
                    </div>
                    <p className="text-sm font-semibold text-white">
                      {isAr ? order.product_name_ar : order.product_name_en} —{" "}
                      <span className="text-emerald-400">
                        {isAr ? order.package_label_ar : order.package_label_en}
                      </span>
                    </p>
                  </div>

                  <div className="text-end tabular-nums">
                    <span className="block text-sm font-bold text-white">
                      ${order.total_price_usd.toFixed(2)}
                    </span>
                    <span className="text-[11px] text-emerald-400">
                      {isAr ? "الربح:" : "Net:"} $
                      {(order.total_price_usd - order.total_cost_usd).toFixed(2)}
                    </span>
                    {order.supplier_cost_usd !== null && (
                      <span className="block text-[10px] font-mono text-zinc-400">
                        {isAr ? "تكلفة المورد:" : "Supplier:"} $
                        {order.supplier_cost_usd.toFixed(4)}
                      </span>
                    )}
                  </div>
                </div>

                {targetEntries.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {targetEntries.map(([k, v]) => (
                      <button
                        key={k}
                        type="button"
                        onClick={() => copyText(`${order.id}-${k}`, v)}
                        className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-mono text-emerald-200 inline-flex items-center gap-2 hover:bg-emerald-500/20"
                      >
                        <span>
                          {k}: {v}
                        </span>
                        {copiedKey === `${order.id}-${k}` ? (
                          <Check className="w-3 h-3" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                      </button>
                    ))}
                  </div>
                )}

                {isActionable && (
                  <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-white/[0.07]">
                    <input
                      type="text"
                      value={notes[order.id] || ""}
                      onChange={(e) =>
                        setNotes((prev) => ({
                          ...prev,
                          [order.id]: e.target.value,
                        }))
                      }
                      placeholder={
                        isAr
                          ? "ملاحظة التسليم أو سبب الرفض (إلزامي عند الرفض)"
                          : "Delivery note or rejection reason (required to reject)"
                      }
                      className="flex-1 rounded-xl border border-white/10 bg-[#050507] px-3 py-2 text-xs text-white"
                    />
                    <div className="flex flex-wrap gap-1.5 shrink-0">
                      {order.supplier_order_id && isActionable && (
                        <button
                          type="button"
                          disabled={syncingId === order.id || busyId === order.id}
                          onClick={() => void handleSyncSupplier(order.id)}
                          className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-200 px-3 py-2 text-xs font-semibold inline-flex items-center gap-1.5"
                        >
                          <RefreshCw
                            className={`w-3.5 h-3.5 ${
                              syncingId === order.id ? "animate-spin" : ""
                            }`}
                          />
                          <span>
                            {isAr ? "تحديث حالة المورد" : "Sync Status"}
                          </span>
                        </button>
                      )}
                      {order.status === "pending" && (
                        <button
                          type="button"
                          disabled={busyId === order.id}
                          onClick={() => handleTransition(order.id, "processing")}
                          className="rounded-xl border border-white/14 bg-white/[0.06] hover:bg-white/12 px-3 py-2 text-xs font-semibold"
                        >
                          {isAr ? "قيد التنفيذ" : "Processing"}
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={busyId === order.id}
                        onClick={() => handleTransition(order.id, "completed")}
                        className="rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#050507] px-3 py-2 text-xs font-bold inline-flex items-center gap-1"
                      >
                        {busyId === order.id && (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        )}
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{isAr ? "إتمام" : "Complete"}</span>
                      </button>
                      <button
                        type="button"
                        disabled={busyId === order.id}
                        onClick={() => handleTransition(order.id, "rejected")}
                        className="rounded-xl border border-rose-500/35 bg-rose-500/15 hover:bg-rose-500/25 text-rose-200 px-3 py-2 text-xs font-semibold inline-flex items-center gap-1"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>{isAr ? "رفض + استرداد" : "Reject & Refund"}</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

export function AdminFinanceTab({
  deposits,
  paymentMethods,
  settings,
  users,
  oxapayConfigured,
}: {
  deposits: AdminDepositItem[];
  paymentMethods: PaymentMethodRecord[];
  settings: StoreSettings;
  users: AdminUserItem[];
  oxapayConfigured: boolean;
}) {
  const router = useRouter();
  const { lang, showToast } = useStore();
  const isAr = lang === "ar";

  const [depNotes, setDepNotes] = useState<Record<string, string>>({});
  const [busyDepId, setBusyDepId] = useState<string | null>(null);

  const [rateInput, setRateInput] = useState(String(settings.usd_to_syp_rate));
  const [savingRate, setSavingRate] = useState(false);

  const [adjUserId, setAdjUserId] = useState(users[0]?.id || "");
  const [adjAmount, setAdjAmount] = useState("");
  const [adjReason, setAdjReason] = useState("");
  const [savingAdj, setSavingAdj] = useState(false);

  const [methodEdits, setMethodEdits] = useState<
    Record<string, PaymentMethodRecord>
  >(() => Object.fromEntries(paymentMethods.map((m) => [m.id, { ...m }])));
  const [savingMethodId, setSavingMethodId] = useState<string | null>(null);

  const handlePreviewReceipt = async (path: string) => {
    const res = await getReceiptSignedUrlAction(path);
    if (!res.ok) {
      showToast(res.error, "error");
      return;
    }
    window.open(res.url, "_blank", "noopener,noreferrer");
  };

  const handleDepositAction = async (
    id: string,
    approve: boolean
  ) => {
    setBusyDepId(id);
    try {
      const note = depNotes[id] || "";
      const res = approve
        ? await adminApproveDepositAction(id, note, lang)
        : await adminRejectDepositAction(id, note, lang);
      if (!res.ok) {
        showToast(res.error, "error");
        return;
      }
      router.refresh();
      showToast(
        approve
          ? isAr
            ? "تم اعتماد الإيداع وإضافة الرصيد"
            : "Deposit approved and wallet credited"
          : isAr
          ? "تم رفض الإيداع"
          : "Deposit rejected"
      );
    } finally {
      setBusyDepId(null);
    }
  };

  const handleSaveExchangeRate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingRate(true);
    try {
      const res = await adminUpdateStoreSettingsAction(
        {
          usdToSypRate: Number(rateInput),
          heroTitleAr: settings.hero_banner_title_ar,
          heroTitleEn: settings.hero_banner_title_en,
          heroSubtitleAr: settings.hero_banner_subtitle_ar,
          heroSubtitleEn: settings.hero_banner_subtitle_en,
          promoBannerEnabled: settings.promo_banner_enabled,
          promoBannerTextAr: settings.promo_banner_text_ar,
          promoBannerTextEn: settings.promo_banner_text_en,
          liveTickerEnabled: settings.live_ticker_enabled,
          telegramSupportUrl: settings.telegram_support_url,
          whatsappSupportNumber: settings.whatsapp_support_number,
          termsAr: settings.terms_content_ar,
          termsEn: settings.terms_content_en,
          refundAr: settings.refund_policy_ar,
          refundEn: settings.refund_policy_en,
          faqContent: settings.faq_content,
        },
        lang
      );
      if (!res.ok) {
        showToast(res.error, "error");
        return;
      }
      router.refresh();
      showToast(isAr ? "تم تحديث سعر الصرف فوراً" : "Exchange rate updated");
    } finally {
      setSavingRate(false);
    }
  };

  const handleSaveMethod = async (id: string) => {
    const m = methodEdits[id];
    if (!m) return;
    setSavingMethodId(id);
    try {
      const res = await adminUpdatePaymentMethodAction(
        {
          id: m.id,
          accountAddress: m.account_address,
          accountLabelAr: m.account_label_ar,
          accountLabelEn: m.account_label_en,
          instructionsAr: m.instructions_ar,
          instructionsEn: m.instructions_en,
          feePercent: m.fee_percent,
          bonusPercent: m.bonus_percent,
          minDepositUsd: m.min_deposit_usd,
          maxDepositUsd: m.max_deposit_usd,
          isEnabled: m.is_enabled,
        },
        lang
      );
      if (!res.ok) {
        showToast(res.error, "error");
        return;
      }
      router.refresh();
      showToast(isAr ? "تم حفظ إعدادات بوابة الدفع" : "Payment method updated");
    } finally {
      setSavingMethodId(null);
    }
  };

  const handleManualAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingAdj(true);
    try {
      const res = await adminAdjustUserBalanceAction(
        adjUserId,
        Number(adjAmount),
        adjReason,
        lang
      );
      if (!res.ok) {
        showToast(res.error, "error");
        return;
      }
      setAdjAmount("");
      setAdjReason("");
      router.refresh();
      showToast(isAr ? "تم تعديل الرصيد وتسجيل القيد المحاسبي" : "Balance adjusted");
    } finally {
      setSavingAdj(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Live Rate + Manual Balance Adjustment */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <form
          onSubmit={handleSaveExchangeRate}
          className="rounded-2xl border border-white/[0.09] bg-[#0B0B0F] p-5 space-y-3"
        >
          <h3 className="text-sm font-bold flex items-center gap-2">
            <RefreshCw className="w-4 h-4 text-emerald-400" />
            <span>{isAr ? "سعر صرف الدولار (USD → SYP)" : "Live Exchange Rate"}</span>
          </h3>
          <div className="flex gap-2">
            <input
              type="number"
              step="1"
              min="1"
              dir="ltr"
              required
              value={rateInput}
              onChange={(e) => setRateInput(e.target.value)}
              className="flex-1 rounded-xl border border-white/10 bg-[#050507] px-3.5 py-2.5 text-sm font-mono text-white"
            />
            <button
              type="submit"
              disabled={savingRate}
              className="rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#050507] px-4 py-2.5 text-xs font-bold transition-colors"
            >
              {savingRate ? "..." : isAr ? "تحديث السعر" : "Save Rate"}
            </button>
          </div>
        </form>

        <form
          onSubmit={handleManualAdjust}
          className="rounded-2xl border border-white/[0.09] bg-[#0B0B0F] p-5 space-y-3"
        >
          <h3 className="text-sm font-bold flex items-center gap-2">
            <Wallet className="w-4 h-4 text-emerald-400" />
            <span>{isAr ? "تعديل رصيد عميل يدوياً (بسبب موثق)" : "Manual Balance Adjustment"}</span>
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <select
              value={adjUserId}
              onChange={(e) => setAdjUserId(e.target.value)}
              className="sm:col-span-2 rounded-xl border border-white/10 bg-[#050507] px-3 py-2 text-xs text-white"
            >
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.email} (${u.balance_usd.toFixed(2)})
                </option>
              ))}
            </select>
            <input
              type="number"
              step="0.01"
              required
              dir="ltr"
              value={adjAmount}
              onChange={(e) => setAdjAmount(e.target.value)}
              placeholder="+10 or -5"
              className="rounded-xl border border-white/10 bg-[#050507] px-3 py-2 text-xs font-mono text-white"
            />
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              required
              value={adjReason}
              onChange={(e) => setAdjReason(e.target.value)}
              placeholder={isAr ? "السبب الإلزامي للتعديل..." : "Mandatory audit reason..."}
              className="flex-1 rounded-xl border border-white/10 bg-[#050507] px-3 py-2 text-xs text-white"
            />
            <button
              type="submit"
              disabled={savingAdj}
              className="rounded-xl bg-white hover:bg-emerald-400 text-[#050507] px-4 py-2 text-xs font-bold transition-colors"
            >
              {savingAdj ? "..." : isAr ? "تنفيذ" : "Apply"}
            </button>
          </div>
        </form>
      </div>

      {/* Deposits Queue */}
      <div className="rounded-2xl border border-white/[0.09] bg-[#0B0B0F] p-5 space-y-3">
        <h3 className="text-sm font-bold">
          {isAr ? "طلبات الإيداع والمراجعة" : "Deposits Review Queue"} ({deposits.length})
        </h3>
        <div className="space-y-2.5">
          {deposits.map((dep) => (
            <div
              key={dep.id}
              className="rounded-xl border border-white/[0.08] bg-[#050507] p-4 space-y-3"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span dir="ltr" className="font-mono text-xs font-bold text-white">
                      #{dep.deposit_code}
                    </span>
                    <span dir="ltr" className="text-xs text-zinc-400">
                      {dep.user_email}
                    </span>
                    <span className="rounded-full border border-white/12 px-2 py-0.5 text-[10px]">
                      {dep.status}
                    </span>
                    <span className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[10px] text-zinc-300">
                      {dep.verification_source === "txid_trc20" ||
                      dep.verification_source === "txid_bep20"
                        ? isAr
                          ? "تلقائي 24/7"
                          : "Auto TXID"
                        : dep.verification_source === "oxapay_webhook"
                        ? "OxaPay 24/7"
                        : dep.verification_source === "oxapay_pending"
                        ? isAr
                          ? "بانتظار الدفع"
                          : "Awaiting Pay"
                        : isAr
                        ? "يدوي"
                        : "Manual"}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-300">
                    {dep.payment_method.toUpperCase()} ·{" "}
                    <code dir="ltr" className="font-mono text-emerald-300">
                      {dep.transaction_ref}
                    </code>
                  </p>
                  {dep.user_note && (
                    <p className="text-[11px] text-zinc-400">{dep.user_note}</p>
                  )}
                </div>

                <div className="text-end tabular-nums">
                  <span className="block text-sm font-bold text-emerald-400">
                    +${dep.net_credit_usd.toFixed(2)}
                  </span>
                  <span className="text-[10px] text-zinc-400">
                    Sent: ${dep.amount_usd.toFixed(2)}
                  </span>
                  {dep.receipt_path && (
                    <button
                      type="button"
                      onClick={() => handlePreviewReceipt(dep.receipt_path)}
                      className="mt-1 inline-flex items-center gap-1 text-[11px] text-white hover:text-emerald-400 underline"
                    >
                      <ExternalLink className="w-3 h-3" />
                      <span>{isAr ? "فتح صورة الإيصال" : "Preview Receipt"}</span>
                    </button>
                  )}
                </div>
              </div>

              {dep.status === "pending" && (
                <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-white/[0.07]">
                  <input
                    type="text"
                    value={depNotes[dep.id] || ""}
                    onChange={(e) =>
                      setDepNotes((prev) => ({
                        ...prev,
                        [dep.id]: e.target.value,
                      }))
                    }
                    placeholder={
                      isAr
                        ? "ملاحظة (أو سبب الرفض الإلزامي عند الرفض)"
                        : "Note or rejection reason"
                    }
                    className="flex-1 rounded-xl border border-white/10 bg-[#0B0B0F] px-3 py-2 text-xs text-white"
                  />
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      disabled={busyDepId === dep.id}
                      onClick={() => handleDepositAction(dep.id, true)}
                      className="rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#050507] px-3.5 py-2 text-xs font-bold"
                    >
                      {isAr ? "اعتماد وشحن" : "Approve"}
                    </button>
                    <button
                      type="button"
                      disabled={busyDepId === dep.id}
                      onClick={() => handleDepositAction(dep.id, false)}
                      className="rounded-xl border border-rose-500/35 bg-rose-500/15 hover:bg-rose-500/25 text-rose-200 px-3.5 py-2 text-xs font-semibold"
                    >
                      {isAr ? "رفض" : "Reject"}
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Payment Methods Configuration */}
      <div className="rounded-2xl border border-white/[0.09] bg-[#0B0B0F] p-5 space-y-4">
        <h3 className="text-sm font-bold">
          {isAr
            ? "إدارة بوابات الإيداع وعناوين الاستلام"
            : "Payment Channels & Fees"}
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {paymentMethods
            .filter((pm) => pm.id !== "usdt" || pm.is_enabled)
            .map((orig) => {
            const m = methodEdits[orig.id] || orig;
            const isOxaPay = m.id === "oxapay";
            const isAuto = m.mode === "auto";
            return (
              <div
                key={m.id}
                className="rounded-xl border border-white/[0.08] bg-[#050507] p-4 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0 flex items-center gap-1.5 flex-wrap">
                    <span className="text-xs font-bold text-white">
                      {isAr ? m.name_ar : m.name_en}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[9px] font-semibold ${
                        isAuto
                          ? "border-emerald-500/30 bg-emerald-500/12 text-emerald-300"
                          : "border-white/10 bg-white/[0.04] text-zinc-400"
                      }`}
                    >
                      {isAuto && <Zap className="w-2.5 h-2.5" />}
                      <span>
                        {isAuto
                          ? isAr
                            ? "آلي 24/7"
                            : "Auto 24/7"
                          : isAr
                          ? "يدوي"
                          : "Manual"}
                      </span>
                    </span>
                  </div>
                  <label className="inline-flex items-center gap-1.5 text-xs shrink-0">
                    <input
                      type="checkbox"
                      checked={m.is_enabled}
                      onChange={(e) =>
                        setMethodEdits((prev) => ({
                          ...prev,
                          [m.id]: { ...m, is_enabled: e.target.checked },
                        }))
                      }
                    />
                    <span className={m.is_enabled ? "text-emerald-400" : "text-zinc-500"}>
                      {m.is_enabled
                        ? isAr
                          ? "مفعّل"
                          : "Enabled"
                        : isAr
                        ? "معطّل"
                        : "Disabled"}
                    </span>
                  </label>
                </div>

                {isOxaPay ? (
                  <div
                    className={`rounded-lg border px-3 py-2 text-[11px] flex items-center justify-between gap-2 ${
                      oxapayConfigured
                        ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                        : "border-rose-500/30 bg-rose-500/10 text-rose-200"
                    }`}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      {oxapayConfigured ? (
                        <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                      ) : (
                        <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                      )}
                      <span>
                        {oxapayConfigured
                          ? isAr
                            ? "مفتاح OXAPAY_MERCHANT_API_KEY مهيأ وجاهز"
                            : "OXAPAY_MERCHANT_API_KEY configured"
                          : isAr
                          ? "OXAPAY_MERCHANT_API_KEY غير مضاف في الخادم بعد"
                          : "OXAPAY_MERCHANT_API_KEY missing on server"}
                      </span>
                    </span>
                  </div>
                ) : (
                  <input
                    type="text"
                    dir="ltr"
                    value={m.account_address}
                    onChange={(e) =>
                      setMethodEdits((prev) => ({
                        ...prev,
                        [m.id]: { ...m, account_address: e.target.value },
                      }))
                    }
                    placeholder={
                      m.id === "usdt_trc20"
                        ? "TRON Address (T...)"
                        : m.id === "usdt_bep20"
                        ? "BSC Address (0x...)"
                        : isAr
                        ? "عنوان المحفظة / رقم الاستلام"
                        : "Wallet address / Account"
                    }
                    className="w-full rounded-lg border border-white/10 bg-[#0B0B0F] px-3 py-2 text-xs font-mono text-white"
                  />
                )}

                <div className="grid grid-cols-4 gap-2 text-[10px]">
                  <div>
                    <span className="text-zinc-400 block mb-1">Fee %</span>
                    <input
                      type="number"
                      step="0.1"
                      dir="ltr"
                      value={m.fee_percent}
                      onChange={(e) =>
                        setMethodEdits((prev) => ({
                          ...prev,
                          [m.id]: { ...m, fee_percent: Number(e.target.value) },
                        }))
                      }
                      className="w-full rounded-lg border border-white/10 bg-[#0B0B0F] px-2 py-1.5 text-xs text-white"
                    />
                  </div>
                  <div>
                    <span className="text-zinc-400 block mb-1">Bonus %</span>
                    <input
                      type="number"
                      step="0.1"
                      dir="ltr"
                      value={m.bonus_percent}
                      onChange={(e) =>
                        setMethodEdits((prev) => ({
                          ...prev,
                          [m.id]: { ...m, bonus_percent: Number(e.target.value) },
                        }))
                      }
                      className="w-full rounded-lg border border-white/10 bg-[#0B0B0F] px-2 py-1.5 text-xs text-white"
                    />
                  </div>
                  <div>
                    <span className="text-zinc-400 block mb-1">Min $</span>
                    <input
                      type="number"
                      dir="ltr"
                      value={m.min_deposit_usd}
                      onChange={(e) =>
                        setMethodEdits((prev) => ({
                          ...prev,
                          [m.id]: { ...m, min_deposit_usd: Number(e.target.value) },
                        }))
                      }
                      className="w-full rounded-lg border border-white/10 bg-[#0B0B0F] px-2 py-1.5 text-xs text-white"
                    />
                  </div>
                  <div>
                    <span className="text-zinc-400 block mb-1">Max $</span>
                    <input
                      type="number"
                      dir="ltr"
                      value={m.max_deposit_usd}
                      onChange={(e) =>
                        setMethodEdits((prev) => ({
                          ...prev,
                          [m.id]: { ...m, max_deposit_usd: Number(e.target.value) },
                        }))
                      }
                      className="w-full rounded-lg border border-white/10 bg-[#0B0B0F] px-2 py-1.5 text-xs text-white"
                    />
                  </div>
                </div>

                <button
                  type="button"
                  disabled={savingMethodId === m.id}
                  onClick={() => handleSaveMethod(m.id)}
                  className="w-full rounded-lg bg-white hover:bg-emerald-400 text-[#050507] py-2 text-xs font-bold transition-colors"
                >
                  {savingMethodId === m.id
                    ? "..."
                    : isAr
                    ? "حفظ البوابة"
                    : "Save Channel"}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
