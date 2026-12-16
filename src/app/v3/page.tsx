"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  BarChart3,
  CheckCircle2,
  Flame,
  Globe,
  Loader2,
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
import { QuickOrderModal } from "@/components/QuickOrderModal";
import { WalletView } from "@/components/views/WalletView";
import { OrdersView } from "@/components/views/OrdersView";
import { TopBuyersView } from "@/components/views/TopBuyersView";

export default function V3ObsidianCrimsonPage() {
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
    verifyPlayerId,
  } = useStore();
  const copy = UI_COPY[lang];

  const [activeTab, setActiveTab] = useState<ActiveTab>("store");

  // Modal state (including pre-filled handoff from Inline Express ID Panel)
  const [modalProduct, setModalProduct] = useState<Product | null>(null);
  const [modalPkgId, setModalPkgId] = useState<string | undefined>(undefined);
  const [modalTarget, setModalTarget] = useState<string | undefined>(undefined);
  const [modalVerifiedName, setModalVerifiedName] = useState<string | undefined>(
    undefined
  );

  // Express ID Top-Up Panel state
  const idGames = PRODUCTS.filter((p) => p.category === "games_id");
  const [expressGameId, setExpressGameId] = useState<string>(idGames[0].id);
  const expressGame = idGames.find((g) => g.id === expressGameId) || idGames[0];
  const [expressPkgId, setExpressPkgId] = useState<string>(
    expressGame.defaultPackageId
  );
  const [expressPlayerId, setExpressPlayerId] = useState<string>(
    expressGame.samplePlayerId || "5148920341"
  );
  const [expressVerifying, setExpressVerifying] = useState(false);
  const [expressProfile, setExpressProfile] = useState<{
    name: string;
    meta: string;
  } | null>(null);
  const [expressError, setExpressError] = useState<string | null>(null);

  const bestSellers = PRODUCTS.filter((p) => p.bestSeller);

  const handleSelectExpressGame = (game: Product) => {
    setExpressGameId(game.id);
    setExpressPkgId(game.defaultPackageId);
    setExpressPlayerId(game.samplePlayerId || "");
    setExpressProfile(null);
    setExpressError(null);
  };

  const handleExpressVerify = async () => {
    setExpressError(null);
    setExpressVerifying(true);
    try {
      const profile = await verifyPlayerId(expressPlayerId);
      setExpressProfile({
        name: profile.name,
        meta: `${profile.level} · ${profile.server}`,
      });
    } catch {
      setExpressError(copy.orderIdError);
      setExpressProfile(null);
    } finally {
      setExpressVerifying(false);
    }
  };

  const handleExpressCheckout = () => {
    setModalProduct(expressGame);
    setModalPkgId(expressPkgId);
    setModalTarget(expressPlayerId);
    setModalVerifiedName(expressProfile?.name);
  };

  const openStandardProductModal = (product: Product) => {
    setModalProduct(product);
    setModalPkgId(undefined);
    setModalTarget(undefined);
    setModalVerifiedName(undefined);
  };

  const navTabs: {
    id: ActiveTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: "store", label: copy.storeTab, icon: Store },
    { id: "wallet", label: copy.walletLabel, icon: Wallet },
    { id: "orders", label: copy.ordersTab, icon: ReceiptText },
    { id: "top_buyers", label: copy.topBuyersTab, icon: BarChart3 },
  ];

  return (
    <div
      className="min-h-dvh bg-[#0B0B0E] text-zinc-100 pb-20 md:pb-10"
      dir={lang === "ar" ? "rtl" : "ltr"}
    >
      {/* Engineered Esports Header */}
      <header className="sticky top-0 z-30 border-b border-[#272732] bg-[#0B0B0E]/95 backdrop-blur-md">
        <div className="mx-auto max-w-6xl px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 shrink-0">
            <Link href="/" title={copy.backToIndex} className="shrink-0">
              <AdrenLogo variant="v3" size={30} className="sm:w-[34px] sm:h-[34px]" />
            </Link>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span
                  className={`text-[13px] sm:text-base font-bold whitespace-nowrap ${
                    lang === "en" ? "tracking-tight" : ""
                  }`}
                >
                  {copy.brandName}
                </span>
                <span className="hidden sm:inline-flex items-center rounded bg-rose-600/15 border border-rose-500/30 px-1.5 py-0.5 text-[10px] font-mono font-semibold text-rose-400">
                  PRO
                </span>
              </div>
              <p className="hidden sm:block text-[10px] font-mono text-zinc-400 tabular-nums whitespace-nowrap">
                {copy.exchangeLabel}
              </p>
            </div>
          </div>

          {/* Desktop Nav */}
          <nav className="hidden md:flex items-center gap-1 rounded-xl border border-[#272732] bg-[#14141A] p-1">
            {navTabs.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  activeTab === t.id
                    ? "bg-rose-600 text-white font-semibold"
                    : "text-zinc-400 hover:text-white"
                }`}
              >
                {t.label}
              </button>
            ))}
          </nav>

          {/* Controls */}
          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleLang}
              className="rounded-lg border border-[#272732] bg-[#14141A] px-2 sm:px-2.5 py-1.5 text-[11px] font-semibold text-zinc-200 hover:border-zinc-500 transition-colors inline-flex items-center gap-1 whitespace-nowrap"
            >
              <Globe className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-zinc-400" />
              <span>{lang === "ar" ? "EN" : "AR"}</span>
            </button>

            <button
              type="button"
              onClick={toggleCurrency}
              className="rounded-lg border border-[#272732] bg-[#14141A] px-2 sm:px-2.5 py-1.5 text-[11px] font-semibold tabular-nums text-zinc-200 hover:border-zinc-500 transition-colors whitespace-nowrap"
            >
              {currency}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("wallet")}
              className="rounded-lg border border-rose-500/35 bg-rose-600/15 px-2.5 sm:px-3 py-1.5 text-[11px] sm:text-xs font-bold text-zinc-100 tabular-nums inline-flex items-center gap-1 sm:gap-1.5 hover:bg-rose-600/25 transition-colors whitespace-nowrap"
            >
              <Wallet className="w-3.5 h-3.5 text-rose-400 shrink-0" />
              <span>{formatPrice(walletBalanceUsd)}</span>
            </button>
          </div>
        </div>
        {/* Mobile Slim Exchange-Rate Strip */}
        <div className="flex sm:hidden items-center justify-between border-t border-[#272732]/80 px-3 py-1 text-[10px] text-zinc-400 tabular-nums">
          <span className="font-mono">{copy.exchangeLabel}</span>
          <span className="text-rose-400 font-medium">
            {lang === "ar" ? "محرك الشحن السريع" : "Pro Top-Up Engine"}
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-3.5 sm:px-6 pt-5 space-y-6">
        {activeTab === "store" && (
          <>
            {/* Inline "Instant ID Top-Up" Express Panel */}
            <section className="rounded-2xl border border-[#272732] bg-[#14141A] p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#272732] pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-rose-600/15 border border-rose-500/30 flex items-center justify-center text-rose-400">
                    <Zap className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="text-sm sm:text-base font-bold">
                      {copy.expressIdTitle}
                    </h2>
                    <p className="text-[11px] text-zinc-400">
                      {copy.expressIdSub}
                    </p>
                  </div>
                </div>
                <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-400">
                  <CheckCircle2 className="w-3 h-3" />
                  <span>{lang === "ar" ? "API متصل" : "Direct Node Active"}</span>
                </span>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                {/* Step 1 & 2: Choose Game + Verify Player ID */}
                <div className="lg:col-span-6 space-y-3">
                  <div>
                    <span className="block text-[11px] font-medium text-zinc-400 mb-1.5">
                      {copy.chooseGame}
                    </span>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {idGames.map((game) => {
                        const active = game.id === expressGame.id;
                        return (
                          <button
                            key={game.id}
                            type="button"
                            onClick={() => handleSelectExpressGame(game)}
                            className={`rounded-xl border p-2 flex items-center gap-2 text-start transition-colors ${
                              active
                                ? "border-rose-500 bg-rose-500/12 text-white"
                                : "border-[#272732] bg-[#0B0B0E] text-zinc-300 hover:border-zinc-600"
                            }`}
                          >
                            <Image
                              src={game.image}
                              alt={game.brandTag}
                              width={28}
                              height={28}
                              className="w-7 h-7 rounded-lg shrink-0"
                            />
                            <span className="text-[11px] font-semibold truncate">
                              {game.brandTag}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-[11px] font-medium text-zinc-400">
                        {copy.playerIdLabel}
                      </span>
                      {expressGame.samplePlayerId && (
                        <button
                          type="button"
                          onClick={() => {
                            setExpressPlayerId(expressGame.samplePlayerId || "");
                            setExpressProfile(null);
                            setExpressError(null);
                          }}
                          className="text-[10px] text-zinc-400 hover:text-white underline underline-offset-4"
                        >
                          {copy.useDemoId}
                        </button>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={expressPlayerId}
                        onChange={(e) => {
                          setExpressPlayerId(e.target.value);
                          setExpressProfile(null);
                          setExpressError(null);
                        }}
                        placeholder={copy.playerIdPlaceholder}
                        className="flex-1 rounded-xl border border-[#272732] bg-[#0B0B0E] px-3.5 py-2.5 text-xs sm:text-sm font-mono text-white outline-none focus:border-rose-500 transition-colors"
                      />
                      <button
                        type="button"
                        onClick={handleExpressVerify}
                        disabled={expressVerifying}
                        className="rounded-xl bg-rose-600 hover:bg-rose-500 px-4 py-2.5 text-xs font-semibold text-white inline-flex items-center gap-1.5 shrink-0 transition-colors disabled:opacity-60"
                      >
                        {expressVerifying ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            <span>{copy.verifying}</span>
                          </>
                        ) : (
                          <>
                            <UserCheck className="w-3.5 h-3.5" />
                            <span>{copy.verify}</span>
                          </>
                        )}
                      </button>
                    </div>
                    {expressError && (
                      <p className="text-[11px] text-rose-400 mt-1.5">{expressError}</p>
                    )}
                    {expressProfile && (
                      <div className="mt-2 rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-3 py-2 flex items-center justify-between text-xs">
                        <span className="inline-flex items-center gap-2 font-semibold text-emerald-300">
                          <ShieldCheck className="w-4 h-4 text-emerald-400" />
                          <span>{expressProfile.name}</span>
                        </span>
                        <span className="font-mono text-[11px] text-emerald-400">
                          {expressProfile.meta}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Step 3 & 4: Choose Package + Instant Checkout */}
                <div className="lg:col-span-6 flex flex-col justify-between gap-3">
                  <div>
                    <span className="block text-[11px] font-medium text-zinc-400 mb-1.5">
                      {copy.selectPackage}
                    </span>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {expressGame.packages.slice(0, 6).map((pkg) => {
                        const active = pkg.id === expressPkgId;
                        return (
                          <button
                            key={pkg.id}
                            type="button"
                            onClick={() => setExpressPkgId(pkg.id)}
                            className={`rounded-xl border p-2.5 text-start transition-colors ${
                              active
                                ? "border-rose-500 bg-rose-500/12"
                                : "border-[#272732] bg-[#0B0B0E] hover:border-zinc-600"
                            }`}
                          >
                            <span className="block text-[11px] font-semibold truncate text-zinc-100">
                              {lang === "ar" ? pkg.labelAr : pkg.labelEn}
                            </span>
                            <span className="block text-xs font-bold tabular-nums text-zinc-200 mt-0.5">
                              {formatPrice(pkg.priceUsd)}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleExpressCheckout}
                    className="w-full rounded-xl bg-rose-600 hover:bg-rose-500 py-3 px-4 text-xs sm:text-sm font-bold text-white inline-flex items-center justify-center gap-2 transition-all active:scale-[0.99]"
                  >
                    <Zap className="w-4 h-4" />
                    <span>{copy.instantCheckout}</span>
                  </button>
                </div>
              </div>
            </section>

            {/* Horizontal Best Sellers Carousel */}
            <section className="space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Flame className="w-4 h-4 text-rose-500" />
                  <h3
                    className={`text-xs sm:text-sm font-bold ${
                      lang === "en" ? "tracking-wide" : ""
                    }`}
                  >
                    {copy.bestSellers}
                  </h3>
                </div>
                <span className="text-[11px] font-mono text-zinc-500">
                  TOP {bestSellers.length}
                </span>
              </div>

              <div className="flex overflow-x-auto snap-x snap-mandatory no-scrollbar gap-2.5 pb-1">
                {bestSellers.map((item, idx) => {
                  const pkg =
                    item.packages.find((p) => p.id === item.defaultPackageId) ||
                    item.packages[0];
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => openStandardProductModal(item)}
                      className="min-w-[215px] sm:min-w-[235px] snap-start rounded-xl border border-[#272732] bg-[#14141A] hover:border-rose-500/45 p-3 flex items-center gap-3 text-start transition-colors"
                    >
                      <div className="relative shrink-0">
                        <Image
                          src={item.image}
                          alt={item.brandTag}
                          width={44}
                          height={44}
                          className="w-11 h-11 rounded-lg border border-white/10"
                        />
                        <span className="absolute -top-1.5 -start-1.5 rounded bg-rose-600 px-1 text-[9px] font-mono font-bold text-white">
                          0{idx + 1}
                        </span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold truncate text-zinc-100">
                          {lang === "ar" ? item.nameAr : item.nameEn}
                        </p>
                        <div className="flex items-center justify-between mt-1">
                          <span className="text-[10px] text-zinc-400 truncate">
                            {lang === "ar" ? pkg.labelAr : pkg.labelEn}
                          </span>
                          <span className="text-xs font-bold tabular-nums text-zinc-100">
                            {formatPrice(pkg.priceUsd)}
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Search + Bold Horizontal Category Pills with Item Counters */}
            <div className="space-y-3">
              <div className="relative">
                <Search className="w-4 h-4 text-zinc-500 absolute top-1/2 -translate-y-1/2 start-3.5" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={copy.searchPlaceholder}
                  className="w-full rounded-xl border border-[#272732] bg-[#14141A] ps-10 pe-4 py-2.5 text-xs sm:text-sm text-white placeholder:text-zinc-500 outline-none focus:border-rose-500 transition-colors"
                />
              </div>

              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                {CATEGORIES.map((cat) => {
                  const active = selectedCategory === cat.id;
                  const count =
                    cat.id === "all"
                      ? PRODUCTS.length
                      : PRODUCTS.filter((p) => p.category === cat.id).length;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSelectedCategory(cat.id)}
                      className={`shrink-0 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors inline-flex items-center gap-2 ${
                        active
                          ? "border-rose-500 bg-rose-600 text-white"
                          : "border-[#272732] bg-[#14141A] text-zinc-300 hover:border-zinc-500"
                      }`}
                    >
                      <span>{lang === "ar" ? cat.labelAr : cat.labelEn}</span>
                      <span
                        className={`rounded-md px-1.5 py-0.5 text-[10px] font-mono tabular-nums ${
                          active
                            ? "bg-black/25 text-white"
                            : "bg-[#0B0B0E] text-zinc-400"
                        }`}
                      >
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Dense High-Clarity 2-col Mobile / 4-col Desktop Grid */}
            {filteredProducts.length === 0 ? (
              <div className="rounded-2xl border border-[#272732] bg-[#14141A] p-10 text-center space-y-3">
                <Package className="w-8 h-8 text-zinc-500 mx-auto" />
                <h3 className="text-sm font-semibold">{copy.noResultsTitle}</h3>
                <p className="text-xs text-zinc-400">{copy.noResultsBody}</p>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory("all");
                    setSearchQuery("");
                  }}
                  className="rounded-xl bg-rose-600 text-white px-4 py-2 text-xs font-semibold"
                >
                  {copy.resetFilters}
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-3.5">
                {filteredProducts.map((product) => {
                  const defaultPkg =
                    product.packages.find(
                      (pk) => pk.id === product.defaultPackageId
                    ) || product.packages[0];

                  return (
                    <div
                      key={product.id}
                      onClick={() => openStandardProductModal(product)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          openStandardProductModal(product);
                        }
                      }}
                      className="group rounded-xl border border-[#272732] bg-[#14141A] p-3 sm:p-3.5 cursor-pointer transition-all hover:border-rose-500/55 flex flex-col justify-between gap-3"
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-mono text-[9px] sm:text-[10px] font-semibold tracking-wider text-zinc-400 truncate">
                            {product.brandTag}
                          </span>
                          <span className="rounded border border-emerald-500/20 bg-emerald-500/10 px-1.5 py-0.5 text-[9px] font-medium text-emerald-400 shrink-0 tabular-nums">
                            {defaultPkg.stock}
                          </span>
                        </div>

                        <div className="flex items-center gap-2.5">
                          <Image
                            src={product.image}
                            alt={lang === "ar" ? product.nameAr : product.nameEn}
                            width={44}
                            height={44}
                            className="w-10 h-10 sm:w-11 sm:h-11 rounded-lg border border-white/10 shrink-0"
                          />
                          <div className="min-w-0">
                            <h3 className="text-xs sm:text-sm font-bold text-zinc-100 line-clamp-2 leading-snug">
                              {lang === "ar" ? product.nameAr : product.nameEn}
                            </h3>
                          </div>
                        </div>

                        <p className="text-[11px] text-zinc-400 truncate">
                          {lang === "ar"
                            ? defaultPkg.labelAr
                            : defaultPkg.labelEn}
                        </p>
                      </div>

                      <div className="pt-2.5 border-t border-[#272732] flex items-center justify-between gap-2">
                        <span className="text-xs sm:text-sm font-bold tabular-nums text-zinc-100">
                          {formatPrice(defaultPkg.priceUsd)}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openStandardProductModal(product);
                          }}
                          className="rounded-lg bg-rose-600 hover:bg-rose-500 px-2.5 py-1.5 text-[10px] sm:text-xs font-semibold text-white transition-colors shrink-0"
                        >
                          {copy.buyNow}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}

        {activeTab === "wallet" && <WalletView variant="v3" />}
        {activeTab === "orders" && <OrdersView variant="v3" />}
        {activeTab === "top_buyers" && <TopBuyersView variant="v3" />}
      </main>

      {/* Mobile Bottom Dock with Crimson Top Active Line */}
      <nav className="fixed bottom-0 inset-x-0 z-30 md:hidden border-t border-[#272732] bg-[#0B0B0E]/95 backdrop-blur-lg">
        <div className="grid grid-cols-4 h-16">
          {navTabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`relative flex flex-col items-center justify-center gap-1 text-[10px] transition-colors ${
                  active ? "text-white font-semibold" : "text-zinc-500"
                }`}
              >
                {active && (
                  <span className="absolute top-0 inset-x-4 h-0.5 bg-rose-600 rounded-b" />
                )}
                <Icon className={`w-4 h-4 ${active ? "text-rose-500" : ""}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Quick Order Sheet */}
      <QuickOrderModal
        product={modalProduct}
        variant="v3"
        initialPackageId={modalPkgId}
        initialTargetValue={modalTarget}
        initialVerifiedName={modalVerifiedName}
        onClose={() => setModalProduct(null)}
        onGoToOrders={() => setActiveTab("orders")}
      />
    </div>
  );
}
