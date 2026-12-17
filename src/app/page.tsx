"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowUpLeft,
  ArrowUpRight,
  Check,
  CreditCard,
  Globe,
  ShieldCheck,
  Zap,
} from "lucide-react";
import { AdrenLogo } from "@/components/AdrenLogo";
import { useStore } from "@/context/StoreContext";
import { UI_COPY } from "@/data/translations";

const CONCEPTS = [
  {
    id: "v1" as const,
    href: "/v1",
    code: "01",
    nameAr: "الخزنة الزمردية — Emerald Vault",
    nameEn: "Emerald Vault — Fintech Trust",
    taglineAr:
      "بطاقات تذاكر ملموسة بنقوش جانبية (Keycards)، شريط علوي للرصيد، وبانر سحب أفقي.",
    taglineEn:
      "Tactile ticket-notched digital keycards, emerald wallet dock, and swipeable trust banners.",
    palette: ["#0A0E14", "#121821", "#10B981", "#F8FAFC"],
    highlightsAr: [
      "بطاقات بفتحات جانبية وفاصل متقطع",
      "شريط تنقل سفلي عائم مع تبويب API",
      "طابع بنكي موثوق ومريح للعين",
    ],
    highlightsEn: [
      "Ticket-notched keycards with dashed divider",
      "Frosted floating 5-tab mobile dock + API tab",
      "Clean fintech trust & clarity hierarchy",
    ],
    borderHover: "hover:border-emerald-500/45",
    badgeClass: "bg-emerald-500/12 text-emerald-400 border-emerald-500/25",
    ctaClass: "bg-emerald-500 text-[#052E1C] group-hover:bg-emerald-400",
  },
  {
    id: "v2" as const,
    href: "/v2",
    code: "02",
    nameAr: "أونيكس أحادي — Monochrome Onyx",
    nameEn: "Monochrome Onyx — Studio Minimal",
    taglineAr:
      "تصميم استوديو فائق البساطة بهيكل أوبسيديان أحادي يترك ألوان المنتجات تتألق بوضوح.",
    taglineEn:
      "Linear & Apple-inspired obsidian chrome letting product artwork pop effortlessly.",
    palette: ["#09090B", "#131316", "#FFFFFF", "#71717A"],
    highlightsAr: [
      "بنتو غير متماثل + صدارة المشترين المدمجة",
      "بطاقات بتدرجات داكنة كاملة بدون ضوضاء",
      "أزرار بيضاء نقية وشريط سفلي ممتد للحافة",
    ],
    highlightsEn: [
      "Asymmetric Bento hero + compact Top Buyers strip",
      "Full-bleed dark editorial product vignettes",
      "Pure white CTAs & edge-to-edge native tab bar",
    ],
    borderHover: "hover:border-white/30",
    badgeClass: "bg-white/10 text-zinc-100 border-white/15",
    ctaClass: "bg-white text-[#09090B] group-hover:bg-zinc-200",
  },
  {
    id: "v3" as const,
    href: "/v3",
    code: "03",
    nameAr: "السبج والقرمزي — Obsidian Precision",
    nameEn: "Obsidian & Crimson — Pro Esports",
    taglineAr:
      "واجهة متجر ألعاب عالية التباين مع لوحة شحن فوري بالـ ID مدمجة في الأعلى مباشرة.",
    taglineEn:
      "High-contrast gaming precision featuring an inline Instant ID Top-Up express engine.",
    palette: ["#0B0B0E", "#14141A", "#E11D48", "#E4E4E7"],
    highlightsAr: [
      "لوحة تحقق وشحن فوري بالـ ID أعلى الصفحة",
      "تصنيفات بعدّاد عناصر + شريط الأكثر مبيعاً",
      "شبكة كثيفة (عمودان للموبايل / 4 للديسكتوب)",
    ],
    highlightsEn: [
      "Inline Instant ID Top-Up & player verifier",
      "Counted category pills & Best Sellers carousel",
      "Dense 2-col mobile / 4-col desktop grid",
    ],
    borderHover: "hover:border-rose-500/45",
    badgeClass: "bg-rose-500/12 text-rose-400 border-rose-500/25",
    ctaClass: "bg-rose-600 text-white group-hover:bg-rose-500",
  },
  {
    id: "v4" as const,
    href: "/v4",
    code: "04",
    nameAr: "بطاقات الخزنة المعدنية — Metal Pass",
    nameEn: "Metal Pass — Executive Terminal",
    taglineAr:
      "بطاقات رقمية معدنية فائقة السلاسة (60fps) بتفاصيل متقنة، تفاعل فوري بالباقات، وشاشة دخول منقسمة أصلية.",
    taglineEn:
      "60fps hardware-grade metallic passes with live-updating checkout tiers, command hero, and split Vault Auth.",
    palette: ["#050811", "#0B111E", "#10B981", "#2563EB"],
    highlightsAr: [
      "بطاقات معدنية بدون ثقل Blur لتمرير سلس 60fps على الهواتف",
      "تحديث فوري للبطاقة حسب الباقة + تبديل شبكة/قائمة",
      "شاشة تسجيل دخول منقسمة أصلية مع بطاقة ADREN Metal",
    ],
    highlightsEn: [
      "Zero-blur GPU cards engineered for 60fps mobile scrolling",
      "Live-updating tier pass showcase + Grid/List switch",
      "Original split Vault Auth with ADREN Metal Pass preview",
    ],
    borderHover: "hover:border-emerald-500/55",
    badgeClass: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
    ctaClass: "bg-emerald-500 text-[#052E1C] group-hover:bg-emerald-400",
  },
];

