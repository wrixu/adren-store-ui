"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  ArrowDownLeft,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  ImagePlus,
  Loader2,
  Plus,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Wallet,
  XCircle,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useStore } from "@/context/StoreContext";
import {
  getReceiptSignedUrlAction,
  submitDepositAction,
} from "@/lib/actions/store";
import { StoreShell } from "@/components/layout/StoreShell";
import { TactileMetallicCard } from "@/components/v4/TactileMetallicCard";
import { AnimatedPrice } from "@/components/v4/AnimatedNumber";
import type {
  DepositRecord,
  PaymentMethodRecord,
  WalletTransactionRecord,
} from "@/types/store";

export function WalletClient({
  paymentMethods,
  deposits,
  transactions,
}: {
  paymentMethods: PaymentMethodRecord[];
  deposits: DepositRecord[];
  transactions: WalletTransactionRecord[];
}) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const {
    lang,
    user,
    walletBalanceUsd,
    exchangeRate,
    formatPrice,
    refreshProfile,
    showToast,
  } = useStore();
  const isAr = lang === "ar";

  const [selectedMethodId, setSelectedMethodId] = useState<string>(
    paymentMethods[0]?.id || ""
  );
  const [amountInput, setAmountInput] = useState<string>("25");
  const [txRef, setTxRef] = useState<string>("");
  const [userNote, setUserNote] = useState<string>("");
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [uploadingAndSubmitting, setUploadingAndSubmitting] = useState(false);
  const [copiedAddr, setCopiedAddr] = useState(false);
  const [openingReceiptId, setOpeningReceiptId] = useState<string | null>(null);

  const selectedMethod =
    paymentMethods.find((m) => m.id === selectedMethodId) ||
    paymentMethods[0] ||
    null;

  const parsedAmount = Math.max(0, Number(amountInput) || 0);
  const feeUsd = selectedMethod
    ? Number((parsedAmount * (selectedMethod.fee_percent / 100)).toFixed(4))
    : 0;
  const bonusUsd = selectedMethod
    ? Number((parsedAmount * (selectedMethod.bonus_percent / 100)).toFixed(4))
    : 0;
  const netCreditUsd = Math.max(
    0,
    Number((parsedAmount - feeUsd + bonusUsd).toFixed(4))
  );

  const handleCopyAddress = async (addr: string) => {
    if (!addr) return;
    try {
      await navigator.clipboard.writeText(addr);
    } catch {
      // ignore
    }
    setCopiedAddr(true);
    showToast(isAr ? "تم نسخ عنوان الدفع" : "Payment address copied");
    setTimeout(() => setCopiedAddr(false), 1600);
  };

  const handleSubmitDeposit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMethod || !user || uploadingAndSubmitting) return;

    if (
      parsedAmount < selectedMethod.min_deposit_usd ||
      parsedAmount > selectedMethod.max_deposit_usd
    ) {
      showToast(
        isAr
          ? `المبلغ المسموح بين $${selectedMethod.min_deposit_usd} و $${selectedMethod.max_deposit_usd}`
          : `Allowed range: $${selectedMethod.min_deposit_usd} - $${selectedMethod.max_deposit_usd}`,
        "error"
      );
      return;
    }

    if (txRef.trim().length < 3) {
      showToast(
        isAr ? "يرجى إدخال رقم الحوالة / TXID." : "Enter a valid TX reference.",
        "error"
      );
      return;
    }

    if (!receiptFile) {
      showToast(
        isAr
          ? "يرجى إرفاق صورة إشعار التحويل."
          : "Please attach the payment receipt screenshot.",
        "error"
      );
      return;
    }

    const allowed = ["image/png", "image/jpeg", "image/webp"];
    if (!allowed.includes(receiptFile.type) || receiptFile.size > 8 * 1024 * 1024) {
      showToast(
        isAr
          ? "صورة الإشعار يجب أن تكون PNG/JPG/WEBP وبحجم <= 8MB."
          : "Receipt must be PNG/JPG/WEBP under 8MB.",
        "error"
      );
      return;
    }

    setUploadingAndSubmitting(true);
    try {
      const ext = receiptFile.name.split(".").pop()?.toLowerCase() || "png";
      const filePath = `${user.id}/${Date.now()}-${Math.random()
        .toString(36)
        .slice(2, 8)}.${ext}`;

      const { error: uploadErr } = await supabase.storage
        .from("deposit-receipts")
        .upload(filePath, receiptFile, {
          contentType: receiptFile.type,
          upsert: false,
        });

      if (uploadErr) {
        showToast(uploadErr.message, "error");
        return;
      }

      const res = await submitDepositAction(
        {
          paymentMethod: selectedMethod.id,
          amountUsd: parsedAmount,
          transactionRef: txRef.trim(),
          receiptPath: filePath,
          userNote: userNote.trim(),
        },
        lang
      );

      if (!res.ok) {
        showToast(res.error, "error");
        return;
      }

      setTxRef("");
      setUserNote("");
      setReceiptFile(null);
      await refreshProfile();
      router.refresh();
      showToast(
        isAr
          ? `تم إرسال طلب الإيداع #${res.depositCode} للمراجعة`
          : `Deposit #${res.depositCode} submitted for review`
      );
    } finally {
      setUploadingAndSubmitting(false);
    }
  };

  const handleOpenReceipt = async (dep: DepositRecord) => {
    if (!dep.receipt_path) return;
    setOpeningReceiptId(dep.id);
    try {
      const res = await getReceiptSignedUrlAction(dep.receipt_path);
      if (!res.ok) {
        showToast(res.error, "error");
        return;
      }
      window.open(res.url, "_blank", "noopener,noreferrer");
    } finally {
      setOpeningReceiptId(null);
    }
  };

  return (
    <StoreShell>
      <div className="space-y-5">
        {/* Metallic Noir Wallet Card */}
        <TactileMetallicCard
          className="rounded-2xl border border-white/[0.09] bg-[#0B0B0F] p-5 sm:p-6"
          style={{
            background:
              "linear-gradient(145deg, #13131A 0%, #0B0B0F 58%, #060609 100%)",
          }}
        >
          <div
            className="absolute -top-5 inset-x-0 h-[1.5px]"
            style={{
              background:
                "linear-gradient(90deg, transparent, #10B981, transparent)",
            }}
          />
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs text-zinc-400">
                <Wallet className="w-4 h-4" />
                <span>
                  {isAr ? "الرصيد المتاح في المحفظة" : "Available Wallet Balance"}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium text-emerald-400">
                  <ShieldCheck className="w-3 h-3" />
                  {isAr ? "دفتر مالي محمي" : "Atomic Ledger"}
                </span>
              </div>

              <div className="text-3xl sm:text-4xl font-bold tracking-tight">
                <AnimatedPrice usd={walletBalanceUsd} className="font-display" />
              </div>

              <p className="text-xs text-zinc-400 tabular-nums">
                {isAr ? "المعادل بالليرة:" : "SYP Equivalent:"}{" "}
                <span dir="ltr" className="inline-block [unicode-bidi:isolate]">
                  {Math.round(walletBalanceUsd * exchangeRate).toLocaleString(
                    "en-US"
                  )}{" "}
                  {isAr ? "ل.س" : "SYP"}
                </span>{" "}
                ·{" "}
                <span dir="ltr" className="inline-block [unicode-bidi:isolate]">
                  ${walletBalanceUsd.toFixed(2)}
                </span>
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:w-auto">
              <div className="rounded-xl border border-white/[0.08] bg-[#050507] px-3.5 py-2.5">
                <span className="block text-[10px] text-zinc-400">
                  {isAr ? "سعر الصرف المعتمد" : "Live Rate"}
                </span>
                <span
                  dir="ltr"
                  className="text-xs font-semibold tabular-nums inline-block"
                >
                  1$ = {Math.round(exchangeRate).toLocaleString("en-US")}
                </span>
              </div>
              <div className="rounded-xl border border-white/[0.08] bg-[#050507] px-3.5 py-2.5">
                <span className="block text-[10px] text-zinc-400">
                  {isAr ? "طلبات الإيداع" : "Deposits"}
                </span>
                <span className="text-xs font-semibold text-emerald-400 tabular-nums">
                  {deposits.length} {isAr ? "عملية" : "requests"}
                </span>
              </div>
            </div>
          </div>
        </TactileMetallicCard>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Deposit Submission Form */}
          <div className="lg:col-span-5 rounded-2xl border border-white/[0.09] bg-[#0B0B0F] p-5 space-y-4">
            <div>
              <h2 className="text-sm sm:text-base font-bold">
                {isAr ? "تقديم طلب إيداع رصيد" : "Submit Wallet Deposit"}
              </h2>
              <p className="text-[11px] text-zinc-400 mt-0.5">
                {isAr
                  ? "حوّل المبلغ ثم أرفق رقم العملية وصورة الإشعار لتضاف فوراً بعد المراجعة."
                  : "Transfer to an approved channel and attach your TX reference and receipt."}
              </p>
            </div>

            {paymentMethods.length === 0 ? (
              <div className="rounded-xl border border-white/[0.08] bg-[#050507] p-5 text-center space-y-2">
                <ShieldAlert className="w-6 h-6 text-zinc-500 mx-auto" />
                <p className="text-xs font-semibold text-zinc-300">
                  {isAr
                    ? "بوابات الإيداع غير مفعّلة حالياً"
                    : "No deposit channels enabled yet"}
                </p>
                <p className="text-[11px] text-zinc-500">
                  {isAr
                    ? "يرجى تفعيل وسائل الإيداع وإضافة عناوين التحويل من لوحة الإدارة."
                    : "Configure and enable payment channels inside /admin first."}
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmitDeposit} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-zinc-300 block">
                    {isAr ? "اختر وسيلة الإيداع" : "Payment Method"}
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {paymentMethods.map((method) => {
                      const active = method.id === selectedMethod?.id;
                      return (
                        <button
                          key={method.id}
                          type="button"
                          onClick={() => setSelectedMethodId(method.id)}
                          className={`rounded-xl border px-3 py-2 text-start text-xs transition-colors ${
                            active
                              ? "border-emerald-500/50 bg-emerald-500/12 text-white font-semibold"
                              : "border-white/[0.08] bg-[#050507] text-zinc-300 hover:border-white/25"
                          }`}
                        >
                          <span className="block truncate">
                            {isAr ? method.name_ar : method.name_en}
                          </span>
                          <span className="text-[10px] text-zinc-400 tabular-nums">
                            {method.fee_percent > 0
                              ? `${isAr ? "عمولة" : "Fee"} ${method.fee_percent}%`
                              : method.bonus_percent > 0
                              ? `${isAr ? "بونص" : "Bonus"} +${method.bonus_percent}%`
                              : isAr
                              ? "بدون رسوم"
                              : "0% Fee"}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {selectedMethod && (
                  <div className="rounded-xl border border-white/10 bg-[#050507] p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-medium text-zinc-400">
                        {isAr
                          ? selectedMethod.account_label_ar || "عنوان التحويل"
                          : selectedMethod.account_label_en || "Destination Address"}
                      </span>
                      {selectedMethod.account_address && (
                        <button
                          type="button"
                          onClick={() =>
                            handleCopyAddress(selectedMethod.account_address)
                          }
                          className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.05] px-2 py-1 text-[10px] font-semibold text-emerald-300 hover:bg-white/10"
                        >
                          {copiedAddr ? (
                            <Check className="w-3 h-3" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                          <span>{isAr ? "نسخ" : "Copy"}</span>
                        </button>
                      )}
                    </div>
                    <code
                      dir="ltr"
                      className="block font-mono text-xs text-white break-all bg-[#0B0B0F] rounded-lg px-2.5 py-2 border border-white/[0.06]"
                    >
                      {selectedMethod.account_address ||
                        (isAr ? "غير محدد" : "Not configured")}
                    </code>
                    <p className="text-[11px] text-zinc-400 leading-relaxed">
                      {isAr
                        ? selectedMethod.instructions_ar
                        : selectedMethod.instructions_en}
                    </p>
                  </div>
                )}

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-zinc-300 block">
                    {isAr ? "المبلغ المرسل (USD)" : "Amount Sent (USD)"}
                  </label>
                  <div className="grid grid-cols-4 gap-1.5 mb-2">
                    {[10, 25, 50, 100].map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => setAmountInput(String(amt))}
                        className={`rounded-lg border py-1.5 text-xs font-semibold tabular-nums transition-colors ${
                          Number(amountInput) === amt
                            ? "border-white bg-white/12 text-white"
                            : "border-white/[0.08] bg-[#050507] text-zinc-400 hover:text-white"
                        }`}
                      >
                        ${amt}
                      </button>
                    ))}
                  </div>
                  <input
                    type="number"
                    step="0.01"
                    min={selectedMethod?.min_deposit_usd ?? 1}
                    max={selectedMethod?.max_deposit_usd ?? 10000}
                    dir="ltr"
                    required
                    value={amountInput}
                    onChange={(e) => setAmountInput(e.target.value)}
                    className="w-full rounded-xl border border-white/10 bg-[#050507] px-3.5 py-2 text-sm font-mono text-white outline-none focus:border-emerald-500"
                  />
                  <div className="flex items-center justify-between text-[11px] text-zinc-400 tabular-nums">
                    <span>
                      {isAr ? "الرصيد الصافي المضاف:" : "Net Credit:"}{" "}
                      <strong className="text-emerald-400">
                        ${netCreditUsd.toFixed(2)}
                      </strong>
                    </span>
                    <span dir="ltr">
                      ≈{" "}
                      {Math.round(parsedAmount * exchangeRate).toLocaleString(
                        "en-US"
                      )}{" "}
                      {isAr ? "ل.س" : "SYP"}
                    </span>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-zinc-300 block">
                    {isAr
                      ? "رقم العملية / الحوالة (TX Ref)"
                      : "Transaction Reference / TXID"}
                    <span className="text-emerald-400 ms-1">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    dir="ltr"
                    value={txRef}
                    onChange={(e) => setTxRef(e.target.value)}
                    placeholder="TX-99482104 / Hash"
                    className="w-full rounded-xl border border-white/10 bg-[#050507] px-3.5 py-2.5 text-sm font-mono text-white outline-none focus:border-emerald-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-zinc-300 block">
                    {isAr ? "صورة إشعار التحويل" : "Payment Receipt Screenshot"}
                    <span className="text-emerald-400 ms-1">*</span>
                  </label>
                  <label className="flex items-center justify-between gap-3 rounded-xl border border-dashed border-white/20 bg-[#050507] hover:border-emerald-500/50 px-3.5 py-3 cursor-pointer transition-colors">
                    <span className="flex items-center gap-2 text-xs text-zinc-300 min-w-0">
                      <ImagePlus className="w-4 h-4 text-emerald-400 shrink-0" />
                      <span className="truncate">
                        {receiptFile
                          ? receiptFile.name
                          : isAr
                          ? "اختر صورة الإيصال (PNG / JPG)"
                          : "Choose receipt image (PNG / JPG)"}
                      </span>
                    </span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="sr-only"
                      onChange={(e) =>
                        setReceiptFile(e.target.files?.[0] || null)
                      }
                    />
                  </label>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-zinc-300 block">
                    {isAr ? "ملاحظة إضافية (اختياري)" : "Optional Note"}
                  </label>
                  <input
                    type="text"
                    value={userNote}
                    onChange={(e) => setUserNote(e.target.value)}
                    placeholder={
                      isAr
                        ? "مثال: اسم المرسل أو أي تفاصيل إضافية"
                        : "Sender name or transfer details"
                    }
                    className="w-full rounded-xl border border-white/10 bg-[#050507] px-3.5 py-2 text-xs text-white outline-none focus:border-emerald-500"
                  />
                </div>

                <motion.button
                  type="submit"
                  disabled={uploadingAndSubmitting}
                  whileTap={{ scale: 0.97 }}
                  className="w-full rounded-xl bg-white hover:bg-emerald-400 disabled:opacity-55 text-[#050507] py-3 px-4 text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors"
                >
                  {uploadingAndSubmitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Plus className="w-4 h-4" />
                  )}
                  <span>
                    {isAr
                      ? "إرسال طلب الإيداع للمراجعة"
                      : "Submit Deposit Request"}
                  </span>
                </motion.button>
              </form>
            )}
          </div>

          {/* Right Column: Deposits History + Financial Ledger */}
          <div className="lg:col-span-7 space-y-5">
            {/* Deposit Requests */}
            <div className="rounded-2xl border border-white/[0.09] bg-[#0B0B0F] p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold">
                  {isAr ? "طلبات الإيداع" : "Deposit Requests"}
                </h3>
                <span className="text-xs text-zinc-400 tabular-nums">
                  {deposits.length}
                </span>
              </div>

              {deposits.length === 0 ? (
                <p className="text-xs text-zinc-500 py-4 text-center">
                  {isAr
                    ? "لا توجد طلبات إيداع بعد."
                    : "No deposit requests submitted yet."}
                </p>
              ) : (
                <div className="space-y-2.5">
                  {deposits.map((dep) => (
                    <div
                      key={dep.id}
                      className="rounded-xl border border-white/[0.08] bg-[#050507] p-3.5 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 space-y-1">
                          <div className="flex items-center gap-2 flex-nowrap whitespace-nowrap">
                            <span
                              dir="ltr"
                              className="font-mono text-[11px] text-zinc-400"
                            >
                              #{dep.deposit_code}
                            </span>
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium border ${
                                dep.status === "approved"
                                  ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                                  : dep.status === "rejected"
                                  ? "bg-rose-500/10 text-rose-400 border-rose-500/25"
                                  : "bg-white/[0.05] text-zinc-300 border-white/10"
                              }`}
                            >
                              {dep.status === "approved" ? (
                                <CheckCircle2 className="w-3 h-3" />
                              ) : dep.status === "rejected" ? (
                                <XCircle className="w-3 h-3" />
                              ) : (
                                <Clock className="w-3 h-3" />
                              )}
                              <span>
                                {dep.status === "approved"
                                  ? isAr
                                    ? "معتمد"
                                    : "Approved"
                                  : dep.status === "rejected"
                                  ? isAr
                                    ? "مرفوض"
                                    : "Rejected"
                                  : isAr
                                  ? "قيد المراجعة"
                                  : "Pending"}
                              </span>
                            </span>
                          </div>
                          <p className="text-xs font-medium text-zinc-200">
                            {dep.payment_method.toUpperCase()} ·{" "}
                            <span dir="ltr" className="font-mono text-zinc-400">
                              {dep.transaction_ref}
                            </span>
                          </p>
                        </div>

                        <div className="text-end shrink-0">
                          <span className="block text-xs sm:text-sm font-bold tabular-nums text-emerald-400">
                            +{formatPrice(dep.net_credit_usd)}
                          </span>
                          {dep.receipt_path && (
                            <button
                              type="button"
                              onClick={() => handleOpenReceipt(dep)}
                              disabled={openingReceiptId === dep.id}
                              className="mt-1 inline-flex items-center gap-1 text-[10px] text-zinc-300 hover:text-white underline"
                            >
                              {openingReceiptId === dep.id ? (
                                <Loader2 className="w-3 h-3 animate-spin" />
                              ) : (
                                <ExternalLink className="w-3 h-3" />
                              )}
                              <span>{isAr ? "الإشعار" : "Receipt"}</span>
                            </button>
                          )}
                        </div>
                      </div>

                      {dep.status === "rejected" && dep.rejection_reason && (
                        <p className="text-[11px] text-rose-300 bg-rose-500/10 border border-rose-500/20 rounded-lg px-2.5 py-1.5">
                          {isAr ? "السبب:" : "Reason:"} {dep.rejection_reason}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Financial Ledger */}
            <div className="rounded-2xl border border-white/[0.09] bg-[#0B0B0F] p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold">
                  {isAr ? "السجل المالي (Ledger)" : "Financial Ledger"}
                </h3>
                <span className="text-xs text-zinc-400 tabular-nums">
                  {transactions.length}
                </span>
              </div>

              {transactions.length === 0 ? (
                <p className="text-xs text-zinc-500 py-4 text-center">
                  {isAr
                    ? "لا توجد حركات مالية مسجلة حتى الآن."
                    : "No financial ledger entries yet."}
                </p>
              ) : (
                <div className="space-y-2">
                  {transactions.map((tx) => {
                    const isPositive = tx.amount_usd > 0;
                    return (
                      <div
                        key={tx.id}
                        className="rounded-xl border border-white/[0.08] bg-[#050507] px-3.5 py-3 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                              tx.type === "refund"
                                ? "bg-white/[0.06] text-zinc-200"
                                : isPositive
                                ? "bg-emerald-500/10 text-emerald-400"
                                : "bg-white/[0.04] text-zinc-300"
                            }`}
                          >
                            {tx.type === "refund" ? (
                              <RefreshCw className="w-4 h-4" />
                            ) : isPositive ? (
                              <ArrowDownLeft className="w-4 h-4" />
                            ) : (
                              <ArrowUpRight className="w-4 h-4" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs sm:text-sm font-medium line-clamp-1">
                              {isAr ? tx.title_ar : tx.title_en}
                            </p>
                            <p className="text-[11px] text-zinc-400 tabular-nums">
                              <span dir="ltr" className="font-mono">
                                #{tx.tx_code}
                              </span>{" "}
                              ·{" "}
                              <span dir="ltr" className="font-mono">
                                ${tx.balance_before.toFixed(2)} → $
                                {tx.balance_after.toFixed(2)}
                              </span>
                            </p>
                          </div>
                        </div>

                        <div className="text-end shrink-0">
                          <span
                            dir="ltr"
                            className={`block text-xs sm:text-sm font-semibold tabular-nums ${
                              isPositive ? "text-emerald-400" : "text-zinc-100"
                            }`}
                          >
                            {isPositive ? "+" : "-"}
                            {formatPrice(Math.abs(tx.amount_usd))}
                          </span>
                          <span className="text-[10px] text-zinc-500 tabular-nums">
                            {new Date(tx.created_at).toLocaleDateString(
                              isAr ? "ar-SY" : "en-US"
                            )}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </StoreShell>
  );
}
