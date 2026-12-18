"use client";

import React from "react";
import { ShieldCheck, TrendingUp } from "lucide-react";
import { ThemeVersion } from "@/types/store";
import { TOP_BUYERS } from "@/data/mockData";
import { UI_COPY } from "@/data/translations";
import { useStore } from "@/context/StoreContext";

export function TopBuyersView({ variant }: { variant: ThemeVersion }) {
  const { lang, formatPrice } = useStore();
  const copy = UI_COPY[lang];

  const cardClass =
    variant === "v4"
      ? "bg-[#0B0B0F] border-white/[0.09]"
      : variant === "v1"
      ? "bg-[#121821] border-[#1F2937]"
      : variant === "v2"
      ? "bg-[#131316] border-white/[0.08]"
      : "bg-[#14141A] border-[#272732]";

  const rowClass =
    variant === "v4"
      ? "bg-[#050507] border-white/[0.08]"
      : variant === "v1"
      ? "bg-[#0A0E14] border-[#1F2937]"
      : variant === "v2"
      ? "bg-[#09090B] border-white/[0.08]"
      : "bg-[#0B0B0E] border-[#272732]";

  const rankBadgeClass = (rank: number) => {
    if (rank === 1) {
      return variant === "v4"
        ? "bg-white text-[#050507] font-bold"
        : variant === "v1"
        ? "bg-emerald-500 text-[#052E1C] font-bold"
        : variant === "v2"
        ? "bg-white text-[#09090B] font-bold"
        : "bg-rose-600 text-white font-bold";
    }
    if (rank <= 3) {
      return "bg-white/10 text-white border border-white/15 font-semibold";
    }
    return "bg-white/[0.04] text-zinc-400 border border-white/[0.07] font-medium";
  };

  return (
    <div className="space-y-4">
      <div className={`rounded-2xl border p-5 flex items-center justify-between gap-4 ${cardClass}`}>
        <div>
          <h2 className="text-base sm:text-lg font-bold">{copy.leaderboardTitle}</h2>
          <p className="text-xs text-zinc-400 mt-0.5">{copy.leaderboardSub}</p>
        </div>
        <div className="hidden sm:flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-xs text-zinc-300">
          <TrendingUp className="w-4 h-4 text-emerald-400" />
          <span>{lang === "ar" ? "تحديث مباشر كل ساعة" : "Updated hourly"}</span>
        </div>
      </div>

      {/* Top 3 Podium Cards (Zero gold/trophies - crisp numeric ranks) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {TOP_BUYERS.slice(0, 3).map((buyer) => (
          <div
            key={buyer.rank}
            className={`rounded-2xl border p-4 space-y-3 ${cardClass}`}
          >
            <div className="flex items-center justify-between">
              <span
                dir="ltr"
                className={`inline-flex items-center justify-center h-7 px-2.5 rounded-lg text-xs font-mono tabular-nums ${rankBadgeClass(
                  buyer.rank
                )}`}
              >
                #{buyer.rank}
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] text-emerald-400">
                <ShieldCheck className="w-3.5 h-3.5" />
                {lang === "ar" ? buyer.tierAr : buyer.tierEn}
              </span>
            </div>

            <div>
              <p
                dir="ltr"
                className="font-mono text-sm font-semibold inline-block [unicode-bidi:isolate]"
              >
                {buyer.maskedHandle}
              </p>
              <p className="text-[11px] text-zinc-400 mt-0.5 flex items-center gap-1.5 flex-wrap">
                <span className="[unicode-bidi:isolate]">
                  {lang === "ar" ? buyer.favoriteCategoryAr : buyer.favoriteCategoryEn}
                </span>
                <span>·</span>
                <span className="[unicode-bidi:isolate] tabular-nums">
                  {buyer.ordersCount} {copy.ordersCountLabel}
                </span>
              </p>
            </div>

            <div className={`rounded-xl border px-3 py-2 flex items-center justify-between ${rowClass}`}>
              <span className="text-[11px] text-zinc-400">{copy.totalSpendLabel}</span>
              <span className="text-sm font-bold tabular-nums">
                {formatPrice(buyer.totalSpentUsd)}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Remaining Ranks Table */}
      <div className={`rounded-2xl border p-4 space-y-2 ${cardClass}`}>
        {TOP_BUYERS.slice(3).map((buyer) => (
          <div
            key={buyer.rank}
            className={`rounded-xl border px-3.5 py-2.5 flex items-center justify-between gap-3 ${rowClass}`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <span
                dir="ltr"
                className={`inline-flex items-center justify-center w-8 h-7 rounded-lg text-xs font-mono tabular-nums shrink-0 ${rankBadgeClass(
                  buyer.rank
                )}`}
              >
                #{buyer.rank}
              </span>
              <div className="min-w-0">
                <p
                  dir="ltr"
                  className="font-mono text-xs sm:text-sm font-semibold truncate inline-block max-w-full [unicode-bidi:isolate]"
                >
                  {buyer.maskedHandle}
                </p>
                <p className="text-[11px] text-zinc-400 flex items-center gap-1.5 flex-wrap">
                  <span className="[unicode-bidi:isolate]">
                    {lang === "ar" ? buyer.tierAr : buyer.tierEn}
                  </span>
                  <span>·</span>
                  <span className="[unicode-bidi:isolate] tabular-nums">
                    {buyer.ordersCount} {copy.ordersCountLabel}
                  </span>
                </p>
              </div>
            </div>

            <div className="text-end shrink-0">
              <span className="block text-xs sm:text-sm font-semibold tabular-nums">
                {formatPrice(buyer.totalSpentUsd)}
              </span>
              <span className="text-[10px] text-zinc-400 tabular-nums">
                {copy.streakLabel}: {buyer.streakDays}
                {copy.daysSuffix}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
