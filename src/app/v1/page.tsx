"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  BarChart3,
  ChevronLeft,
  ChevronRight,
  Code2,
  CreditCard,
  Globe,
  Package,
  Plus,
  ReceiptText,
  Search,
  ShieldCheck,
  Store,
  User,
  Wallet,
  Zap,
} from "lucide-react";
import { ActiveTab, Product } from "@/types/store";
import { CATEGORIES, PRODUCTS } from "@/data/mockData";
import { UI_COPY } from "@/data/translations";
import { useStore } from "@/context/StoreContext";
import { AdrenLogo } from "@/components/AdrenLogo";
import { QuickOrderModal } from "@/components/QuickOrderModal";
import { WalletView } from "@/components/views/WalletView";
import { OrdersView } from "@/components/views/OrdersView";
import { TopBuyersView } from "@/components/views/TopBuyersView";
import { V1AccountView, V1ApiView } from "@/components/views/V1ApiAccountViews";

const HERO_SLIDES = [
  {
    id: "instant",
    badgeAr: "تنفيذ مؤتمت خلال ثوانٍ",
    badgeEn: "Automated Sub-15s Delivery",
    titleAr: "شحن فوري للألعاب والبطاقات الرقمية دون انتظار",
    titleEn: "Instant Digital Fulfillment Built for Speed & Reliability",
    descAr: "ربط مباشر بالـ API لمخزون مضمون على مدار الساعة مع تسليم فوري للأكواد.",
    descEn: "Direct API inventory guarantees immediate delivery for Player IDs & gift codes 24/7.",
    accent: "text-emerald-400",
    pillBg: "bg-emerald-500/10 border-emerald-500/25 text-emerald-400",
  },
  {
    id: "guarantee",
    badgeAr: "ضمان الخزنة الزمردية 100%",
    badgeEn: "100% Vault Replacement Guarantee",
    titleAr: "حماية كاملة لكل معاملة واستبدال فوري لأي كود",
    titleEn: "Full Escrow Protection & Instant Code Replacement",
    descAr: "جميع البطاقات أصلية ومصدرها رسمي وموثّق مع استرجاع تلقائي لرصيد المحفظة.",
    descEn: "Verified official keys backed by instant wallet credit protection on every order.",
    accent: "text-emerald-400",
    pillBg: "bg-emerald-500/10 border-emerald-500/25 text-emerald-400",
  },
  {
    id: "payments",
    badgeAr: "USDT · Binance · شام كاش · سيريتل",
    badgeEn: "USDT · Binance · Sham & Syriatel Cash",
    titleAr: "بوابات دفع محلية وعالمية بتحويل فوري للعملة",
    titleEn: "Local & Crypto Funding with Live SYP / USD Conversion",
    descAr: "إيداع تلقائي بالعملات الرقمية أو تأكيد سريع عبر وسائل الدفع المحلية.",
    descEn: "Auto-confirmed crypto gateways alongside fast local Syrian payment channels.",
    accent: "text-slate-200",
    pillBg: "bg-white/[0.06] border-white/10 text-slate-200",
  },
];

