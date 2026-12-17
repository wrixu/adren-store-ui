"use client";

import React, { useState } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Plus,
  RefreshCw,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import { PaymentMethodId, ThemeVersion } from "@/types/store";
import { EXCHANGE_RATE_SYP, PAYMENT_METHODS } from "@/data/mockData";
import { UI_COPY } from "@/data/translations";
import { useStore } from "@/context/StoreContext";

const PRESET_AMOUNTS = [10, 25, 50, 100];

export function WalletView({ variant }: { variant: ThemeVersion }) {
  const { lang, walletBalanceUsd, transactions, formatPrice, topUpWallet } =
    useStore();
  const copy = UI_COPY[lang];

  const [selectedAmount, setSelectedAmount] = useState<number>(25);
  const [depositMethod, setDepositMethod] = useState<PaymentMethodId>("usdt");
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const depositMethods = PAYMENT_METHODS.filter((m) => m.id !== "wallet");

  const handleDeposit = () => {
    const tx = topUpWallet(selectedAmount, depositMethod);
    const msg =
      tx.status === "completed"
        ? lang === "ar"
          ? `تمت إضافة ${formatPrice(selectedAmount)} إلى رصيدك`
          : `Added ${formatPrice(selectedAmount)} to wallet`
        : lang === "ar"
        ? "تم تسجيل طلب الإيداع اليدوي للمراجعة"
        : "Manual deposit submitted for review";
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2600);
  };

  const cardClass =
    variant === "v4"
      ? "bg-[#0B1221]/90 border-white/[0.09] backdrop-blur-xl"
      : variant === "v1"
      ? "bg-[#121821] border-[#1F2937]"
      : variant === "v2"
      ? "bg-[#131316] border-white/[0.08]"
      : "bg-[#14141A] border-[#272732]";

  const subCardClass =
    variant === "v4"
      ? "bg-[#060B16] border-white/[0.08]"
      : variant === "v1"
      ? "bg-[#0A0E14] border-[#1F2937]"
      : variant === "v2"
      ? "bg-[#09090B] border-white/[0.08]"
      : "bg-[#0B0B0E] border-[#272732]";

  const ctaClass =
    variant === "v4"
      ? "bg-gradient-to-r from-blue-600 to-emerald-500 hover:brightness-110 text-white shadow-[0_6px_20px_rgba(37,99,235,0.28)]"
      : variant === "v1"
      ? "bg-emerald-500 hover:bg-emerald-400 text-[#052E1C]"
      : variant === "v2"
      ? "bg-white hover:bg-zinc-200 text-[#09090B]"
      : "bg-rose-600 hover:bg-rose-500 text-white";

  const activePillClass =
    variant === "v4"
      ? "border-blue-500 bg-blue-500/15 text-blue-200"
      : variant === "v1"
      ? "border-emerald-500 bg-emerald-500/12 text-emerald-300"
      : variant === "v2"
      ? "border-white bg-white/10 text-white"
      : "border-rose-500 bg-rose-500/12 text-rose-300";

  return (
    <div className="space-y-5">
      {/* Balance Hero Card */}
      <div className={`rounded-2xl border p-5 sm:p-6 ${cardClass}`}>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs text-zinc-400">
              <Wallet className="w-4 h-4" />
              <span>
                {lang === "ar" ? "الرصيد القابل للاستخدام" : "Available Balance"}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium text-emerald-400">
                <ShieldCheck className="w-3 h-3" />
                {lang === "ar" ? "محمي" : "Protected"}
              </span>
            </div>
            <div className="text-3xl sm:text-4xl font-bold tracking-tight tabular-nums">
              {formatPrice(walletBalanceUsd)}
            </div>
            <p className="text-xs text-zinc-400 tabular-nums">
              {lang === "ar"
                ? `المعادل التقريبي: ${Math.round(
                    walletBalanceUsd * EXCHANGE_RATE_SYP
                  ).toLocaleString("en-US")} ل.س · ($${walletBalanceUsd.toFixed(2)})`
                : `Equivalent: $${walletBalanceUsd.toFixed(2)} · ${Math.round(
                    walletBalanceUsd * EXCHANGE_RATE_SYP
                  ).toLocaleString("en-US")} SYP`}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:w-auto">
            <div className={`rounded-xl border px-3.5 py-2.5 ${subCardClass}`}>
              <span className="block text-[10px] text-zinc-400">
                {lang === "ar" ? "سعر الصرف" : "Live Rate"}
              </span>
              <span className="text-xs font-semibold tabular-nums">
                1$ = 15,200
              </span>
            </div>
            <div className={`rounded-xl border px-3.5 py-2.5 ${subCardClass}`}>
              <span className="block text-[10px] text-zinc-400">
                {lang === "ar" ? "حالة الإيداع" : "Gateway"}
              </span>
              <span className="text-xs font-semibold text-emerald-400">
                {lang === "ar" ? "مؤتمت 24/7" : "Auto 24/7"}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Top Up + Ledger Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Top Up Panel */}
        <div className={`lg:col-span-5 rounded-2xl border p-5 space-y-4 ${cardClass}`}>
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold">{copy.topUpWallet}</h3>
            <span className="text-[11px] text-zinc-400">
              {lang === "ar" ? "محاكاة تفاعلية" : "Interactive Demo"}
            </span>
          </div>

          <div className="space-y-2">
            <span className="block text-xs text-zinc-400">{copy.depositAmount}</span>
            <div className="grid grid-cols-4 gap-2">
              {PRESET_AMOUNTS.map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => setSelectedAmount(amt)}
                  className={`rounded-xl border py-2.5 text-xs font-semibold tabular-nums transition-colors ${
                    selectedAmount === amt
                      ? activePillClass
                      : `${subCardClass} text-zinc-300 hover:border-white/20`
                  }`}
                >
                  ${amt}
                </button>
              ))}
            </div>
            <p className="text-[11px] text-zinc-400 tabular-nums">
              {lang === "ar" ? "القيمة المحوّلة:" : "Converted:"}{" "}
              <span className="text-zinc-200 font-medium">
                {formatPrice(selectedAmount)}
              </span>
            </p>
          </div>

          <div className="space-y-2">
            <span className="block text-xs text-zinc-400">
              {copy.chooseDepositMethod}
            </span>
            <div className="space-y-1.5">
              {depositMethods.map((method) => {
                const active = depositMethod === method.id;
                return (
                  <button
                    key={method.id}
                    type="button"
                    onClick={() => setDepositMethod(method.id)}
                    className={`w-full rounded-xl border px-3 py-2.5 flex items-center justify-between text-start text-xs transition-colors ${
                      active
                        ? activePillClass
                        : `${subCardClass} text-zinc-300 hover:border-white/20`
                    }`}
                  >
                    <span className="font-medium">
                      {lang === "ar" ? method.nameAr : method.nameEn}
                    </span>
                    <span
                      className={`text-[10px] px-1.5 py-0.5 rounded ${
                        method.mode === "auto"
                          ? "bg-emerald-500/10 text-emerald-400"
                          : "bg-white/[0.06] text-zinc-300"
                      }`}
                    >
                      {method.mode === "auto" ? copy.auto : copy.manual}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {toastMsg && (
            <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
              {toastMsg}
            </div>
          )}

          <button
            type="button"
            onClick={handleDeposit}
            className={`w-full rounded-xl py-3 px-4 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all active:scale-[0.98] ${ctaClass}`}
          >
            <Plus className="w-4 h-4" />
            <span>{copy.confirmDeposit}</span>
          </button>
        </div>

        {/* Transactions Ledger */}
        <div className={`lg:col-span-7 rounded-2xl border p-5 space-y-4 ${cardClass}`}>
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold">{copy.transactionsTitle}</h3>
            <span className="text-xs text-zinc-400 tabular-nums">
              {transactions.length}
            </span>
          </div>

          <div className="space-y-2">
            {transactions.map((tx) => {
              const isPositive = tx.amountUsd > 0;
              return (
                <div
                  key={tx.id}
                  className={`rounded-xl border px-3.5 py-3 flex items-center justify-between gap-3 ${subCardClass}`}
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
                      <p className="text-xs sm:text-sm font-medium truncate">
                        {lang === "ar" ? tx.titleAr : tx.titleEn}
                      </p>
                      <p className="text-[11px] text-zinc-400 truncate">
                        {lang === "ar" ? tx.methodAr : tx.methodEn} ·{" "}
                        {lang === "ar" ? tx.timeAr : tx.timeEn}
                      </p>
                    </div>
                  </div>

                  <div className="text-end shrink-0">
                    <span
                      className={`block text-xs sm:text-sm font-semibold tabular-nums ${
                        isPositive ? "text-emerald-400" : "text-zinc-100"
                      }`}
                    >
                      {isPositive ? "+" : "-"}
                      {formatPrice(Math.abs(tx.amountUsd))}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[10px] text-zinc-400 mt-0.5">
                      {tx.status === "completed" ? (
                        <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                      ) : (
                        <Clock className="w-3 h-3 text-zinc-400" />
                      )}
                      {tx.status === "completed"
                        ? copy.completedOrders
                        : copy.pendingOrders}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
