"use client";

import React, { useState } from "react";
import {
  Check,
  Copy,
  Key,
  Server,
  ShieldCheck,
  Terminal,
  BarChart3,
  User,
  Webhook,
} from "lucide-react";
import { ThemeVersion } from "@/types/store";
import { useStore } from "@/context/StoreContext";
import { UI_COPY } from "@/data/translations";
import { TopBuyersView } from "./TopBuyersView";

export function V1ApiView({ variant = "v1" }: { variant?: ThemeVersion }) {
  const { lang, showToast } = useStore();
  const [copiedKey, setCopiedKey] = useState(false);
  const mockKey = "adr_live_89f4c2a1e7d904b128c6a3f0";

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(mockKey);
    } catch {
      // mock
    }
    setCopiedKey(true);
    showToast(lang === "ar" ? "تم نسخ مفتاح API" : "Production API key copied");
    setTimeout(() => setCopiedKey(false), 1600);
  };

  const cardClass =
    variant === "v4"
      ? "border-white/[0.09] bg-[#0B0B0F]"
      : "border-[#1F2937] bg-[#121821]";
  const innerClass =
    variant === "v4"
      ? "border-white/[0.08] bg-[#050507]"
      : "border-[#1F2937] bg-[#0A0E14]";

  return (
    <div className="space-y-5">
      <div className={`rounded-2xl border p-5 space-y-4 ${cardClass}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-50">
              {lang === "ar" ? "واجهة برمجة الموزّعين (API)" : "Reseller Fulfillment API"}
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {lang === "ar" ? (
                <>
                  ربط مباشر للمتاجر وبوتات تيليجرام مع استجابة تحت{" "}
                  <span dir="ltr" className="inline-block font-mono">
                    350ms
                  </span>
                </>
              ) : (
                "Direct REST fulfillment for partner stores & Telegram bots (<350ms)"
              )}
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-400">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            {lang === "ar" ? "جميع العقد تعمل" : "All Systems Operational"}
          </span>
        </div>

        <div className={`rounded-xl border p-4 space-y-2 ${innerClass}`}>
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <Key className="w-3.5 h-3.5 text-emerald-400" />
              {lang === "ar" ? "مفتاح الإنتاج" : "Production Secret Key"}
            </span>
            <span dir="ltr" className="font-mono text-[11px] text-emerald-400">
              v1.4
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <code dir="ltr" className="font-mono text-xs sm:text-sm text-slate-100 truncate">
              {mockKey}
            </code>
            <button
              type="button"
              onClick={handleCopy}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-emerald-500/40 transition-colors shrink-0 ${cardClass}`}
            >
              {copiedKey ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span>{lang === "ar" ? "تم النسخ" : "Copied"}</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>{lang === "ar" ? "نسخ" : "Copy"}</span>
                </>
              )}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className={`rounded-xl border p-3.5 flex items-center gap-3 ${innerClass}`}>
            <Server className="w-4 h-4 text-emerald-400 shrink-0" />
            <div>
              <p className="text-xs font-semibold">
                {lang === "ar" ? "حد الطلبات" : "Rate Limit"}
              </p>
              <p dir="ltr" className="text-[11px] text-slate-400 tabular-nums inline-block">
                120 req/min · 99.98% SLA
              </p>
            </div>
          </div>
          <div className={`rounded-xl border p-3.5 flex items-center gap-3 ${innerClass}`}>
            <Webhook className="w-4 h-4 text-emerald-400 shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-semibold">Webhook Callback</p>
              <p dir="ltr" className="text-[11px] text-slate-400 font-mono truncate">
                https://api.adren.store/hooks/v1
              </p>
            </div>
          </div>
        </div>

        <div className={`rounded-xl border p-4 space-y-2 ${innerClass}`} dir="ltr">
          <div className="flex items-center gap-2 text-[11px] text-slate-400 font-mono">
            <Terminal className="w-3.5 h-3.5 text-emerald-400" />
            <span>POST https://api.adren.store/v1/orders</span>
          </div>
          <pre className="text-[11px] font-mono text-slate-300 overflow-x-auto leading-relaxed">
{`{
  "product_id": "pubg-660",
  "player_id": "5148920341",
  "currency": "USD",
  "idempotency_key": "ord_9482_x1"
}`}
          </pre>
        </div>
      </div>
    </div>
  );
}

