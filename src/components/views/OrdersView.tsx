"use client";

import React, { useState } from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import { Check, CheckCircle2, Clock, Copy, KeyRound } from "lucide-react";
import { ThemeVersion } from "@/types/store";
import { PAYMENT_METHODS } from "@/data/mockData";
import { UI_COPY } from "@/data/translations";
import { useStore } from "@/context/StoreContext";

export function OrdersView({ variant }: { variant: ThemeVersion }) {
  const { lang, orders, formatPrice, showToast } = useStore();
  const copy = UI_COPY[lang];

  const [filter, setFilter] = useState<"all" | "completed" | "pending">("all");
  const [copiedOrderId, setCopiedOrderId] = useState<string | null>(null);

  const filtered = orders.filter((o) => {
    if (filter === "all") return true;
    if (filter === "completed") return o.status === "completed";
    return o.status !== "completed";
  });

  const handleCopy = async (id: string, code: string) => {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      // mock clipboard
    }
    setCopiedOrderId(id);
    showToast(
      lang === "ar" ? "تم نسخ الكود الرقمي" : "Digital voucher code copied"
    );
    setTimeout(() => setCopiedOrderId(null), 1600);
  };

  const cardClass =
    variant === "v4"
      ? "bg-[#0B0B0F] border-white/[0.09]"
      : variant === "v1"
      ? "bg-[#121821] border-[#1F2937]"
      : variant === "v2"
      ? "bg-[#131316] border-white/[0.08]"
      : "bg-[#14141A] border-[#272732]";

  const subCardClass =
    variant === "v4"
      ? "bg-[#050507] border-white/[0.08]"
      : variant === "v1"
      ? "bg-[#0A0E14] border-[#1F2937]"
      : variant === "v2"
      ? "bg-[#09090B] border-white/[0.08]"
      : "bg-[#0B0B0E] border-[#272732]";

  const pillBgClass =
    variant === "v4" || variant === "v2"
      ? "bg-white"
      : variant === "v1"
      ? "bg-emerald-500"
      : "bg-rose-600";

  const activeTextClass =
    variant === "v4" || variant === "v2"
      ? "text-[#050507] font-semibold"
      : variant === "v1"
      ? "text-[#052E1C] font-semibold"
      : "text-white font-semibold";

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-bold">{copy.ordersTab}</h2>
          <p className="text-xs text-zinc-400">
            {lang === "ar"
              ? "سجل طلبات الشحن والأكواد الرقمية الخاصة بك"
              : "Live history of your top-ups and digital voucher keys"}
          </p>
        </div>

        {/* Shared-element layoutId Spring Filter Tabs */}
        <div className={`inline-flex rounded-xl border p-1 gap-1 relative ${cardClass}`}>
          {(
            [
              { id: "all", label: copy.allOrders },
              { id: "completed", label: copy.completedOrders },
              { id: "pending", label: copy.pendingOrders },
            ] as const
          ).map((tab) => {
            const isActive = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`relative rounded-lg px-3 py-1.5 text-xs transition-colors z-10 ${
                  isActive ? activeTextClass : "text-zinc-400 hover:text-white"
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId={`orders-filter-${variant}`}
                    transition={{ type: "spring", stiffness: 460, damping: 34 }}
                    className={`absolute inset-0 rounded-lg -z-10 ${pillBgClass}`}
                  />
                )}
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-3">
        {filtered.map((order) => {
          const method = PAYMENT_METHODS.find((m) => m.id === order.paymentMethod);
          const isCompleted = order.status === "completed";
          return (
            <div
              key={order.id}
              className={`rounded-2xl border p-4 space-y-3 ${cardClass}`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <Image
                    src={order.image}
                    alt={lang === "ar" ? order.productNameAr : order.productNameEn}
                    width={44}
                    height={44}
                    className="w-11 h-11 rounded-xl border border-white/10 shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        dir="ltr"
                        className="font-mono text-[11px] text-zinc-400 inline-block"
                      >
                        #{order.id}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium border ${
                          isCompleted
                            ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                            : "bg-white/[0.05] text-zinc-300 border-white/10"
                        }`}
                      >
                        {isCompleted ? (
                          <CheckCircle2 className="w-3 h-3" />
                        ) : (
                          <Clock className="w-3 h-3" />
                        )}
                        {isCompleted ? copy.completedOrders : copy.pendingOrders}
                      </span>
                    </div>
                    <h4 className="text-sm font-semibold truncate mt-0.5">
                      {lang === "ar" ? order.productNameAr : order.productNameEn}
                    </h4>
                    <p className="text-xs text-zinc-400">
                      <span className="[unicode-bidi:isolate]">
                        {lang === "ar" ? order.packageLabelAr : order.packageLabelEn}
                      </span>{" "}
                      ·{" "}
                      <span className="[unicode-bidi:isolate]">
                        {lang === "ar" ? method?.nameAr : method?.nameEn}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="text-end shrink-0">
                  <span className="block text-sm font-bold tabular-nums">
                    {formatPrice(order.priceUsd)}
                  </span>
                  <span className="text-[11px] text-zinc-400">
                    {lang === "ar" ? order.createdAtAr : order.createdAtEn}
                  </span>
                </div>
              </div>

              {(order.targetValue || order.voucherCode) && (
                <div
                  className={`rounded-xl border px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 ${subCardClass}`}
                >
                  {order.targetValue ? (
                    <div className="text-xs text-zinc-300 flex items-center gap-2">
                      <span dir="ltr" className="text-zinc-400">
                        ID / Target:
                      </span>
                      <span
                        dir="ltr"
                        className="font-mono font-medium inline-block [unicode-bidi:isolate]"
                      >
                        {order.targetValue}
                      </span>
                      {order.verifiedPlayerName && (
                        <span
                          dir="ltr"
                          className="text-[11px] text-emerald-400 inline-block"
                        >
                          ({order.verifiedPlayerName})
                        </span>
                      )}
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 text-xs">
                      <KeyRound className="w-3.5 h-3.5 text-emerald-400" />
                      <code
                        dir="ltr"
                        className="font-mono font-semibold text-emerald-300 tracking-wide"
                      >
                        {order.voucherCode}
                      </code>
                    </div>
                  )}

                  {order.voucherCode && (
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.94 }}
                      onClick={() => handleCopy(order.id, order.voucherCode!)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] hover:bg-white/[0.09] px-2.5 py-1 text-[11px] font-medium transition-colors"
                    >
                      {copiedOrderId === order.id ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-400" />
                          <span>{copy.copied}</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>{copy.copyCode}</span>
                        </>
                      )}
                    </motion.button>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
