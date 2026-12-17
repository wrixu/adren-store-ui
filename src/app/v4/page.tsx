"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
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
  ShoppingBag,
  Sparkles,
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

const HERO_PASS_IDS = [
  "pubg-uc",
  "psn-us",
  "chatgpt-plus",
  "telegram-premium",
];

export default function V4VaultTerminalPage() {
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

  const heroPasses = useMemo(
    () =>
      HERO_PASS_IDS.map((id) => allV4Products.find((p) => p.id === id)).filter(
        Boolean
      ) as Product[],
    [allV4Products]
  );

  const activeHero = heroPasses[heroSlide] || heroPasses[0];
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
      className="min-h-dvh bg-[#04070E] text-white relative overflow-x-hidden pb-24 md:pb-12"
      dir={isAr ? "rtl" : "ltr"}
    >
      {/* Atmospheric Dot-Grid + Cool Sapphire/Emerald Spotlights */}
      <div className="fixed inset-0 v4-dot-grid opacity-75 pointer-events-none" />
      <div
        className="fixed inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse 75% 42% at 50% -10%, rgba(16,185,129,0.14), transparent 72%), radial-gradient(circle at 96% 24%, rgba(37,99,235,0.13), transparent 46%)",
        }}
      />

      {/* Sticky Glass Header */}
      <header className="sticky top-0 z-30 border-b border-white/[0.08] bg-[#04070E]/82 backdrop-blur-xl">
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
              <div className="flex items-center gap-1.5">
                <span
                  dir="ltr"
                  className="font-display text-[12px] sm:text-sm font-bold tracking-tight whitespace-nowrap"
                >
                  <span className="text-white">ADREN </span>
                  <span className="text-emerald-400">STORE</span>
                </span>
              </div>
              <p className="hidden sm:block text-[10px] font-mono text-zinc-400 tabular-nums whitespace-nowrap">
                {copy.exchangeLabel}
              </p>
            </div>
          </div>

          {/* Desktop Center Floating Glass Pill Nav */}
          <nav className="hidden md:flex items-center gap-1 rounded-full border border-white/[0.09] bg-[#0B1221]/90 p-1 backdrop-blur-xl shadow-lg">
            {navTabs.map((t) => {
              const Icon = t.icon;
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-all whitespace-nowrap ${
                    active
                      ? "bg-white/[0.12] text-white font-semibold shadow-[inset_0_1px_0_rgba(255,255,255,0.16)]"
                      : "text-zinc-400 hover:text-white"
                  }`}
                >
                  <Icon
                    className={`w-3.5 h-3.5 ${
                      active ? "text-emerald-400" : "text-zinc-500"
                    }`}
                  />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Right Controls + Auth Sign-In */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleLang}
              className="rounded-full border border-white/10 bg-[#0B1221] px-2 sm:px-2.5 py-1.5 text-[11px] font-semibold text-zinc-200 hover:border-white/25 transition-colors inline-flex items-center gap-1 whitespace-nowrap"
            >
              <Globe className="w-3 h-3 text-zinc-400" />
              <span>{isAr ? "EN" : "AR"}</span>
            </button>

            <button
              type="button"
              onClick={toggleCurrency}
              className="rounded-full border border-white/10 bg-[#0B1221] px-2 sm:px-2.5 py-1.5 text-[11px] font-semibold tabular-nums text-zinc-200 hover:border-white/25 transition-colors whitespace-nowrap"
            >
              {currency}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("wallet")}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/12 px-3 py-1.5 text-xs font-bold text-emerald-300 tabular-nums hover:bg-emerald-500/20 transition-colors whitespace-nowrap"
            >
              <Wallet className="w-3.5 h-3.5 text-emerald-400" />
              <span>{formatPrice(walletBalanceUsd)}</span>
            </button>

            <button
              type="button"
              onClick={() => setAuthOpen(true)}
              className="rounded-full bg-gradient-to-r from-blue-600 to-emerald-500 hover:brightness-110 px-3 sm:px-3.5 py-1.5 text-[11px] sm:text-xs font-semibold text-white shadow-[0_4px_18px_rgba(37,99,235,0.35)] inline-flex items-center gap-1.5 transition-all active:scale-95 whitespace-nowrap"
            >
              {signedInUser ? (
                <>
                  <UserCheck className="w-3.5 h-3.5" />
                  <span dir="ltr" className="max-w-[78px] truncate">
                    {signedInUser}
                  </span>
                </>
              ) : (
                <>
                  <LogIn className="w-3.5 h-3.5" />
                  <span>{isAr ? "دخول" : "Sign in"}</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Mobile Sub-Strip (Rate + Wallet Balance) */}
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

      {/* Main Content */}
      <main className="relative z-10 mx-auto max-w-6xl px-3.5 sm:px-6 pt-5 sm:pt-7 space-y-6">
        {activeTab === "store" && (
          <>
            {/* Greeting + Orders Bag Button */}
            <section className="flex items-end justify-between gap-3">
              <div className="space-y-1">
                <p className="text-xs sm:text-sm text-zinc-400">
                  {signedInUser
                    ? isAr
                      ? `أهلاً بك، ${signedInUser}`
                      : `Welcome back, ${signedInUser}`
                    : isAr
                    ? "أهلاً بك في الخزنة،"
                    : "Hi,"}
                </p>
                <h1
                  className={`text-xl sm:text-3xl font-bold text-white leading-tight ${
                    isAr ? "" : "font-display tracking-tight"
                  }`}
                >
                  {isAr ? "ماذا نشحن اليوم؟" : "What are we unlocking today?"}
                </h1>
              </div>

              <button
                type="button"
                onClick={() => setActiveTab("orders")}
                aria-label={copy.ordersTab}
                className="relative w-11 h-11 rounded-2xl border border-white/10 bg-[#0B1221]/90 hover:border-blue-500/45 flex items-center justify-center transition-colors shrink-0 shadow-lg"
              >
                <ShoppingBag className="w-4 h-4 text-zinc-200" />
                <span className="absolute -top-1.5 -end-1.5 min-w-[20px] h-5 px-1 rounded-full bg-blue-600 text-[10px] font-mono font-bold text-white flex items-center justify-center">
                  {orders.length}
                </span>
              </button>
            </section>

            {/* 3-Column Store Telemetry Trust Bar */}
            <section className="grid grid-cols-3 rounded-2xl border border-white/[0.08] bg-[#0B1221]/80 backdrop-blur-xl divide-x divide-white/[0.07] rtl:divide-x-reverse">
              <div className="p-3 sm:p-4 space-y-0.5">
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                  <span className="font-display text-sm sm:text-xl font-bold tabular-nums text-white">
                    42,810+
                  </span>
                </div>
                <p className="text-[10px] sm:text-xs text-zinc-400 truncate">
                  {isAr ? "طلب منجز" : "Orders delivered"}
                </p>
              </div>

              <div className="p-3 sm:p-4 space-y-0.5">
                <span className="block font-display text-sm sm:text-xl font-bold tabular-nums text-white">
                  3,950+
                </span>
                <p className="text-[10px] sm:text-xs text-zinc-400 truncate">
                  {isAr ? "عميل موثّق" : "Verified buyers"}
                </p>
              </div>

              <div className="p-3 sm:p-4 space-y-0.5">
                <span className="block font-display text-sm sm:text-xl font-bold tabular-nums text-emerald-400">
                  24/7
                </span>
                <p className="text-[10px] sm:text-xs text-zinc-400 truncate">
                  {isAr ? "تسليم فوري" : "Instant dispense"}
                </p>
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
                    className="w-full rounded-xl border border-white/[0.09] bg-[#0B1221]/90 ps-10 pe-4 py-2.5 text-xs sm:text-sm text-white placeholder:text-zinc-500 outline-none focus:border-blue-500/60 transition-colors"
                  />
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setInStockOnly((prev) => !prev)}
                    className={`rounded-xl border px-3 py-2.5 text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                      inStockOnly
                        ? "border-emerald-500/45 bg-emerald-500/15 text-emerald-300"
                        : "border-white/[0.09] bg-[#0B1221]/90 text-zinc-300 hover:border-white/20"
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
                    className="rounded-xl border border-white/[0.09] bg-[#0B1221]/90 hover:border-white/20 px-3 py-2.5 text-xs font-medium text-zinc-300 inline-flex items-center gap-1.5 transition-colors"
                  >
                    <ArrowUpDown className="w-3.5 h-3.5 text-zinc-400" />
                    <span className="font-mono text-[11px]">
                      {sortMode === "featured"
                        ? isAr
                          ? "الافتراضي"
                          : "Top"
                        : sortMode === "price_asc"
                        ? isAr
                          ? "السعر ↑"
                          : "Price ↑"
                        : "A → Z"}
                    </span>
                  </button>

                  <div className="inline-flex rounded-xl border border-white/[0.09] bg-[#0B1221]/90 p-0.5">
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

              {/* Scrollable Category Pills */}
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
                      className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-medium inline-flex items-center gap-2 transition-all ${
                        active
                          ? "border-blue-500 bg-blue-600 text-white shadow-[0_4px_14px_rgba(37,99,235,0.35)] font-semibold"
                          : "border-white/[0.08] bg-[#0B1221]/90 text-zinc-300 hover:border-white/25"
                      }`}
                    >
                      <span>{isAr ? cat.labelAr : cat.labelEn}</span>
                      <span
                        className={`rounded-full px-1.5 py-0.5 text-[10px] font-mono tabular-nums ${
                          active
                            ? "bg-white/20 text-white"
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

            {/* Hero Notched "Vault Keycard" Carousel */}
            <section className="space-y-3">
              <motion.div
                key={activeHero.id}
                initial={{ opacity: 0.7, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2 }}
                onClick={() =>
                  setModalState({ product: activeHero, outOfStock: false })
                }
                className="relative rounded-3xl border border-white/12 overflow-hidden cursor-pointer shadow-[0_20px_50px_rgba(0,0,0,0.45)] grid grid-cols-1 md:grid-cols-12"
              >
                {/* Left / Main Vibrant Collectible Zone */}
                <div
                  className="md:col-span-8 p-5 sm:p-7 relative overflow-hidden flex flex-col justify-between gap-5"
                  style={{ background: activeHeroCfg.gradient }}
                >
                  <div className="absolute inset-0 v4-card-dots opacity-50 pointer-events-none" />

                  {/* Blueprint precision crosshairs & arcs */}
                  <svg
                    className="absolute inset-0 w-full h-full pointer-events-none opacity-25"
                    viewBox="0 0 600 260"
                    fill="none"
                    preserveAspectRatio="none"
                  >
                    <path
                      d="M -20 220 Q 240 160 620 40"
                      stroke="#FFFFFF"
                      strokeWidth="1.5"
                      strokeDasharray="6 6"
                    />
                    <circle
                      cx="500"
                      cy="60"
                      r="90"
                      stroke="#FFFFFF"
                      strokeWidth="1"
                      strokeDasharray="4 5"
                    />
                  </svg>

                  <div className="relative z-10 flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-black/35 backdrop-blur-md px-3 py-1 text-[10px] font-semibold text-white">
                      <Sparkles className="w-3 h-3 text-emerald-300" />
                      <span>
                        {isAr
                          ? activeHeroCfg.heroBadgeAr
                          : activeHeroCfg.heroBadgeEn}
                      </span>
                    </span>
                    <span
                      dir="ltr"
                      className="font-mono text-[10px] text-white/75"
                    >
                      VAULT-0{heroSlide + 1} · LIVE
                    </span>
                  </div>

                  <div className="relative z-10 flex items-center gap-4">
                    <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-white flex items-center justify-center shadow-xl shrink-0">
                      <V4BrandEmblem productId={activeHero.id} size={34} />
                    </div>
                    <div className="min-w-0">
                      <h2 className="text-lg sm:text-2xl font-bold text-white truncate">
                        {isAr ? activeHero.nameAr : activeHero.nameEn}
                      </h2>
                      <p className="text-xs sm:text-sm text-white/80 mt-0.5 truncate">
                        {isAr ? activeHero.subtitleAr : activeHero.subtitleEn}
                      </p>
                    </div>
                  </div>

                  <div className="relative z-10 flex items-center flex-wrap gap-3 text-[11px] font-medium text-white/90">
                    <span className="inline-flex items-center gap-1.5">
                      <Zap className="w-3.5 h-3.5 text-emerald-300" />
                      {isAr
                        ? activeHero.deliverySpeedAr
                        : activeHero.deliverySpeedEn}
                    </span>
                    <span className="text-white/40">•</span>
                    <span className="inline-flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" />
                      {isAr ? "ضمان استبدال 100%" : "100% Replacement Guarantee"}
                    </span>
                  </div>
                </div>

                {/* Right / End Notched Stub */}
                <div className="md:col-span-4 relative bg-[#080E1C] p-5 sm:p-6 flex md:flex-col items-center md:items-start justify-between gap-4 border-t md:border-t-0 md:border-s border-dashed border-white/20">
                  {/* Top & Bottom Semicircular Tear Notches on Desktop */}
                  <span className="hidden md:block absolute -top-3 -start-3 w-6 h-6 rounded-full bg-[#04070E]" />
                  <span className="hidden md:block absolute -bottom-3 -start-3 w-6 h-6 rounded-full bg-[#04070E]" />

                  <div className="space-y-1">
                    <span className="block text-[11px] text-zinc-400">
                      {isAr ? "السعر" : "Price"}
                    </span>
                    <span className="block font-display text-xl sm:text-3xl font-bold tabular-nums text-white">
                      {formatPrice(activeHeroPkg.priceUsd)}
                    </span>
                    <span className="block text-[11px] text-emerald-400 font-medium">
                      {isAr ? activeHeroPkg.labelAr : activeHeroPkg.labelEn}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setModalState({ product: activeHero, outOfStock: false });
                    }}
                    className="rounded-full bg-gradient-to-r from-blue-600 to-emerald-500 hover:brightness-110 px-5 py-2.5 text-xs sm:text-sm font-bold text-white shadow-[0_6px_20px_rgba(37,99,235,0.35)] transition-all active:scale-95 shrink-0"
                  >
                    {copy.quickOrder}
                  </button>
                </div>
              </motion.div>

              {/* Carousel Controls + Pill Dots */}
              <div className="flex items-center justify-between px-1">
                <div className="flex items-center gap-1.5">
                  {heroPasses.map((item, idx) => (
                    <button
                      key={item.id}
                      type="button"
                      aria-label={`Slide ${idx + 1}`}
                      onClick={() => setHeroSlide(idx)}
                      className={`h-2 rounded-full transition-all ${
                        heroSlide === idx
                          ? "w-7 bg-blue-500"
                          : "w-2 bg-white/20 hover:bg-white/35"
                      }`}
                    />
                  ))}
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    aria-label="Previous slide"
                    onClick={() =>
                      setHeroSlide(
                        (prev) =>
                          (prev - 1 + heroPasses.length) % heroPasses.length
                      )
                    }
                    className="w-8 h-8 rounded-full border border-white/10 bg-[#0B1221] hover:border-white/25 flex items-center justify-center text-zinc-300"
                  >
                    {isAr ? (
                      <ChevronRight className="w-4 h-4" />
                    ) : (
                      <ChevronLeft className="w-4 h-4" />
                    )}
                  </button>
                  <button
                    type="button"
                    aria-label="Next slide"
                    onClick={() =>
                      setHeroSlide((prev) => (prev + 1) % heroPasses.length)
                    }
                    className="w-8 h-8 rounded-full border border-white/10 bg-[#0B1221] hover:border-white/25 flex items-center justify-center text-zinc-300"
                  >
                    {isAr ? (
                      <ChevronLeft className="w-4 h-4" />
                    ) : (
                      <ChevronRight className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>
            </section>

            {/* Product Grid or List View */}
            {displayedProducts.length === 0 ? (
              <div className="rounded-3xl border border-white/[0.08] bg-[#0B1221]/90 p-12 text-center space-y-3">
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
                  className="rounded-full bg-blue-600 px-5 py-2 text-xs font-semibold text-white"
                >
                  {copy.resetFilters}
                </button>
              </div>
            ) : viewMode === "grid" ? (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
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
              <div className="space-y-2.5">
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

      {/* Mobile Floating Frosted-Glass Dock */}
      <nav className="fixed bottom-3 inset-x-3 z-30 md:hidden rounded-2xl border border-white/12 bg-[#0B1221]/88 backdrop-blur-xl px-1.5 py-1.5 shadow-[0_14px_40px_rgba(0,0,0,0.55)]">
        <div className="grid grid-cols-5 gap-1">
          {navTabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex flex-col items-center justify-center gap-1 rounded-xl py-1.5 text-[10px] font-medium transition-all ${
                  active
                    ? "bg-white/[0.12] text-white font-semibold shadow-[inset_0_1px_0_rgba(255,255,255,0.16)]"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                <Icon
                  className={`w-4 h-4 ${active ? "text-emerald-400" : ""}`}
                />
                <span className="truncate max-w-full">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Product Detail & Quick-Order Modal */}
      <V4ProductModal
        product={modalState?.product ?? null}
        outOfStock={modalState?.outOfStock ?? false}
        onClose={() => setModalState(null)}
        onGoToOrders={() => setActiveTab("orders")}
        onOpenAuth={() => setAuthOpen(true)}
      />

      {/* High-Contrast Sign-In / Create Pass Experience */}
      <V4AuthOverlay
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        onAuthenticated={(handle) => setSignedInUser(handle)}
      />
    </div>
  );
}
