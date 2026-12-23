"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUpDown,
  Check,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  List,
  Package,
  Search,
  Zap,
} from "lucide-react";
import { UI_COPY } from "@/data/translations";
import { useStore } from "@/context/StoreContext";
import { getEffectiveUnitPrice } from "@/lib/pricing";
import { StoreShell } from "@/components/layout/StoreShell";
import {
  V4BrandEmblem,
  V4CollectibleCard,
  V4ListRow,
  getVisualConfig,
} from "@/components/v4/V4BrandArtwork";
import { V4ProductModal } from "@/components/v4/V4ProductModal";
import { AnimatedPrice } from "@/components/v4/AnimatedNumber";
import type {
  LiveDispatchRecord,
  StoreCategory,
  StoreProduct,
} from "@/types/store";

const GRID_STAGGER_VARIANTS = {
  hidden: {},
  show: {
    transition: {
      staggerChildren: 0.04,
    },
  },
};

export function StorefrontClient({
  categories,
  products,
  liveDispatches,
}: {
  categories: StoreCategory[];
  products: StoreProduct[];
  liveDispatches: LiveDispatchRecord[];
}) {
  const router = useRouter();
  const {
    lang,
    currency,
    settings,
    profile,
    selectedCategory,
    setSelectedCategory,
    searchQuery,
    setSearchQuery,
  } = useStore();

  const isAr = lang === "ar";
  const copy = UI_COPY[lang];

  const [deckIndex, setDeckIndex] = useState(0);
  const [deckDir, setDeckDir] = useState(1);
  const [liveTick, setLiveTick] = useState(0);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sortMode, setSortMode] = useState<"featured" | "price_asc" | "alpha">(
    "featured"
  );
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [selectedProduct, setSelectedProduct] = useState<StoreProduct | null>(
    null
  );
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    if (liveDispatches.length <= 1) return;
    const timer = setInterval(() => {
      setLiveTick((prev) => (prev + 1) % liveDispatches.length);
    }, 4000);
    return () => clearInterval(timer);
  }, [liveDispatches.length]);

  const deckProducts = useMemo(() => {
    const featured = products.filter((p) => p.is_featured);
    return (featured.length > 0 ? featured : products).slice(0, 4);
  }, [products]);

  const activeDeckProduct =
    deckProducts[deckIndex % Math.max(1, deckProducts.length)] || products[0];
  const activeDeckCfg = activeDeckProduct
    ? getVisualConfig(activeDeckProduct.slug, activeDeckProduct)
    : getVisualConfig("pubg-uc");
  const activeDeckPkg = activeDeckProduct
    ? activeDeckProduct.packages.find((pk) => pk.is_popular) ||
      activeDeckProduct.packages[0]
    : null;

  const stepDeck = (delta: number) => {
    if (deckProducts.length <= 1) return;
    setDeckDir(delta);
    setDeckIndex(
      (prev) => (prev + delta + deckProducts.length) % deckProducts.length
    );
  };

  const categoryCountMap = useMemo(() => {
    const map: Record<string, number> = { all: products.length };
    for (const c of categories) map[c.slug] = 0;
    for (const p of products) {
      if (p.category_slug) {
        map[p.category_slug] = (map[p.category_slug] ?? 0) + 1;
      }
    }
    return map;
  }, [categories, products]);

  const displayedProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((p) => {
      if (selectedCategory !== "all" && p.category_slug !== selectedCategory) {
        return false;
      }
      const defPkg = p.packages.find((x) => x.is_popular) || p.packages[0];
      if (inStockOnly && (!defPkg || defPkg.available_stock <= 0)) {
        return false;
      }
      if (!q) return true;
      return (
        p.name_ar.toLowerCase().includes(q) ||
        p.name_en.toLowerCase().includes(q) ||
        p.brand_tag.toLowerCase().includes(q) ||
        p.subtitle_ar.toLowerCase().includes(q) ||
        p.subtitle_en.toLowerCase().includes(q)
      );
    });

    if (sortMode === "price_asc") {
      return [...list].sort((a, b) => {
        const pa =
          (a.packages.find((x) => x.is_popular) || a.packages[0])?.price_usd ??
          0;
        const pb =
          (b.packages.find((x) => x.is_popular) || b.packages[0])?.price_usd ??
          0;
        return pa - pb;
      });
    }
    if (sortMode === "alpha") {
      return [...list].sort((a, b) =>
        isAr
          ? a.name_ar.localeCompare(b.name_ar, "ar")
          : a.name_en.localeCompare(b.name_en, "en")
      );
    }
    return list;
  }, [products, selectedCategory, inStockOnly, searchQuery, sortMode, isAr]);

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

  const activeLive =
    liveDispatches.length > 0
      ? liveDispatches[liveTick % liveDispatches.length]
      : null;

  return (
    <StoreShell
      pointerSpotlight
      heroGlowSlot={
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 inset-x-0 h-[420px] overflow-hidden"
        >
          <AnimatePresence mode="sync">
            <motion.div
              key={`${activeDeckProduct?.slug || "default"}-${isAr ? "rtl" : "ltr"}`}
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
      }
    >
      <div className="space-y-4 sm:space-y-6">
        {/* Live Ticker */}
        {settings.live_ticker_enabled && (
          <div className="rounded-xl border border-white/[0.08] bg-[#09090D] px-3 py-2 flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2 min-w-0 flex-1">
              <span className="inline-flex items-center gap-1.5 text-[10px] font-bold text-emerald-400 shrink-0">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
                </span>
                <span>{isAr ? "مباشر" : "LIVE"}</span>
              </span>
              <span className="text-zinc-700 shrink-0">·</span>

              <div className="relative flex-1 h-4 overflow-hidden">
                <AnimatePresence mode="wait">
                  <motion.p
                    key={activeLive?.order_number || "idle"}
                    initial={{ opacity: 0, y: 7 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -7 }}
                    transition={{ duration: 0.22, ease: "easeOut" }}
                    className="text-[11px] sm:text-xs text-zinc-300 truncate"
                  >
                    {activeLive
                      ? isAr
                        ? `تم تسليم #${activeLive.order_number} · ${activeLive.product_name_ar} (${activeLive.package_label_ar})`
                        : `Delivered #${activeLive.order_number} · ${activeLive.product_name_en} (${activeLive.package_label_en})`
                      : isAr
                      ? "خزنة أدرين تعمل الآن · التسليم الفوري مفعّل 24/7"
                      : "ADREN Vault online · Instant delivery active 24/7"}
                  </motion.p>
                </AnimatePresence>
              </div>
            </div>

            <Link
              href="/wallet"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-[#0E0E14] px-2.5 py-0.5 text-[10px] text-zinc-300 hover:border-emerald-500/40 shrink-0 transition-colors"
            >
              <Zap className="w-3 h-3 text-emerald-400" />
              <span>{isAr ? "شحن المحفظة" : "Top Up Wallet"}</span>
            </Link>
          </div>
        )}

        {/* Obsidian Noir Editorial Hero */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-7 items-center">
          <div className="lg:col-span-6 space-y-3 sm:space-y-4">
            <h1
              className={`text-[24px] sm:text-4xl lg:text-[40px] font-bold leading-[1.15] text-white ${
                isAr ? "" : "font-display tracking-tight"
              }`}
            >
              {isAr
                ? settings.hero_banner_title_ar
                : settings.hero_banner_title_en}
            </h1>

            <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed max-w-xl">
              {isAr
                ? settings.hero_banner_subtitle_ar
                : settings.hero_banner_subtitle_en}
            </p>

            <div className="relative">
              <Search className="w-4 h-4 text-zinc-500 absolute top-1/2 -translate-y-1/2 start-3.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={copy.searchPlaceholder}
                className="w-full rounded-full border border-white/[0.1] bg-[#0B0B0F] ps-10 pe-4 py-2.5 text-xs sm:text-sm text-white placeholder:text-zinc-500 outline-none focus:border-emerald-500/60 transition-colors"
              />
            </div>

            {deckProducts.length > 0 && (
              <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
                {deckProducts.map((p) => {
                  const defaultPkg =
                    p.packages.find((pk) => pk.is_popular) || p.packages[0];
                  return (
                    <motion.button
                      key={p.id}
                      type="button"
                      whileTap={{ scale: 0.96 }}
                      onClick={() => setSelectedProduct(p)}
                      className="rounded-full border border-white/[0.09] bg-[#0B0B0F] hover:border-white/25 px-3 py-1.5 inline-flex items-center gap-2 text-[11px] font-semibold text-zinc-200 transition-colors whitespace-nowrap shrink-0"
                    >
                      <V4BrandEmblem
                        productSlug={p.slug}
                        imageUrl={p.image_url}
                        size={13}
                      />
                      <span>{p.brand_tag}</span>
                      {defaultPkg && (
                        <span className="text-[10px] text-emerald-400 tabular-nums">
                          {defaultPkg.available_stock}
                        </span>
                      )}
                    </motion.button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Interactive Border-Beam Spotlight Deck */}
          {activeDeckProduct && activeDeckPkg && (
            <div className="lg:col-span-6">
              <div
                onTouchStart={(e) => {
                  touchStartRef.current = {
                    x: e.touches[0].clientX,
                    y: e.touches[0].clientY,
                  };
                }}
                onTouchEnd={(e) => {
                  const start = touchStartRef.current;
                  touchStartRef.current = null;
                  if (!start) return;
                  const dx = e.changedTouches[0].clientX - start.x;
                  const dy = e.changedTouches[0].clientY - start.y;
                  if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy)) {
                    stepDeck(dx < 0 ? 1 : -1);
                  }
                }}
                className="relative rounded-3xl p-[1.5px] overflow-hidden touch-pan-y"
              >
                <div
                  aria-hidden="true"
                  className="adren-border-beam pointer-events-none absolute top-1/2 left-1/2 w-[180%] aspect-square"
                  style={{
                    background:
                      "conic-gradient(from 0deg, transparent 0deg, transparent 285deg, rgba(16,185,129,0.85) 332deg, rgba(255,255,255,0.6) 352deg, transparent 360deg)",
                  }}
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-3xl border border-white/[0.08]"
                />

                <div className="relative z-10 rounded-[22.5px] bg-[#0B0B0F] overflow-hidden">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={activeDeckProduct.id}
                      initial={{ opacity: 0, x: deckDir * 16 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: deckDir * -16 }}
                      transition={{ duration: 0.2, ease: "easeOut" }}
                      className="p-4 sm:p-5 space-y-4 sm:space-y-5 relative overflow-hidden"
                    >
                      <div
                        className="absolute inset-0 pointer-events-none"
                        style={{
                          background: `radial-gradient(ellipse 75% 65% at 50% 0%, ${activeDeckCfg.spotlightHex}38 0%, transparent 72%)`,
                        }}
                      />

                      <div className="relative flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-black/55 border border-white/12 px-2.5 py-1 text-[10px] font-semibold text-zinc-200">
                          <Zap className="w-3 h-3 text-emerald-400" />
                          <span>
                            {isAr
                              ? activeDeckCfg.badgeAr
                              : activeDeckCfg.badgeEn}
                          </span>
                        </span>

                        {deckProducts.length > 1 && (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => stepDeck(-1)}
                              aria-label="Previous"
                              className="w-7 h-7 rounded-full border border-white/12 bg-black/45 hover:bg-white/10 flex items-center justify-center text-zinc-300 transition-colors"
                            >
                              {isAr ? (
                                <ChevronRight className="w-3.5 h-3.5" />
                              ) : (
                                <ChevronLeft className="w-3.5 h-3.5" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => stepDeck(1)}
                              aria-label="Next"
                              className="w-7 h-7 rounded-full border border-white/12 bg-black/45 hover:bg-white/10 flex items-center justify-center text-zinc-300 transition-colors"
                            >
                              {isAr ? (
                                <ChevronLeft className="w-3.5 h-3.5" />
                              ) : (
                                <ChevronRight className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>
                        )}
                      </div>

                      <div className="relative flex items-center gap-4">
                        <div
                          className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl border border-white/15 bg-white/[0.06] flex items-center justify-center shrink-0"
                          style={{
                            boxShadow: `inset 0 1px 0 rgba(255,255,255,0.22), 0 16px 32px -8px ${activeDeckCfg.spotlightHex}66`,
                          }}
                        >
                          <V4BrandEmblem
                            productSlug={activeDeckProduct.slug}
                            imageUrl={activeDeckProduct.image_url}
                            size={34}
                          />
                        </div>
                        <div className="min-w-0">
                          <span
                            dir="ltr"
                            className="font-mono text-[10px] font-semibold uppercase tracking-wider text-zinc-400"
                          >
                            {activeDeckProduct.brand_tag}
                          </span>
                          <h2 className="text-base sm:text-xl font-bold text-white leading-tight truncate mt-0.5">
                            {isAr
                              ? activeDeckProduct.name_ar
                              : activeDeckProduct.name_en}
                          </h2>
                          <p className="text-[11px] sm:text-xs text-zinc-400 mt-1 line-clamp-1">
                            {isAr
                              ? activeDeckProduct.subtitle_ar
                              : activeDeckProduct.subtitle_en}
                          </p>
                        </div>
                      </div>

                      <div className="relative pt-3.5 border-t border-white/[0.08] flex items-center justify-between gap-3">
                        <div className="flex items-baseline gap-2.5 flex-wrap">
                          <AnimatedPrice
                            usd={getEffectiveUnitPrice(activeDeckPkg, profile)}
                            className="font-display text-xl sm:text-2xl font-bold text-white"
                          />
                          <span
                            dir={
                              isAr &&
                              /[\u0600-\u06FF]/.test(activeDeckPkg.label_ar)
                                ? "rtl"
                                : "ltr"
                            }
                            className="text-xs font-medium text-emerald-400 inline-block"
                          >
                            {isAr
                              ? activeDeckPkg.label_ar
                              : activeDeckPkg.label_en}
                          </span>
                        </div>

                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.95 }}
                          onClick={() => setSelectedProduct(activeDeckProduct)}
                          className="rounded-full bg-white hover:bg-emerald-400 px-4 py-2 text-xs font-bold text-[#050507] transition-colors shrink-0"
                        >
                          {copy.quickOrder}
                        </motion.button>
                      </div>
                    </motion.div>
                  </AnimatePresence>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Categories & Sort Controls */}
        <section className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-1">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
            {[
              {
                slug: "all",
                name_ar: "الكل",
                name_en: "All",
              },
              ...categories.filter((c) => (categoryCountMap[c.slug] ?? 0) > 0),
            ].map((cat) => {
              const active = selectedCategory === cat.slug;
              return (
                <button
                  key={cat.slug}
                  type="button"
                  onClick={() => setSelectedCategory(cat.slug)}
                  className={`relative rounded-full border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap inline-flex items-center gap-1.5 shrink-0 ${
                    active
                      ? "border-transparent text-[#050507] font-semibold"
                      : "border-white/[0.08] bg-[#0B0B0F] text-zinc-300 hover:border-white/25"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="adren-category-active-pill"
                      transition={{
                        type: "spring",
                        stiffness: 460,
                        damping: 34,
                      }}
                      className="absolute inset-0 rounded-full bg-white -z-0"
                    />
                  )}
                  <span className="relative z-10">
                    {isAr ? cat.name_ar : cat.name_en}
                  </span>
                  <span
                    className={`relative z-10 text-[10px] tabular-nums ${
                      active ? "text-zinc-600" : "text-zinc-500"
                    }`}
                  >
                    {categoryCountMap[cat.slug] ?? 0}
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

        {/* Product Grid / List */}
        {displayedProducts.length === 0 ? (
          <div className="rounded-2xl border border-white/[0.08] bg-[#0B0B0F] p-12 text-center space-y-3">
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
              className="rounded-full bg-white text-[#050507] px-4 py-2 text-xs font-semibold hover:bg-zinc-200 transition-colors"
            >
              {copy.resetFilters}
            </button>
          </div>
        ) : viewMode === "grid" ? (
          <motion.section
            key={`grid-${staggerKey}`}
            variants={GRID_STAGGER_VARIANTS}
            initial="hidden"
            animate="show"
            className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4"
          >
            {displayedProducts.map((product) => {
              const defaultPkg =
                product.packages.find((pk) => pk.is_popular) ||
                product.packages[0];
              const isOos = (defaultPkg?.available_stock ?? 0) <= 0;
              const price = getEffectiveUnitPrice(defaultPkg, profile);
              return (
                <V4CollectibleCard
                  key={product.id}
                  product={product}
                  lang={lang}
                  priceUsd={price}
                  currency={currency}
                  outOfStock={isOos}
                  onSelect={() => setSelectedProduct(product)}
                />
              );
            })}
          </motion.section>
        ) : (
          <motion.section
            key={`list-${staggerKey}`}
            variants={GRID_STAGGER_VARIANTS}
            initial="hidden"
            animate="show"
            className="grid grid-cols-1 md:grid-cols-2 gap-2.5 sm:gap-3"
          >
            {displayedProducts.map((product) => {
              const defaultPkg =
                product.packages.find((pk) => pk.is_popular) ||
                product.packages[0];
              const isOos = (defaultPkg?.available_stock ?? 0) <= 0;
              const price = getEffectiveUnitPrice(defaultPkg, profile);
              return (
                <V4ListRow
                  key={product.id}
                  product={product}
                  lang={lang}
                  priceUsd={price}
                  outOfStock={isOos}
                  onSelect={() => setSelectedProduct(product)}
                />
              );
            })}
          </motion.section>
        )}
      </div>

      <V4ProductModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onGoToOrders={() => router.push("/orders")}
      />
    </StoreShell>
  );
}
