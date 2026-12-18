"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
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
  ShoppingBag,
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
import { V4BagDrawer } from "@/components/v4/V4BagDrawer";
import { AnimatedPrice } from "@/components/v4/AnimatedNumber";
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
  accentHex: "#52525B",
  surfaceTint: "#18181B",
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

const DECK_PRODUCT_IDS = ["pubg-uc", "psn-us", "chatgpt-plus"];

const LIVE_DISPATCHES = [
  {
    ar: "تم شحن 660 UC لـ 5148*** · منذ 4 ثوانٍ",
    en: "660 UC dispensed to 5148*** · 4s ago",
  },
  {
    ar: "تسليم كود $25 PSN US تلقائياً · منذ 11 ثانية",
    en: "$25 PSN US auto-key delivered · 11s ago",
  },
  {
    ar: "تفعيل تيليجرام بريميوم @karam*** · منذ 18 ثانية",
    en: "Telegram Premium gifted to @karam*** · 18s ago",
  },
  {
    ar: "إصدار اشتراك ChatGPT Plus 1M · منذ 27 ثانية",
    en: "ChatGPT Plus 1M issued · 27s ago",
  },
  {
    ar: "شحن 520 جوهرة فري فاير لـ 2891*** · منذ 35 ثانية",
    en: "520 Free Fire Diamonds sent to 2891*** · 35s ago",
  },
  {
    ar: "تسليم بطاقة $20 Steam Global فورية · منذ 42 ثانية",
    en: "$20 Steam Global PIN delivered · 42s ago",
  },
];

const GRID_STAGGER_VARIANTS = {
  hidden: {},
  show: {
    transition: {
      staggerChildren: 0.04,
    },
  },
};

