"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowUpDown,
  BarChart3,
  Check,
  ChevronLeft,
  ChevronRight,
  Code2,
  Globe,
  LayoutGrid,
  List,
  LogIn,
  Package,
  ReceiptText,
  Search,
  ShieldCheck,
  Store,
  UserCheck,
  Wallet,
  Zap,
} from "lucide-react";
import { ActiveTab, Product } from "@/types/store";
import { CATEGORIES, PRODUCTS } from "@/data/mockData";
import { UI_COPY } from "@/data/translations";
import { useStore } from "@/context/StoreContext";
import { AdrenLogo } from "@/components/AdrenLogo";
import {
  V4BrandEmblem,
  V4CollectibleCard,
  V4ListRow,
  getVisualConfig,
} from "@/components/v4/V4BrandArtwork";
import { V4AuthOverlay } from "@/components/v4/V4AuthOverlay";
import { V4ProductModal } from "@/components/v4/V4ProductModal";
import { WalletView } from "@/components/views/WalletView";
import { OrdersView } from "@/components/views/OrdersView";
import { TopBuyersView } from "@/components/views/TopBuyersView";
import { V1ApiView } from "@/components/views/V1ApiAccountViews";

const DEMO_OOS_PRODUCT: Product = {
  id: "perplexity-vault",
  category: "apps_ai",
  nameAr: "بيربلكسيتي برو — اشتراك سنوي",
  nameEn: "Perplexity Pro — 1 Year Vault",
  brandTag: "PERPLEXITY",
  subtitleAr: "اشتراك بحث ذكاء اصطناعي احترافي — قيد إعادة التزويد",
  subtitleEn: "Pro AI research pass — currently restocking",
  deliveryType: "auto_code",
  deliverySpeedAr: "نفد مؤقتاً",
  deliverySpeedEn: "Restocking",
  image: "/products/chatgpt.svg",
  accentHex: "#334155",
  surfaceTint: "#1E293B",
  defaultPackageId: "perp-1y",
  packages: [
    {
      id: "perp-1y",
      labelAr: "سنة كاملة Pro",
      labelEn: "1 Year Pro",
      priceUsd: 29.0,
      stock: 0,
    },
  ],
};

const FLAGSHIP_PASS_IDS = [
  "pubg-uc",
  "psn-us",
  "chatgpt-plus",
  "telegram-premium",
];