export default function V1EmeraldVaultPage() {
  const {
    lang,
    currency,
    toggleLang,
    toggleCurrency,
    walletBalanceUsd,
    formatPrice,
    selectedCategory,
    setSelectedCategory,
    searchQuery,
    setSearchQuery,
    filteredProducts,
  } = useStore();
  const copy = UI_COPY[lang];

  const [activeTab, setActiveTab] = useState<ActiveTab>("store");
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [heroIndex, setHeroIndex] = useState(0);

  const mobileDockTabs: {
    id: ActiveTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: "store", label: copy.storeTab, icon: Store },
    { id: "wallet", label: copy.walletLabel, icon: Wallet },
    { id: "orders", label: copy.ordersTab, icon: ReceiptText },
    { id: "api", label: copy.apiTab, icon: Code2 },
    { id: "account", label: copy.accountTab, icon: User },
  ];

  const desktopTabs: { id: ActiveTab; label: string }[] = [
    { id: "store", label: copy.storeTab },
    { id: "wallet", label: copy.walletLabel },
    { id: "orders", label: copy.ordersTab },
    { id: "top_buyers", label: copy.topBuyersTab },
    { id: "api", label: copy.apiTab },
    { id: "account", label: copy.accountTab },
  ];

  return (
    <div
      className="min-h-dvh bg-[#0A0E14] text-slate-50 pb-24 md:pb-10"
      dir={lang === "ar" ? "rtl" : "ltr"}
    >
      {/* Sticky Fintech Header */}
      <header className="sticky top-0 z-30 border-b border-[#1F2937] bg-[#0A0E14]/90 backdrop-blur-xl">
        <div className="mx-auto max-w-6xl px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-2">
          {/* Brand */}
          <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 shrink-0">
            <Link href="/" title={copy.backToIndex} className="shrink-0">
              <AdrenLogo variant="v1" size={30} className="sm:w-[34px] sm:h-[34px]" />
            </Link>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-[13px] sm:text-base font-bold whitespace-nowrap">
                  {copy.brandName}
                </span>
                <span className="hidden sm:inline-flex items-center rounded border border-emerald-500/25 bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-mono font-semibold text-emerald-400">
                  VAULT
                </span>
              </div>
              <p className="hidden sm:block text-[10px] text-slate-400 font-mono tabular-nums whitespace-nowrap">
                {copy.exchangeLabel}
              </p>
            </div>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-1 rounded-xl border border-[#1F2937] bg-[#121821] p-1">
            {desktopTabs.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  activeTab === t.id
                    ? "bg-emerald-500 text-[#052E1C] font-semibold"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                {t.label}
              </button>
            ))}
          </nav>

          {/* Controls + Emerald Wallet Pill */}
          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleLang}
              className="rounded-lg border border-[#1F2937] bg-[#121821] px-2 sm:px-2.5 py-1.5 text-[11px] font-semibold text-slate-200 hover:border-emerald-500/40 transition-colors inline-flex items-center gap-1 whitespace-nowrap"
            >
              <Globe className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-slate-400" />
              <span>{lang === "ar" ? "EN" : "AR"}</span>
            </button>

            <button
              type="button"
              onClick={toggleCurrency}
              className="rounded-lg border border-[#1F2937] bg-[#121821] px-2 sm:px-2.5 py-1.5 text-[11px] font-semibold tabular-nums text-slate-200 hover:border-emerald-500/40 transition-colors inline-flex items-center gap-1 whitespace-nowrap"
            >
              <CreditCard className="w-3.5 h-3.5 text-slate-400 hidden sm:inline" />
              <span>{currency}</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("wallet")}
              className="rounded-full border border-emerald-500/35 bg-emerald-500/12 px-2.5 sm:px-3 py-1.5 text-[11px] sm:text-xs font-bold text-emerald-300 tabular-nums inline-flex items-center gap-1 sm:gap-1.5 hover:bg-emerald-500/20 transition-colors whitespace-nowrap"
            >
              <Wallet className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>{formatPrice(walletBalanceUsd)}</span>
            </button>
          </div>
        </div>
        {/* Mobile Slim Exchange-Rate Strip */}
        <div className="flex sm:hidden items-center justify-between border-t border-[#1F2937]/80 px-3 py-1 text-[10px] text-slate-400 tabular-nums">
          <span className="font-mono">{copy.exchangeLabel}</span>
          <span className="text-emerald-400 font-medium">
            {lang === "ar" ? "توصيل فوري 24/7" : "Instant Delivery 24/7"}
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-3.5 sm:px-6 pt-5 space-y-5">
        {activeTab === "store" && (
          <>
            {/* Horizontal Swipeable Hero Banner */}
            <section className="space-y-2.5">
              <div className="flex overflow-x-auto snap-x snap-mandatory no-scrollbar gap-3 sm:grid sm:grid-cols-3 sm:overflow-visible">
                {HERO_SLIDES.map((slide, idx) => (
                  <div
                    key={slide.id}
                    onClick={() => setHeroIndex(idx)}
                    className={`min-w-[88%] sm:min-w-0 snap-center rounded-2xl border p-4 sm:p-5 transition-colors cursor-pointer ${
                      heroIndex === idx
                        ? "border-emerald-500/35 bg-[#121821]"
                        : "border-[#1F2937] bg-[#121821]/80 hover:border-slate-700"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${slide.pillBg}`}
                      >
                        <ShieldCheck className="w-3 h-3" />
                        <span>{lang === "ar" ? slide.badgeAr : slide.badgeEn}</span>
                      </span>
                      <span className="font-mono text-[10px] text-slate-500">
                        0{idx + 1}
                      </span>
                    </div>
                    <h2 className="text-sm sm:text-base font-bold text-slate-50 leading-snug">
                      {lang === "ar" ? slide.titleAr : slide.titleEn}
                    </h2>
                    <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                      {lang === "ar" ? slide.descAr : slide.descEn}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            {/* Search + Top Buyers Quick Strip */}
            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3.5" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={copy.searchPlaceholder}
                  className="w-full rounded-xl border border-[#1F2937] bg-[#121821] ps-10 pe-4 py-2.5 text-xs sm:text-sm text-slate-100 placeholder:text-slate-500 outline-none focus:border-emerald-500/50 transition-colors"
                />
              </div>
              <button
                type="button"
                onClick={() => setActiveTab("top_buyers")}
                className="rounded-xl border border-[#1F2937] bg-[#121821] px-4 py-2.5 text-xs font-semibold text-slate-200 hover:border-emerald-500/40 inline-flex items-center justify-between sm:justify-center gap-2 transition-colors shrink-0"
              >
                <span className="inline-flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-emerald-400" />
                  <span>{copy.topBuyersTab}</span>
                </span>
                {lang === "ar" ? (
                  <ChevronLeft className="w-3.5 h-3.5 text-slate-400" />
                ) : (
                  <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                )}
              </button>
            </div>

            {/* Category Pills */}
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
              {CATEGORIES.map((cat) => {
                const isActive = selectedCategory === cat.id;
                const count =
                  cat.id === "all"
                    ? PRODUCTS.length
                    : PRODUCTS.filter((p) => p.category === cat.id).length;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`shrink-0 rounded-xl border px-3.5 py-2 text-xs font-medium transition-colors inline-flex items-center gap-1.5 ${
                      isActive
                        ? "border-emerald-500 bg-emerald-500 text-[#052E1C] font-semibold"
                        : "border-[#1F2937] bg-[#121821] text-slate-300 hover:border-slate-600"
                    }`}
                  >
                    <span>{lang === "ar" ? cat.labelAr : cat.labelEn}</span>
                    <span
                      className={`text-[10px] font-mono tabular-nums ${
                        isActive ? "text-[#052E1C]/80" : "text-slate-500"
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Tactile Digital Keycards (Ticket-Notched Product Cards) */}
            {filteredProducts.length === 0 ? (
              <div className="rounded-2xl border border-[#1F2937] bg-[#121821] p-10 text-center space-y-3">
                <Package className="w-8 h-8 text-slate-500 mx-auto" />
                <h3 className="text-sm font-semibold">{copy.noResultsTitle}</h3>
                <p className="text-xs text-slate-400">{copy.noResultsBody}</p>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory("all");
                    setSearchQuery("");
                  }}
                  className="rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-[#052E1C]"
                >
                  {copy.resetFilters}
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
                {filteredProducts.map((product) => {
                  const defaultPkg =
                    product.packages.find(
                      (pk) => pk.id === product.defaultPackageId
                    ) || product.packages[0];

                  return (
                    <div
                      key={product.id}
                      onClick={() => setSelectedProduct(product)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          setSelectedProduct(product);
                        }
                      }}
                      className="group relative rounded-2xl border border-[#1F2937] bg-[#121821] overflow-hidden cursor-pointer transition-all hover:border-emerald-500/45 hover:-translate-y-0.5 flex flex-col justify-between"
                    >
                      {/* Top Matte Colored Brand Zone */}
                      <div
                        className="p-4 space-y-3"
                        style={{
                          background: `linear-gradient(180deg, ${product.surfaceTint} 0%, #121821 100%)`,
                        }}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-[#0A0E14]/70 px-2 py-0.5 text-[10px] font-medium text-slate-300 tabular-nums">
                            {defaultPkg.stock} {copy.inStock}
                          </span>
                          <span
                            className="inline-flex items-center gap-1 rounded-md border border-emerald-500/25 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-400"
                            title={copy.instant}
                          >
                            <Zap className="w-3 h-3" />
                            <span>
                              {lang === "ar"
                                ? product.deliverySpeedAr
                                : product.deliverySpeedEn}
                            </span>
                          </span>
                        </div>

                        <div className="flex items-center gap-3">
                          <Image
                            src={product.image}
                            alt={lang === "ar" ? product.nameAr : product.nameEn}
                            width={48}
                            height={48}
                            className="w-12 h-12 rounded-xl border border-white/10 shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="text-[10px] font-mono tracking-wider text-slate-400">
                              {product.brandTag}
                            </p>
                            <h3 className="text-sm font-bold text-slate-50 truncate">
                              {lang === "ar" ? product.nameAr : product.nameEn}
                            </h3>
                            <p className="text-[11px] text-slate-400 truncate mt-0.5">
                              {lang === "ar"
                                ? defaultPkg.labelAr
                                : defaultPkg.labelEn}
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Ticket Semicircular Side Notches + Dashed Divider */}
                      <div className="relative flex items-center bg-[#0E131B]">
                        <span className="w-4 h-4 rounded-full bg-[#0A0E14] border border-[#1F2937] -ms-2 shrink-0" />
                        <div className="flex-1 border-t border-dashed border-[#273446]" />
                        <span className="w-4 h-4 rounded-full bg-[#0A0E14] border border-[#1F2937] -me-2 shrink-0" />
                      </div>

                      {/* Dark Matte Bottom Price Dock */}
                      <div className="bg-[#0E131B] px-4 py-3 flex items-center justify-between gap-2">
                        <div>
                          <span className="block text-[10px] text-slate-400">
                            {lang === "ar" ? "يبدأ من" : "From"}
                          </span>
                          <span className="text-base font-bold tabular-nums text-white">
                            {formatPrice(defaultPkg.priceUsd)}
                          </span>
                        </div>
                        <button
                          type="button"
                          aria-label={copy.buyNow}
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedProduct(product);
                          }}
                          className="w-9 h-9 rounded-xl bg-emerald-500 text-[#052E1C] flex items-center justify-center hover:bg-emerald-400 active:scale-95 transition-all shrink-0"
                        >
                          <Plus className="w-4 h-4 stroke-[2.5]" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}

        {activeTab === "wallet" && <WalletView variant="v1" />}
        {activeTab === "orders" && <OrdersView variant="v1" />}
        {activeTab === "top_buyers" && <TopBuyersView variant="v1" />}
        {activeTab === "api" && <V1ApiView />}
        {activeTab === "account" && <V1AccountView />}
      </main>

      {/* Sleek Floating Frosted-Glass Bottom Navigation Dock on Mobile */}
      <nav className="fixed bottom-3 inset-x-3 z-30 md:hidden rounded-2xl border border-white/10 bg-[#121821]/85 backdrop-blur-xl px-2 py-1.5 shadow-2xl">
        <div className="grid grid-cols-5 gap-1">
          {mobileDockTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex flex-col items-center justify-center gap-1 rounded-xl py-1.5 text-[10px] font-medium transition-colors ${
                  isActive
                    ? "bg-emerald-500/15 text-emerald-400 font-semibold"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                <Icon className="w-4 h-4" />
                <span className="truncate max-w-full">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Quick Order Sheet */}
      <QuickOrderModal
        product={selectedProduct}
        variant="v1"
        onClose={() => setSelectedProduct(null)}
        onGoToOrders={() => setActiveTab("orders")}
      />
    </div>
  );
}