export default function IndexPage() {
  const { lang, currency, toggleLang, toggleCurrency, walletBalanceUsd, formatPrice } =
    useStore();
  const copy = UI_COPY[lang];
  const ArrowIcon = lang === "ar" ? ArrowUpLeft : ArrowUpRight;

  return (
    <div
      className="min-h-dvh bg-[#09090B] text-zinc-50 flex flex-col"
      dir={lang === "ar" ? "rtl" : "ltr"}
    >
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-white/[0.08] bg-[#09090B]/90 backdrop-blur-md">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <AdrenLogo variant="v1" size={34} />
            <div>
              <h1 className="text-sm sm:text-base font-bold leading-tight">
                {copy.brandName}
              </h1>
              <p className="text-[10px] font-mono tracking-widest text-zinc-400">
                {copy.brandSub} · PROTOTYPE LAB
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden md:inline-flex items-center rounded-lg border border-white/[0.08] bg-[#131316] px-2.5 py-1.5 text-[11px] font-mono text-zinc-300 tabular-nums">
              {copy.exchangeLabel}
            </span>

            <button
              type="button"
              onClick={toggleCurrency}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#131316] px-2.5 py-1.5 text-xs font-semibold tabular-nums hover:border-white/25 transition-colors"
            >
              <CreditCard className="w-3.5 h-3.5 text-zinc-400" />
              <span>{currency === "USD" ? "USD $" : "SYP ل.س"}</span>
            </button>

            <button
              type="button"
              onClick={toggleLang}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#131316] px-2.5 py-1.5 text-xs font-semibold hover:border-white/25 transition-colors"
            >
              <Globe className="w-3.5 h-3.5 text-zinc-400" />
              <span>{lang === "ar" ? "EN" : "عربي"}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main */}
      <main className="flex-1 mx-auto w-full max-w-6xl px-4 sm:px-6 py-8 sm:py-12 space-y-8">
        {/* Intro */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 border-b border-white/[0.08] pb-7">
          <div className="space-y-2.5 max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-[#131316] px-3 py-1 text-[11px] font-medium text-zinc-300">
              <Zap className="w-3.5 h-3.5 text-emerald-400" />
              <span>
                {lang === "ar"
                  ? "3 توجهات تصميمية مستقلة — تجربة تفاعلية حية"
                  : "3 Distinct Architectural Directions — Live Interactive Prototypes"}
              </span>
            </div>
            <h2 className="text-2xl sm:text-4xl font-bold tracking-tight">
              {lang === "ar"
                ? "اختر الهوية البصرية لمتجر أدرين"
                : "Select the Design Direction for ADREN STORE"}
            </h2>
            <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
              {lang === "ar"
                ? "كل نسخة تملك بنية تخطيط وبطاقات وهوية مختلفة بالكامل، مع حالة تفاعلية موحدة للغة (RTL/LTR)، العملة (USD/SYP)، الشحن السريع، المحفظة، والطلبات."
                : "Each route features a distinct card geometry, hero composition, and visual architecture powered by shared live state for AR/EN, USD/SYP, instant verification, wallet, and orders."}
            </p>
          </div>

          <div className="rounded-xl border border-white/[0.08] bg-[#131316] px-4 py-3 flex items-center gap-3 shrink-0">
            <ShieldCheck className="w-5 h-5 text-emerald-400" />
            <div>
              <span className="block text-[11px] text-zinc-400">
                {lang === "ar" ? "رصيد المحفظة التجريبي" : "Shared Demo Wallet"}
              </span>
              <span className="text-sm font-bold tabular-nums">
                {formatPrice(walletBalanceUsd)}
              </span>
            </div>
          </div>
        </div>

        {/* Concept Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
          {CONCEPTS.map((c) => (
            <Link
              key={c.id}
              href={c.href}
              className={`group rounded-2xl border border-white/[0.09] bg-[#131316] p-5 flex flex-col justify-between gap-5 transition-all ${c.borderHover}`}
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <AdrenLogo variant={c.id} size={32} />
                    <span
                      className={`inline-flex items-center rounded-md border px-2 py-0.5 font-mono text-[11px] font-semibold ${c.badgeClass}`}
                    >
                      /{c.id}
                    </span>
                  </div>

                  {/* Color Swatches */}
                  <div className="flex items-center gap-1">
                    {c.palette.map((hex) => (
                      <span
                        key={hex}
                        title={hex}
                        className="w-4 h-4 rounded-full border border-white/15"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <h3 className="text-base sm:text-lg font-bold">
                    {lang === "ar" ? c.nameAr : c.nameEn}
                  </h3>
                  <p className="text-xs text-zinc-400 leading-relaxed">
                    {lang === "ar" ? c.taglineAr : c.taglineEn}
                  </p>
                </div>

                <ul className="space-y-2 pt-1">
                  {(lang === "ar" ? c.highlightsAr : c.highlightsEn).map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2 text-xs text-zinc-300"
                    >
                      <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between">
                <span className="text-xs font-mono text-zinc-400">
                  {lang === "ar" ? `معاينة النسخة ${c.code}` : `Inspect Concept ${c.code}`}
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${c.ctaClass}`}
                >
                  <span>{lang === "ar" ? "فتح النسخة" : "Open View"}</span>
                  <ArrowIcon className="w-3.5 h-3.5" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </main>
    </div>
  );
}