export default function V4MetalTerminalPage() {
  const {
    lang,
    currency,
    toggleLang,
    toggleCurrency,
    walletBalanceUsd,
    orders,
    formatPrice,
    selectedCategory,
    setSelectedCategory,
    searchQuery,
    setSearchQuery,
  } = useStore();
  const copy = UI_COPY[lang];
  const isAr = lang === "ar";

  const [activeTab, setActiveTab] = useState<ActiveTab>("store");
  const [heroSlide, setHeroSlide] = useState<number>(0);
  const [inStockOnly, setInStockOnly] = useState<boolean>(false);
  const [sortMode, setSortMode] = useState<"featured" | "price_asc" | "alpha">(
    "featured"
  );
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [authOpen, setAuthOpen] = useState<boolean>(false);
  const [signedInUser, setSignedInUser] = useState<string | null>(null);
  const [modalState, setModalState] = useState<{
    product: Product;
    outOfStock: boolean;
  } | null>(null);

  const allV4Products = useMemo(() => [...PRODUCTS, DEMO_OOS_PRODUCT], []);

  const flagshipPasses = useMemo(
    () =>
      FLAGSHIP_PASS_IDS.map((id) =>
        allV4Products.find((p) => p.id === id)
      ).filter(Boolean) as Product[],
    [allV4Products]
  );

  const activeHero = flagshipPasses[heroSlide] || flagshipPasses[0];
  const activeHeroCfg = getVisualConfig(activeHero.id);
  const activeHeroPkg =
    activeHero.packages.find((pk) => pk.id === activeHero.defaultPackageId) ||
    activeHero.packages[0];

  const displayedProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = allV4Products.filter((p) => {
      if (selectedCategory !== "all" && p.category !== selectedCategory) {
        return false;
      }
      if (inStockOnly && p.id === DEMO_OOS_PRODUCT.id) {
        return false;
      }
      if (!q) return true;
      return (
        p.nameAr.toLowerCase().includes(q) ||
        p.nameEn.toLowerCase().includes(q) ||
        p.brandTag.toLowerCase().includes(q) ||
        p.subtitleAr.toLowerCase().includes(q) ||
        p.subtitleEn.toLowerCase().includes(q)
      );
    });

    if (sortMode === "price_asc") {
      return [...list].sort((a, b) => {
        const pa =
          a.packages.find((x) => x.id === a.defaultPackageId)?.priceUsd ?? 0;
        const pb =
          b.packages.find((x) => x.id === b.defaultPackageId)?.priceUsd ?? 0;
        return pa - pb;
      });
    }
    if (sortMode === "alpha") {
      return [...list].sort((a, b) =>
        isAr
          ? a.nameAr.localeCompare(b.nameAr, "ar")
          : a.nameEn.localeCompare(b.nameEn, "en")
      );
    }
    return list;
  }, [allV4Products, selectedCategory, inStockOnly, searchQuery, sortMode, isAr]);

  const navTabs: {
    id: ActiveTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: "store", label: copy.storeTab, icon: Store },
    { id: "wallet", label: copy.walletLabel, icon: Wallet },
    { id: "orders", label: copy.ordersTab, icon: ReceiptText },
    { id: "top_buyers", label: copy.topBuyersTab, icon: BarChart3 },
    { id: "api", label: copy.apiTab, icon: Code2 },
  ];

  const cycleSort = () => {
    setSortMode((prev) =>
      prev === "featured"
        ? "price_asc"
        : prev === "price_asc"
        ? "alpha"
        : "featured"
    );
  };

  return (
    <div
      className="min-h-dvh bg-[#050811] text-white relative overflow-x-hidden pb-20 md:pb-12"
      dir={isAr ? "rtl" : "ltr"}
    >
      {/* Non-fixed lightweight top ambient spotlight (zero fixed scroll repaint) */}
      <div
        className="absolute top-0 inset-x-0 h-[360px] v4-dot-grid pointer-events-none"
        style={{
          maskImage: "linear-gradient(to bottom, black 25%, transparent 100%)",
          WebkitMaskImage:
            "linear-gradient(to bottom, black 25%, transparent 100%)",
        }}
      />
      <div
        className="absolute top-0 inset-x-0 h-[280px] pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse 70% 55% at 50% -10%, rgba(16,185,129,0.14), transparent 72%)",
        }}
      />

      {/* Crisp Executive Header (Lightweight Alpha Fill, 60fps Mobile) */}
      <header className="sticky top-0 z-30 border-b border-white/[0.08] bg-[#050811]/95">
        <div className="mx-auto max-w-6xl px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-2">
          {/* Brand */}
          <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 shrink-0">
            <Link href="/" title={copy.backToIndex} className="shrink-0">
              <AdrenLogo
                variant="v4"
                size={30}
                className="sm:w-[34px] sm:h-[34px]"
              />
            </Link>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span
                  dir="ltr"
                  className="font-display text-[12px] sm:text-sm font-bold tracking-tight whitespace-nowrap"
                >
                  <span className="text-white">ADREN </span>
                  <span className="text-emerald-400">STORE</span>
                </span>
                <span className="hidden lg:inline-flex items-center gap-1 rounded border border-emerald-500/25 bg-emerald-500/10 px-1.5 py-0.5 text-[9px] font-mono text-emerald-400">
                  VERIFIED
                </span>
              </div>
              <p className="hidden sm:block text-[10px] font-mono text-zinc-400 tabular-nums whitespace-nowrap">
                {copy.exchangeLabel}
              </p>
            </div>
          </div>

          {/* Desktop Underline Workspace Tabs */}
          <nav className="hidden md:flex items-center gap-1 h-full">
            {navTabs.map((t) => {
              const Icon = t.icon;
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  className={`relative h-full px-3.5 inline-flex items-center gap-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    active ? "text-white font-semibold" : "text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  <Icon
                    className={`w-3.5 h-3.5 ${
                      active ? "text-emerald-400" : "text-zinc-500"
                    }`}
                  />
                  <span>{t.label}</span>
                  {active && (
                    <span className="absolute bottom-0 inset-x-2 h-[2px] bg-emerald-400 rounded-t" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right Controls */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleLang}
              className="rounded-lg border border-white/10 bg-[#0B111E] px-2 sm:px-2.5 py-1.5 text-[11px] font-semibold text-zinc-200 hover:border-white/25 transition-colors inline-flex items-center gap-1 whitespace-nowrap"
            >
              <Globe className="w-3 h-3 text-zinc-400" />
              <span>{isAr ? "EN" : "AR"}</span>
            </button>

            <button
              type="button"
              onClick={toggleCurrency}
              className="rounded-lg border border-white/10 bg-[#0B111E] px-2 sm:px-2.5 py-1.5 text-[11px] font-semibold tabular-nums text-zinc-200 hover:border-white/25 transition-colors whitespace-nowrap"
            >
              {currency}
            </button>

            <button
              type="button"
              onClick={() => setAuthOpen(true)}
              className="rounded-lg bg-emerald-500 hover:bg-emerald-400 px-2.5 sm:px-3.5 py-1.5 text-[11px] sm:text-xs font-bold text-[#052E1C] inline-flex items-center gap-1.5 transition-colors active:scale-95 whitespace-nowrap"
            >
              {signedInUser ? (
                <>
                  <UserCheck className="w-3.5 h-3.5" />
                  <span dir="ltr" className="max-w-[76px] truncate">
                    {signedInUser}
                  </span>
                </>
              ) : (
                <>
                  <LogIn className="w-3.5 h-3.5" />
                  <span>{isAr ? "دخول" : "Sign In"}</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Mobile Slim Rate & Wallet Sub-Bar */}
        <div className="flex sm:hidden items-center justify-between border-t border-white/[0.06] px-3 py-1.5 text-[10px]">
          <span className="font-mono text-zinc-400 tabular-nums">
            {copy.exchangeLabel}
          </span>
          <button
            type="button"
            onClick={() => setActiveTab("wallet")}
            className="inline-flex items-center gap-1 font-bold text-emerald-400 tabular-nums"
          >
            <Wallet className="w-3 h-3" />
            <span>{formatPrice(walletBalanceUsd)}</span>
          </button>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-6xl px-3.5 sm:px-6 pt-5 space-y-5">
        {activeTab === "store" && (
          <>
            {/* Executive Asymmetric Command Hero */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
              {/* Flagship Interactive Metal Pass Spotlight */}
              <div
                onClick={() =>
                  setModalState({ product: activeHero, outOfStock: false })
                }
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setModalState({ product: activeHero, outOfStock: false });
                  }
                }}
                className="lg:col-span-8 rounded-2xl border border-white/12 overflow-hidden cursor-pointer flex flex-col justify-between transition-colors hover:border-white/25"
                style={{ background: activeHeroCfg.foilGradient }}
              >
                <div
                  className="h-[2px] w-full"
                  style={{ backgroundColor: activeHeroCfg.accentBar }}
                />

                <div className="p-4 sm:p-6 flex flex-col justify-between gap-5 relative">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-md bg-black/40 border border-white/15 px-2.5 py-1 text-[10px] font-semibold text-white">
                      <Zap className="w-3 h-3 text-emerald-400" />
                      <span>
                        {isAr
                          ? activeHeroCfg.heroBadgeAr
                          : activeHeroCfg.heroBadgeEn}
                      </span>
                    </span>

                    <div
                      className="flex items-center gap-1.5"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        aria-label="Previous pass"
                        onClick={() =>
                          setHeroSlide(
                            (prev) =>
                              (prev - 1 + flagshipPasses.length) %
                              flagshipPasses.length
                          )
                        }
                        className="w-7 h-7 rounded-lg bg-black/35 border border-white/15 flex items-center justify-center text-white/80 hover:text-white"
                      >
                        {isAr ? (
                          <ChevronRight className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronLeft className="w-3.5 h-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        aria-label="Next pass"
                        onClick={() =>
                          setHeroSlide(
                            (prev) => (prev + 1) % flagshipPasses.length
                          )
                        }
                        className="w-7 h-7 rounded-lg bg-black/35 border border-white/15 flex items-center justify-center text-white/80 hover:text-white"
                      >
                        {isAr ? (
                          <ChevronLeft className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronRight className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="w-13 h-13 sm:w-15 sm:h-15 rounded-xl bg-white flex items-center justify-center shrink-0">
                      <V4BrandEmblem productId={activeHero.id} size={32} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-mono text-[10px] text-white/75 tracking-wider">
                        {activeHero.brandTag} · {activeHeroCfg.serialCode}
                      </p>
                      <h1 className="text-base sm:text-2xl font-bold text-white truncate">
                        {isAr ? activeHero.nameAr : activeHero.nameEn}
                      </h1>
                      <p className="text-xs text-white/80 truncate mt-0.5">
                        {isAr ? activeHero.subtitleAr : activeHero.subtitleEn}
                      </p>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-dashed border-white/25 flex items-center justify-between gap-3">
                    <div className="flex items-baseline gap-2.5">
                      <span className="font-display text-lg sm:text-2xl font-bold tabular-nums text-white">
                        {formatPrice(activeHeroPkg.priceUsd)}
                      </span>
                      <span
                        dir={
                          isAr && /[\u0600-\u06FF]/.test(activeHeroPkg.labelAr)
                            ? "rtl"
                            : "ltr"
                        }
                        className="text-[11px] text-emerald-300 font-medium inline-block"
                      >
                        {isAr ? activeHeroPkg.labelAr : activeHeroPkg.labelEn}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="hidden sm:flex items-center gap-1 me-1">
                        {flagshipPasses.map((item, idx) => (
                          <button
                            key={item.id}
                            type="button"
                            aria-label={`Select pass ${idx + 1}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              setHeroSlide(idx);
                            }}
                            className={`h-1.5 rounded-full transition-all ${
                              heroSlide === idx
                                ? "w-5 bg-white"
                                : "w-1.5 bg-white/35"
                            }`}
                          />
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setModalState({ product: activeHero, outOfStock: false });
                        }}
                        className="rounded-lg bg-white text-[#090E1C] hover:bg-zinc-100 px-3.5 py-2 text-xs font-bold transition-transform active:scale-95 shrink-0"
                      >
                        {copy.quickOrder}
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Desktop Command Terminal Quick-Desk */}
              <div className="hidden lg:flex lg:col-span-4 rounded-2xl border border-white/[0.09] bg-[#0B111E] p-5 flex-col justify-between gap-4">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="block text-[11px] text-zinc-400">
                      {isAr ? "رصيد محفظة الخزنة" : "Vault Wallet Balance"}
                    </span>
                    <span className="font-display text-2xl font-bold tabular-nums text-white mt-0.5 block">
                      {formatPrice(walletBalanceUsd)}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab("wallet")}
                    className="rounded-lg border border-emerald-500/35 bg-emerald-500/12 px-3 py-1.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20 transition-colors"
                  >
                    {isAr ? "شحن الرصيد" : "Top Up"}
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-xl border border-white/[0.07] bg-[#060B15] p-3">
                    <span className="block text-[10px] text-zinc-400">
                      {isAr ? "طلبات منجزة" : "Orders Filled"}
                    </span>
                    <span
                      dir="ltr"
                      className="font-display text-sm font-bold tabular-nums text-white mt-0.5 inline-block"
                    >
                      42,810+
                    </span>
                  </div>
                  <div className="rounded-xl border border-white/[0.07] bg-[#060B15] p-3">
                    <span className="block text-[10px] text-zinc-400">
                      {isAr ? "متوسط التنفيذ" : "Avg. Speed"}
                    </span>
                    <span
                      dir="ltr"
                      className="font-display text-sm font-bold tabular-nums text-emerald-400 mt-0.5 inline-block"
                    >
                      ~8 sec
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-white/[0.07] text-xs">
                  <button
                    type="button"
                    onClick={() => setActiveTab("orders")}
                    className="text-zinc-300 hover:text-white font-medium inline-flex items-center gap-1.5"
                  >
                    <ReceiptText className="w-3.5 h-3.5 text-emerald-400" />
                    <span>
                      {orders.length} {copy.ordersTab}
                    </span>
                  </button>
                  <span className="inline-flex items-center gap-1 text-[11px] text-emerald-400">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    {isAr ? "مؤتمت 24/7" : "24/7 Auto"}
                  </span>
                </div>
              </div>
            </section>

            {/* Search + Filters + View Mode */}
            <section className="space-y-3">
              <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="w-4 h-4 text-zinc-400 absolute top-1/2 -translate-y-1/2 start-3.5" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={copy.searchPlaceholder}
                    className="w-full rounded-xl border border-white/[0.09] bg-[#0B111E] ps-10 pe-4 py-2.5 text-xs sm:text-sm text-white placeholder:text-zinc-500 outline-none focus:border-emerald-500/60 transition-colors"
                  />
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setInStockOnly((prev) => !prev)}
                    className={`rounded-xl border px-3 py-2.5 text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                      inStockOnly
                        ? "border-emerald-500/45 bg-emerald-500/15 text-emerald-300"
                        : "border-white/[0.09] bg-[#0B111E] text-zinc-300 hover:border-white/20"
                    }`}
                  >
                    <Check
                      className={`w-3.5 h-3.5 ${
                        inStockOnly ? "text-emerald-400" : "text-zinc-500"
                      }`}
                    />
                    <span>{isAr ? "المتوفر" : "In stock"}</span>
                  </button>

                  <button
                    type="button"
                    onClick={cycleSort}
                    className="rounded-xl border border-white/[0.09] bg-[#0B111E] hover:border-white/20 px-3 py-2.5 text-xs font-medium text-zinc-300 inline-flex items-center gap-1.5 transition-colors"
                  >
                    <ArrowUpDown className="w-3.5 h-3.5 text-zinc-400" />
                    <span className="font-mono text-[11px]">
                      {sortMode === "featured"
                        ? isAr
                          ? "الأبرز"
                          : "Top"
                        : sortMode === "price_asc"
                        ? isAr
                          ? "السعر ↑"
                          : "Price ↑"
                        : "A → Z"}
                    </span>
                  </button>

                  <div className="inline-flex rounded-xl border border-white/[0.09] bg-[#0B111E] p-0.5">
                    <button
                      type="button"
                      onClick={() => setViewMode("grid")}
                      aria-label="Grid view"
                      className={`p-2 rounded-lg transition-colors ${
                        viewMode === "grid"
                          ? "bg-white/12 text-white"
                          : "text-zinc-500 hover:text-zinc-300"
                      }`}
                    >
                      <LayoutGrid className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode("list")}
                      aria-label="List view"
                      className={`p-2 rounded-lg transition-colors ${
                        viewMode === "list"
                          ? "bg-white/12 text-white"
                          : "text-zinc-500 hover:text-zinc-300"
                      }`}
                    >
                      <List className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Scrollable Category Rail */}
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                {CATEGORIES.map((cat) => {
                  const active = selectedCategory === cat.id;
                  const count =
                    cat.id === "all"
                      ? allV4Products.length
                      : allV4Products.filter((p) => p.category === cat.id)
                          .length;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSelectedCategory(cat.id)}
                      className={`shrink-0 rounded-xl border px-3.5 py-2 text-xs font-medium inline-flex items-center gap-2 transition-colors ${
                        active
                          ? "border-emerald-500 bg-emerald-500 text-[#052E1C] font-bold"
                          : "border-white/[0.08] bg-[#0B111E] text-zinc-300 hover:border-white/25"
                      }`}
                    >
                      <span>{isAr ? cat.labelAr : cat.labelEn}</span>
                      <span
                        className={`rounded-md px-1.5 py-0.5 text-[10px] font-mono tabular-nums ${
                          active
                            ? "bg-black/15 text-[#052E1C]"
                            : "bg-white/[0.06] text-zinc-400"
                        }`}
                      >
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* 60FPS Metal Pass Product Grid or List */}
            {displayedProducts.length === 0 ? (
              <div className="rounded-2xl border border-white/[0.08] bg-[#0B111E] p-12 text-center space-y-3">
                <Package className="w-8 h-8 text-zinc-500 mx-auto" />
                <h3 className="text-sm font-semibold">{copy.noResultsTitle}</h3>
                <p className="text-xs text-zinc-400">{copy.noResultsBody}</p>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory("all");
                    setSearchQuery("");
                    setInStockOnly(false);
                  }}
                  className="rounded-xl bg-emerald-500 px-5 py-2 text-xs font-bold text-[#052E1C]"
                >
                  {copy.resetFilters}
                </button>
              </div>
            ) : viewMode === "grid" ? (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 [contain:layout_style]">
                {displayedProducts.map((product) => {
                  const defaultPkg =
                    product.packages.find(
                      (pk) => pk.id === product.defaultPackageId
                    ) || product.packages[0];
                  const isOos = defaultPkg.stock === 0;
                  return (
                    <V4CollectibleCard
                      key={product.id}
                      product={product}
                      lang={lang}
                      formattedPrice={formatPrice(defaultPkg.priceUsd)}
                      outOfStock={isOos}
                      onSelect={() =>
                        setModalState({ product, outOfStock: isOos })
                      }
                    />
                  );
                })}
              </div>
            ) : (
              <div className="space-y-2.5 [contain:layout_style]">
                {displayedProducts.map((product) => {
                  const defaultPkg =
                    product.packages.find(
                      (pk) => pk.id === product.defaultPackageId
                    ) || product.packages[0];
                  const isOos = defaultPkg.stock === 0;
                  return (
                    <V4ListRow
                      key={product.id}
                      product={product}
                      lang={lang}
                      formattedPrice={formatPrice(defaultPkg.priceUsd)}
                      outOfStock={isOos}
                      onSelect={() =>
                        setModalState({ product, outOfStock: isOos })
                      }
                    />
                  );
                })}
              </div>
            )}
          </>
        )}

        {activeTab === "wallet" && <WalletView variant="v4" />}
        {activeTab === "orders" && <OrdersView variant="v4" />}
        {activeTab === "top_buyers" && <TopBuyersView variant="v4" />}
        {activeTab === "api" && <V1ApiView />}
      </main>

      {/* Lightweight 60fps Edge-to-Edge Mobile Navigation Dock */}
      <nav className="fixed bottom-0 inset-x-0 z-30 md:hidden border-t border-white/10 bg-[#070B15]/96">
        <div className="grid grid-cols-5 h-16">
          {navTabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`relative flex flex-col items-center justify-center gap-1 text-[10px] font-medium transition-colors ${
                  active ? "text-white font-semibold" : "text-zinc-500"
                }`}
              >
                {active && (
                  <span className="absolute top-0 inset-x-3 h-0.5 bg-emerald-400 rounded-b" />
                )}
                <Icon
                  className={`w-4 h-4 ${active ? "text-emerald-400" : ""}`}
                />
                <span className="truncate max-w-full">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      <V4ProductModal
        product={modalState?.product ?? null}
        outOfStock={modalState?.outOfStock ?? false}
        onClose={() => setModalState(null)}
        onGoToOrders={() => setActiveTab("orders")}
        onOpenAuth={() => setAuthOpen(true)}
      />

      <V4AuthOverlay
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        onAuthenticated={(handle) => setSignedInUser(handle)}
      />
    </div>
  );
}