export function V1AccountView() {
  const { lang, currency, toggleLang, toggleCurrency, walletBalanceUsd, formatPrice } =
    useStore();
  const copy = UI_COPY[lang];
  const [subSection, setSubSection] = useState<"profile" | "leaderboard">("leaderboard");

  return (
    <div className="space-y-5">
      {/* Sub-switcher inside Account so Top Buyers & Profile are both 1 tap */}
      <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#1F2937] bg-[#121821] p-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 font-bold text-sm">
            AK
          </div>
          <div>
            <div className="flex items-center gap-2">
              <p dir="ltr" className="text-sm font-bold [unicode-bidi:isolate]">
                @adren_kazem
              </p>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 px-2 py-0.5 text-[10px] font-medium text-emerald-400">
                <ShieldCheck className="w-3 h-3" />
                {lang === "ar" ? "موثّق" : "Verified"}
              </span>
            </div>
            <p className="text-xs text-slate-400 tabular-nums mt-0.5">
              {copy.walletLabel}: {formatPrice(walletBalanceUsd)}
            </p>
          </div>
        </div>

        <div className="inline-flex rounded-xl border border-[#1F2937] bg-[#0A0E14] p-1 gap-1">
          <button
            type="button"
            onClick={() => setSubSection("leaderboard")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs transition-colors ${
              subSection === "leaderboard"
                ? "bg-emerald-500 text-[#052E1C] font-semibold"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            <span>{copy.topBuyersTab}</span>
          </button>
          <button
            type="button"
            onClick={() => setSubSection("profile")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs transition-colors ${
              subSection === "profile"
                ? "bg-emerald-500 text-[#052E1C] font-semibold"
                : "text-slate-400 hover:text-white"
            }`}
          >
            <User className="w-3.5 h-3.5" />
            <span>{copy.accountTab}</span>
          </button>
        </div>
      </div>

      {subSection === "leaderboard" ? (
        <TopBuyersView variant="v1" />
      ) : (
        <div className="rounded-2xl border border-[#1F2937] bg-[#121821] p-5 space-y-3">
          <h3 className="text-sm font-semibold">
            {lang === "ar" ? "تفضيلات الحساب" : "Account Preferences"}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={toggleLang}
              className="rounded-xl border border-[#1F2937] bg-[#0A0E14] p-4 flex items-center justify-between text-start hover:border-emerald-500/40 transition-colors"
            >
              <div>
                <p className="text-xs text-slate-400">
                  {lang === "ar" ? "لغة الواجهة" : "Interface Language"}
                </p>
                <p className="text-sm font-semibold mt-0.5">
                  {lang === "ar" ? "العربية (RTL)" : "English (LTR)"}
                </p>
              </div>
              <span className="text-xs font-mono text-emerald-400">
                {lang === "ar" ? "تبديل" : "Switch"}
              </span>
            </button>

            <button
              type="button"
              onClick={toggleCurrency}
              className="rounded-xl border border-[#1F2937] bg-[#0A0E14] p-4 flex items-center justify-between text-start hover:border-emerald-500/40 transition-colors"
            >
              <div>
                <p className="text-xs text-slate-400">
                  {lang === "ar" ? "العملة الافتراضية" : "Display Currency"}
                </p>
                <p className="text-sm font-semibold mt-0.5 tabular-nums">
                  {currency === "USD" ? "USD ($)" : "SYP (ل.س)"}
                </p>
              </div>
              <span className="text-xs font-mono text-emerald-400">
                {lang === "ar" ? "تبديل" : "Switch"}
              </span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