export default function V4ObsidianPage() {
  const {
    lang,
    currency,
    toggleLang,
    toggleCurrency,
    walletBalanceUsd,
    selectedCategory,
    setSelectedCategory,
    searchQuery,
    setSearchQuery,
    bag,
  } = useStore();
  const copy = UI_COPY[lang];
  const isAr = lang === "ar";

  const [activeTab, setActiveTab] = useState<ActiveTab>("store");
  const [deckIndex, setDeckIndex] = useState<number>(0);
  const [deckDir, setDeckDir] = useState<number>(1);
  const [liveTick, setLiveTick] = useState<number>(0);
  const [inStockOnly, setInStockOnly] = useState<boolean>(false);
  const [sortMode, setSortMode] = useState<"featured" | "price_asc" | "alpha">(
    "featured"
  );
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [authOpen, setAuthOpen] = useState<boolean>(false);
  const [bagOpen, setBagOpen] = useState<boolean>(false);
  const [signedInUser, setSignedInUser] = useState<string | null>(null);
  const [modalState, setModalState] = useState<{
    product: Product;
    outOfStock: boolean;
  } | null>(null);

  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const pageShellRef = useRef<HTMLDivElement | null>(null);
  const pointerSpotRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const shell = pageShellRef.current;
    const spot = pointerSpotRef.current;
    if (!shell || !spot || typeof window === "undefined") return;

    const desktopFine = window.matchMedia(
      "(min-width: 768px) and (pointer: fine)"
    ).matches;
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (!desktopFine || reducedMotion) return;

    let rafId = 0;
    const onMove = (e: MouseEvent) => {
      const clientX = e.clientX;
      const clientY = e.clientY;
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        const rect = shell.getBoundingClientRect();
        const x = Math.round(clientX - rect.left);
        const y = Math.round(clientY - rect.top);
        spot.style.background = `radial-gradient(380px circle at ${x}px ${y}px, rgba(16,185,129,0.065), rgba(148,163,184,0.024) 45%, transparent 72%)`;
        spot.style.opacity = "1";
      });
    };

    const onLeave = () => {
      if (rafId) cancelAnimationFrame(rafId);
      spot.style.opacity = "0";
    };

    shell.addEventListener("mousemove", onMove, { passive: true });
    shell.addEventListener("mouseleave", onLeave, { passive: true });
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      shell.removeEventListener("mousemove", onMove);
      shell.removeEventListener("mouseleave", onLeave);
    };
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setLiveTick((prev) => (prev + 1) % LIVE_DISPATCHES.length);
    }, 4000);
    return () => clearInterval(timer);
  }, []);

  const allV4Products = useMemo(() => [...PRODUCTS, DEMO_OOS_PRODUCT], []);

  const deckProducts = useMemo(
    () =>
      DECK_PRODUCT_IDS.map((id) =>
        allV4Products.find((p) => p.id === id)
      ).filter(Boolean) as Product[],
    [allV4Products]
  );

  const quickChips = useMemo(
    () =>
      [
        "pubg-uc",
        "psn-us",
        "steam-wallet",
        "chatgpt-plus",
        "telegram-premium",
      ]
        .map((id) => allV4Products.find((p) => p.id === id))
        .filter(Boolean) as Product[],
    [allV4Products]
  );

  const activeDeckProduct = deckProducts[deckIndex] || deckProducts[0];
  const activeDeckCfg = getVisualConfig(activeDeckProduct.id);
  const activeDeckPkg =
    activeDeckProduct.packages.find(
      (pk) => pk.id === activeDeckProduct.defaultPackageId
    ) || activeDeckProduct.packages[0];

  const stepDeck = (delta: number) => {
    setDeckDir(delta);
    setDeckIndex(
      (prev) => (prev + delta + deckProducts.length) % deckProducts.length
    );
  };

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

  const staggerKey = `${selectedCategory}-${inStockOnly}-${viewMode}-${sortMode}`;
  const bagCount = bag.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div
      ref={pageShellRef}
      className="min-h-dvh bg-[#050507] text-white relative overflow-x-hidden pb-28 md:pb-12"
      dir={isAr ? "rtl" : "ltr"}
    >
      {/* Background #1: Architectural Micro-Grid + Sparse Emerald Crosshairs (Hero zone masked cleanly to #050507) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 inset-x-0 h-[480px] overflow-hidden"
        style={{
          maskImage:
            "radial-gradient(ellipse 92% 86% at 50% 0%, black 32%, transparent 94%)",
          WebkitMaskImage:
            "radial-gradient(ellipse 92% 86% at 50% 0%, black 32%, transparent 94%)",
        }}
      >
        <div className="v4-micro-grid absolute inset-0" />
        {[
          { left: "12%", top: 72 },
          { left: "38%", top: 144 },
          { left: "64%", top: 108 },
          { left: "88%", top: 180 },
          { left: "24%", top: 252 },
          { left: "76%", top: 288 },
        ].map((pt, idx) => (
          <div
            key={idx}
            className="absolute w-2.5 h-2.5 -translate-x-1/2 -translate-y-1/2"
            style={{ left: pt.left, top: `${pt.top}px` }}
          >
            <span className="absolute top-1/2 inset-x-0 h-px -translate-y-1/2 bg-emerald-400/35" />
            <span className="absolute left-1/2 inset-y-0 w-px -translate-x-1/2 bg-emerald-400/35" />
          </div>
        ))}
      </div>

      {/* Subtle Breathing Ambient Emerald / Dark-Slate Radial Aura */}
      <div
        aria-hidden="true"
        className="adren-aura-breath absolute top-0 inset-x-0 h-[360px] pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse 68% 58% at 30% 0%, rgba(16,185,129,0.11), transparent 70%), radial-gradient(ellipse 55% 48% at 75% 8%, rgba(51,65,85,0.20), transparent 70%)",
        }}
      />

      {/* Background #2: Brand-Reactive Hero Aura synced cleanly with Hero Card Deck */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 inset-x-0 h-[420px] overflow-hidden"
      >
        <AnimatePresence mode="sync">
          <motion.div
            key={`${activeDeckProduct.id}-${isAr ? "rtl" : "ltr"}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.45, ease: "easeOut" }}
            className="absolute inset-0"
            style={{
              background: `radial-gradient(ellipse 58% 52% at ${
                isAr ? "26%" : "74%"
              } 24%, ${activeDeckCfg.spotlightHex}22 0%, transparent 72%)`,
            }}
          />
        </AnimatePresence>
      </div>

      {/* Background #5: Desktop Pointer Spotlight (md+ fine pointer only, zero mobile cost) */}
      <div
        ref={pointerSpotRef}
        aria-hidden="true"
        className="hidden md:block pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 z-[1]"
      />

      {/* Sticky Pure Obsidian Header */}
      <header className="sticky top-0 z-30 border-b border-white/[0.08] bg-[#050507]/96">
        <div className="mx-auto max-w-6xl px-2.5 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-1.5 sm:gap-2">
          {/* Brand */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0 shrink-0">
            <Link href="/" title={copy.backToIndex} className="shrink-0">
              <AdrenLogo
                variant="v4"
                size={28}
                className="sm:w-[34px] sm:h-[34px]"
              />
            </Link>
            <div className="min-w-0">
              <span
                dir="ltr"
                className="font-display text-[11px] sm:text-sm font-bold tracking-tight whitespace-nowrap block"
              >
                <span className="text-white">ADREN </span>
                <span className="text-zinc-400">STORE</span>
              </span>
              <p className="hidden sm:block text-[10px] font-mono text-zinc-500 tabular-nums whitespace-nowrap">
                {copy.exchangeLabel}
              </p>
            </div>
          </div>

          {/* Desktop Workspace Tabs with layoutId Spring Indicator */}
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
                    active ? "text-white font-semibold" : "text-zinc-500 hover:text-zinc-200"
                  }`}
                >
                  <Icon
                    className={`w-3.5 h-3.5 ${
                      active ? "text-white" : "text-zinc-600"
                    }`}
                  />
                  <span>{t.label}</span>
                  {active && (
                    <motion.span
                      layoutId="v4-desktop-nav-indicator"
                      transition={{
                        type: "spring",
                        stiffness: 460,
                        damping: 34,
                      }}
                      className="absolute bottom-0 inset-x-2 h-[2px] bg-white rounded-t"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Controls */}
          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            <motion.button
              type="button"
              whileTap={{ scale: 0.95 }}
              onClick={toggleLang}
              className="rounded-full border border-white/[0.1] bg-[#0B0B0F] px-1.5 sm:px-2.5 py-1 sm:py-1.5 text-[10px] sm:text-[11px] font-semibold text-zinc-300 hover:border-white/25 transition-colors inline-flex items-center gap-1 whitespace-nowrap"
            >
              <Globe className="w-3 h-3 text-zinc-500" />
              <span>{isAr ? "EN" : "AR"}</span>
            </motion.button>

            <motion.button
              type="button"
              whileTap={{ scale: 0.95 }}
              onClick={toggleCurrency}
              className="rounded-full border border-white/[0.1] bg-[#0B0B0F] px-1.5 sm:px-2.5 py-1 sm:py-1.5 text-[10px] sm:text-[11px] font-semibold tabular-nums text-zinc-300 hover:border-white/25 transition-colors whitespace-nowrap"
            >
              {currency}
            </motion.button>

            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={() => setActiveTab("wallet")}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-[#0E0E13] px-3 py-1.5 text-xs font-semibold text-white hover:border-white/30 transition-colors whitespace-nowrap"
            >
              <Wallet className="w-3.5 h-3.5 text-emerald-400" />
              <AnimatedPrice usd={walletBalanceUsd} />
            </motion.button>

            <motion.button
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={() => setBagOpen(true)}
              aria-label={isAr ? "سلة الطلبات" : "Open bag"}
              className="relative rounded-full border border-white/[0.12] bg-[#0B0B0F] hover:border-emerald-500/45 px-1.5 sm:px-2.5 py-1 sm:py-1.5 text-zinc-200 transition-colors inline-flex items-center gap-1 sm:gap-1.5 shrink-0"
            >
              <ShoppingBag className="w-3.5 h-3.5 text-emerald-400" />
              <span className="hidden sm:inline text-[11px] font-semibold">
                {isAr ? "السلة" : "Bag"}
              </span>
              {bagCount > 0 && (
                <motion.span
                  key={bagCount}
                  initial={{ scale: 0.7 }}
                  animate={{ scale: 1 }}
                  className="absolute -top-1 -end-1 sm:static min-w-[15px] h-[15px] sm:min-w-[16px] sm:h-[16px] px-1 rounded-full bg-emerald-500 text-[#050507] text-[9px] sm:text-[10px] font-extrabold tabular-nums inline-flex items-center justify-center ring-2 ring-[#050507] sm:ring-0"
                >
                  {bagCount}
                </motion.span>
              )}
            </motion.button>

            <motion.button
              type="button"
              whileTap={{ scale: 0.95 }}
              onClick={() => setAuthOpen(true)}
              className="rounded-full bg-white hover:bg-emerald-400 px-2.5 sm:px-3.5 py-1 sm:py-1.5 text-[10px] sm:text-xs font-bold text-[#050507] inline-flex items-center gap-1 sm:gap-1.5 transition-colors whitespace-nowrap"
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
            </motion.button>
          </div>
        </div>

        {/* Mobile Rate + Rolling Wallet Bar */}
        <div className="flex sm:hidden items-center justify-between border-t border-white/[0.06] px-3 py-1.5 text-[10px]">
          <span dir="ltr" className="font-mono text-zinc-400 tabular-nums">
            {copy.exchangeLabel}
          </span>
          <button
            type="button"
            onClick={() => setActiveTab("wallet")}
            className="inline-flex items-center gap-1 font-bold text-white"
          >
            <Wallet className="w-3 h-3 text-emerald-400" />
            <AnimatedPrice usd={walletBalanceUsd} />
          </button>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-6xl px-3.5 sm:px-6 pt-3.5 sm:pt-6">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.16, ease: "easeOut" }}
            className="space-y-4 sm:space-y-6"
          >
            {activeTab === "store" && (
              <>
                {/* Live Activity Ticker with Pulsing Radar Ring + Slide/Fade */}
                <div className="flex items-center justify-between gap-3 rounded-full border border-white/[0.08] bg-[#0B0B0F] px-3.5 py-2 text-[11px] overflow-hidden">
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <span className="relative flex h-2 w-2 shrink-0">
                      <span className="animate-ping motion-reduce:animate-none absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
                    </span>
                    <span className="text-emerald-400 font-semibold shrink-0">
                      {isAr ? "مباشر" : "LIVE"}
                    </span>
                    <span className="text-zinc-600 shrink-0">·</span>

                    <div className="relative h-4 flex-1 overflow-hidden">
                      <AnimatePresence mode="wait" initial={false}>
                        <motion.span
                          key={liveTick}
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -8 }}
                          transition={{ duration: 0.2, ease: "easeOut" }}
                          className="block text-zinc-300 truncate leading-4"
                        >
                          {isAr
                            ? LIVE_DISPATCHES[liveTick].ar
                            : LIVE_DISPATCHES[liveTick].en}
                        </motion.span>
                      </AnimatePresence>
                    </div>
                  </div>
                  <span
                    dir="ltr"
                    className="hidden sm:inline font-mono text-[10px] text-zinc-500 shrink-0"
                  >
                    AVG 8s DISPATCH
                  </span>
                </div>

                {/* Editorial Hero + Interactive Border-Beam Card Deck */}
                <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-center">
                  {/* Left Editorial Command Column */}
                  <div className="lg:col-span-7 space-y-3 sm:space-y-4">
                    <div className="space-y-1.5 sm:space-y-2">
                      <h1
                        className={`text-xl sm:text-4xl font-bold text-white leading-tight ${
                          isAr ? "" : "font-display tracking-tight"
                        }`}
                      >
                        {isAr
                          ? "اشحن ألعابك وبطاقاتك في ثوانٍ."
                          : "Digital Keys. Zero Wait."}
                      </h1>
                      <p className="text-xs sm:text-sm text-zinc-400 max-w-xl leading-relaxed">
                        {isAr
                          ? "متجر أدرين الرقمي: شحن ID فوري، أكواد رسمية، واشتراكات AI بضمان كامل."
                          : "Instant Player ID top-ups, official gift pins, and AI passes backed by real-time fulfillment."}
                      </p>
                    </div>

                    {/* Inline Search Bar */}
                    <div className="relative">
                      <Search className="w-4 h-4 text-zinc-500 absolute top-1/2 -translate-y-1/2 start-4" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder={copy.searchPlaceholder}
                        className="w-full rounded-2xl border border-white/[0.1] bg-[#0B0B0F] ps-11 pe-4 py-2.5 sm:py-3 text-xs sm:text-sm text-white placeholder:text-zinc-500 outline-none focus:border-white/35 transition-colors"
                      />
                    </div>

                    {/* 1-Tap Hot Brand Quick-Jump Chips */}
                    <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
                      {quickChips.map((chip) => {
                        const cfg = getVisualConfig(chip.id);
                        return (
                          <motion.button
                            key={chip.id}
                            type="button"
                            whileTap={{ scale: 0.94 }}
                            onClick={() =>
                              setModalState({ product: chip, outOfStock: false })
                            }
                            className="shrink-0 rounded-full border border-white/[0.09] bg-[#0B0B0F] hover:border-white/30 px-3 py-1.5 inline-flex items-center gap-2 text-[11px] font-medium text-zinc-200 transition-colors"
                          >
                            <span
                              className="w-4 h-4 rounded-full flex items-center justify-center"
                              style={{ backgroundColor: `${cfg.spotlightHex}30` }}
                            >
                              <V4BrandEmblem productId={chip.id} size={11} />
                            </span>
                            <span className="whitespace-nowrap">
                              {chip.brandTag}
                            </span>
                          </motion.button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Right Interactive Deck with Animated Emerald Border Beam */}
                  <div className="lg:col-span-5">
                    <div
                      className="relative"
                      onTouchStart={(e) => {
                        if (e.touches[0]) {
                          touchStartRef.current = {
                            x: e.touches[0].clientX,
                            y: e.touches[0].clientY,
                          };
                        }
                      }}
                      onTouchEnd={(e) => {
                        if (!touchStartRef.current || !e.changedTouches[0])
                          return;
                        const dx =
                          e.changedTouches[0].clientX - touchStartRef.current.x;
                        const dy =
                          e.changedTouches[0].clientY - touchStartRef.current.y;
                        touchStartRef.current = null;
                        if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy)) {
                          stepDeck(dx < 0 ? 1 : -1);
                        }
                      }}
                    >
                      {/* Stacked ghost layers on desktop */}
                      <div className="hidden lg:block absolute inset-x-4 -bottom-2.5 h-full rounded-3xl border border-white/[0.06] bg-[#09090D] -rotate-2 pointer-events-none" />
                      <div className="hidden lg:block absolute inset-x-2 -bottom-1.5 h-full rounded-3xl border border-white/[0.08] bg-[#0C0C11] rotate-1 pointer-events-none" />

                      {/* Animated Emerald Border Beam Perimeter Wrapper */}
                      <div className="relative rounded-3xl p-[1.5px] overflow-hidden bg-white/[0.12]">
                        <div
                          className="adren-border-beam absolute top-1/2 left-1/2 w-[170%] aspect-square pointer-events-none"
                          style={{
                            background:
                              "conic-gradient(from 0deg, transparent 0deg 285deg, rgba(16,185,129,0.92) 328deg, rgba(255,255,255,0.75) 348deg, transparent 360deg)",
                          }}
                        />

                        <div
                          onClick={() =>
                            setModalState({
                              product: activeDeckProduct,
                              outOfStock: false,
                            })
                          }
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              setModalState({
                                product: activeDeckProduct,
                                outOfStock: false,
                              });
                            }
                          }}
                          className="relative z-10 rounded-[22.5px] bg-[#0B0B0F] overflow-hidden cursor-pointer"
                        >
                          <div
                            className="p-4 sm:p-6 space-y-4 sm:space-y-5 relative"
                            style={{
                              background: `radial-gradient(ellipse 90% 75% at 50% 0%, ${activeDeckCfg.spotlightHex}3A 0%, ${activeDeckCfg.spotlightHex}10 55%, #0B0B0F 100%)`,
                            }}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="inline-flex items-center gap-1.5 rounded-full bg-black/60 border border-white/15 px-2.5 py-1 text-[10px] font-semibold text-white">
                                <Zap className="w-3 h-3 text-emerald-400" />
                                <span>
                                  {isAr
                                    ? activeDeckCfg.badgeAr
                                    : activeDeckCfg.badgeEn}
                                </span>
                              </span>

                              <div
                                className="flex items-center gap-1"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <motion.button
                                  type="button"
                                  whileTap={{ scale: 0.9 }}
                                  aria-label="Previous featured card"
                                  onClick={() => stepDeck(-1)}
                                  className="w-7 h-7 rounded-full bg-black/55 border border-white/15 flex items-center justify-center text-zinc-300 hover:text-white"
                                >
                                  {isAr ? (
                                    <ChevronRight className="w-3.5 h-3.5" />
                                  ) : (
                                    <ChevronLeft className="w-3.5 h-3.5" />
                                  )}
                                </motion.button>
                                <motion.button
                                  type="button"
                                  whileTap={{ scale: 0.9 }}
                                  aria-label="Next featured card"
                                  onClick={() => stepDeck(1)}
                                  className="w-7 h-7 rounded-full bg-black/55 border border-white/15 flex items-center justify-center text-zinc-300 hover:text-white"
                                >
                                  {isAr ? (
                                    <ChevronLeft className="w-3.5 h-3.5" />
                                  ) : (
                                    <ChevronRight className="w-3.5 h-3.5" />
                                  )}
                                </motion.button>
                              </div>
                            </div>

                            <AnimatePresence mode="wait" initial={false}>
                              <motion.div
                                key={activeDeckProduct.id}
                                initial={{ opacity: 0, x: deckDir * 16 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: -deckDir * 16 }}
                                transition={{ duration: 0.18, ease: "easeOut" }}
                                className="flex items-center gap-3.5 sm:gap-4"
                              >
                                <div
                                  className="w-13 h-13 sm:w-16 sm:h-16 rounded-2xl border border-white/20 bg-white/[0.07] flex items-center justify-center shrink-0"
                                  style={{
                                    boxShadow: `0 10px 28px -6px ${activeDeckCfg.spotlightHex}66`,
                                  }}
                                >
                                  <V4BrandEmblem
                                    productId={activeDeckProduct.id}
                                    size={28}
                                  />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <span
                                    dir="ltr"
                                    className="font-mono text-[10px] text-zinc-400 tracking-wider block"
                                  >
                                    {activeDeckProduct.brandTag}
                                  </span>
                                  <h2 className="text-base sm:text-xl font-bold text-white truncate">
                                    {isAr
                                      ? activeDeckProduct.nameAr
                                      : activeDeckProduct.nameEn}
                                  </h2>
                                  <p className="text-xs text-zinc-400 truncate mt-0.5">
                                    {isAr
                                      ? activeDeckProduct.subtitleAr
                                      : activeDeckProduct.subtitleEn}
                                  </p>
                                </div>
                              </motion.div>
                            </AnimatePresence>

                            <div className="pt-3 border-t border-white/[0.08] flex items-center justify-between gap-3">
                              <div className="flex items-baseline flex-wrap gap-x-2 gap-y-0.5 min-w-0">
                                <AnimatedPrice
                                  usd={activeDeckPkg.priceUsd}
                                  className="font-display text-lg sm:text-2xl font-bold text-white whitespace-nowrap"
                                />
                                <span
                                  dir={
                                    isAr &&
                                    /[\u0600-\u06FF]/.test(activeDeckPkg.labelAr)
                                      ? "rtl"
                                      : "ltr"
                                  }
                                  className="text-[11px] text-emerald-400 font-medium inline-block whitespace-nowrap"
                                >
                                  {isAr
                                    ? activeDeckPkg.labelAr
                                    : activeDeckPkg.labelEn}
                                </span>
                              </div>

                              <motion.button
                                type="button"
                                whileTap={{ scale: 0.94 }}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setModalState({
                                    product: activeDeckProduct,
                                    outOfStock: false,
                                  });
                                }}
                                className="rounded-full bg-white hover:bg-emerald-400 px-4 py-2 text-xs font-bold text-[#050507] transition-colors shrink-0"
                              >
                                {copy.quickOrder}
                              </motion.button>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </section>

                {/* Category Rail (layoutId Spring Pill) + Filter Controls */}
                <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 border-y border-white/[0.07] py-2.5 sm:py-3">
                  <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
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
                          className={`relative shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium inline-flex items-center gap-1.5 transition-colors z-10 ${
                            active
                              ? "text-[#050507] font-bold"
                              : "text-zinc-400 hover:text-white"
                          }`}
                        >
                          {active && (
                            <motion.span
                              layoutId="v4-category-pill"
                              transition={{
                                type: "spring",
                                stiffness: 460,
                                damping: 34,
                              }}
                              className="absolute inset-0 rounded-full bg-white -z-10"
                            />
                          )}
                          {!active && (
                            <span className="absolute inset-0 rounded-full bg-[#0B0B0F] border border-white/[0.08] -z-20" />
                          )}
                          <span>{isAr ? cat.labelAr : cat.labelEn}</span>
                          <span
                            className={`text-[10px] font-mono tabular-nums ${
                              active ? "text-zinc-700" : "text-zinc-500"
                            }`}
                          >
                            {count}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-auto">
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.95 }}
                      onClick={() => setInStockOnly((prev) => !prev)}
                      className={`rounded-full border px-3 py-1.5 text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                        inStockOnly
                          ? "border-emerald-500/45 bg-emerald-500/15 text-emerald-300"
                          : "border-white/[0.08] bg-[#0B0B0F] text-zinc-300 hover:border-white/25"
                      }`}
                    >
                      <Check
                        className={`w-3.5 h-3.5 ${
                          inStockOnly ? "text-emerald-400" : "text-zinc-500"
                        }`}
                      />
                      <span>{isAr ? "المتوفر" : "In stock"}</span>
                    </motion.button>

                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.95 }}
                      onClick={cycleSort}
                      className="rounded-full border border-white/[0.08] bg-[#0B0B0F] hover:border-white/25 px-3 py-1.5 text-xs font-medium text-zinc-300 inline-flex items-center gap-1.5 transition-colors"
                    >
                      <ArrowUpDown className="w-3.5 h-3.5 text-zinc-500" />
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
                    </motion.button>

                    <div className="inline-flex rounded-full border border-white/[0.08] bg-[#0B0B0F] p-0.5">
                      <button
                        type="button"
                        onClick={() => setViewMode("grid")}
                        aria-label="Grid view"
                        className={`p-1.5 rounded-full transition-colors ${
                          viewMode === "grid"
                            ? "bg-white text-[#050507]"
                            : "text-zinc-500 hover:text-zinc-200"
                        }`}
                      >
                        <LayoutGrid className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setViewMode("list")}
                        aria-label="List view"
                        className={`p-1.5 rounded-full transition-colors ${
                          viewMode === "list"
                            ? "bg-white text-[#050507]"
                            : "text-zinc-500 hover:text-zinc-200"
                        }`}
                      >
                        <List className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </section>

                {/* Staggered Obsidian Collectible Grid / List */}
                {displayedProducts.length === 0 ? (
                  <div className="rounded-2xl border border-white/[0.08] bg-[#0B0B0F] p-12 text-center space-y-3">
                    <Package className="w-8 h-8 text-zinc-500 mx-auto" />
                    <h3 className="text-sm font-semibold">
                      {copy.noResultsTitle}
                    </h3>
                    <p className="text-xs text-zinc-400">{copy.noResultsBody}</p>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCategory("all");
                        setSearchQuery("");
                        setInStockOnly(false);
                      }}
                      className="rounded-full bg-white px-5 py-2 text-xs font-bold text-[#050507]"
                    >
                      {copy.resetFilters}
                    </button>
                  </div>
                ) : viewMode === "grid" ? (
                  <motion.div
                    key={staggerKey}
                    variants={GRID_STAGGER_VARIANTS}
                    initial="hidden"
                    animate="show"
                    className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 [contain:layout_style]"
                  >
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
                          priceUsd={defaultPkg.priceUsd}
                          currency={currency}
                          outOfStock={isOos}
                          onSelect={() =>
                            setModalState({ product, outOfStock: isOos })
                          }
                        />
                      );
                    })}
                  </motion.div>
                ) : (
                  <motion.div
                    key={staggerKey}
                    variants={GRID_STAGGER_VARIANTS}
                    initial="hidden"
                    animate="show"
                    className="space-y-2.5 [contain:layout_style]"
                  >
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
                          priceUsd={defaultPkg.priceUsd}
                          outOfStock={isOos}
                          onSelect={() =>
                            setModalState({ product, outOfStock: isOos })
                          }
                        />
                      );
                    })}
                  </motion.div>
                )}
              </>
            )}

            {activeTab === "wallet" && <WalletView variant="v4" />}
            {activeTab === "orders" && <OrdersView variant="v4" />}
            {activeTab === "top_buyers" && <TopBuyersView variant="v4" />}
            {activeTab === "api" && <V1ApiView variant="v4" />}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Edge-to-Edge Obsidian Mobile Dock with layoutId Gliding Indicator */}
      <nav className="fixed bottom-0 inset-x-0 z-30 md:hidden border-t border-white/[0.09] bg-[#070709]/96">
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
                  <motion.span
                    layoutId="v4-mobile-nav-indicator"
                    transition={{
                      type: "spring",
                      stiffness: 460,
                      damping: 34,
                    }}
                    className="absolute top-0 inset-x-3 h-0.5 bg-white rounded-b"
                  />
                )}
                <Icon className="w-4 h-4" />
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

      <V4BagDrawer
        open={bagOpen}
        onClose={() => setBagOpen(false)}
        onOpenOrders={() => setActiveTab("orders")}
      />
    </div>
  );
}
