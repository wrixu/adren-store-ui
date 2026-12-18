"use client";

import React from "react";
import { ShieldCheck, TrendingUp } from "lucide-react";
import { UI_COPY } from "@/data/translations";
import { useStore } from "@/context/StoreContext";
import { getVipTierMeta } from "@/lib/pricing";
import { StoreShell } from "@/components/layout/StoreShell";
import type { TopBuyerRecord } from "@/types/store";

export function LeaderboardClient({ buyers }: { buyers: TopBuyerRecord[] }) {
  const { lang, formatPrice } = useStore();
  const copy = UI_COPY[lang];
  const isAr = lang === "ar";

  const rankBadgeClass = (rank: number) => {
    if (rank === 1) return "bg-white text-[#050507] font-bold";
    if (rank <= 3) return "bg-emerald-500/20 text-emerald-300 border border-emerald-500/35 font-semibold";
    return "bg-white/[0.04] text-zinc-400 border border-white/[0.07] font-medium";
  };

  return (
    <StoreShell>
      <div className="space-y-4">
        <div className="rounded-2xl border border-white/[0.09] bg-[#0B0B0F] p-5 flex items-center justify-between gap-4">
          <div>
            <h1 className="text-base sm:text-lg font-bold">{copy.leaderboardTitle}</h1>
            <p className="text-xs text-zinc-400 mt-0.5">{copy.leaderboardSub}</p>
          </div>
          <div className="hidden sm:flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-xs text-zinc-300">
            <TrendingUp className="w-4 h-4 text-emerald-400" />
            <span>{isAr ? "تحديث مباشر من قاعدة البيانات" : "Live Server Ranking"}</span>
          </div>
        </div>

        {buyers.length === 0 ? (
          <div className="rounded-2xl border border-white/[0.08] bg-[#0B0B0F] p-10 text-center text-xs text-zinc-400">
            {isAr
              ? "ستظهر قائمة الصدارة فور إتمام أول الطلبات الفعلية في المتجر."
              : "Leaderboard entries will populate automatically after completed store orders."}
          </div>
        ) : (
          <div className="rounded-2xl border border-white/[0.09] bg-[#0B0B0F] p-4 space-y-2.5">
            {buyers.map((buyer) => {
              const vip = getVipTierMeta(buyer.vip_tier, lang);
              return (
                <div
                  key={buyer.rank}
                  className="rounded-xl border border-white/[0.08] bg-[#050507] px-3.5 py-3 flex items-center justify-between gap-3"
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
                        className="font-mono text-xs sm:text-sm font-semibold truncate inline-block [unicode-bidi:isolate]"
                      >
                        {buyer.masked_handle}
                      </p>
                      <div className="flex items-center gap-2 text-[11px] text-zinc-400 flex-wrap">
                        <span
                          className={`inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded border ${vip.badgeClass}`}
                        >
                          <ShieldCheck className="w-2.5 h-2.5" />
                          {vip.label}
                        </span>
                        <span className="tabular-nums">
                          {buyer.orders_count} {copy.ordersCountLabel}
                        </span>
                      </div>
                    </div>
                  </div>

                  <span className="text-xs sm:text-sm font-bold tabular-nums shrink-0">
                    {formatPrice(buyer.total_spent_usd)}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </StoreShell>
  );
}
