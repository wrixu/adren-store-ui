"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowUpLeft,
  ArrowUpRight,
  BarChart3,
  Globe,
  Package,
  ReceiptText,
  Search,
  Store,
  Wallet,
} from "lucide-react";
import { ActiveTab, Product } from "@/types/store";
import { CATEGORIES, PRODUCTS, TOP_BUYERS } from "@/data/mockData";
import { UI_COPY } from "@/data/translations";
import { useStore } from "@/context/StoreContext";
import { AdrenLogo } from "@/components/AdrenLogo";
import { QuickOrderModal } from "@/components/QuickOrderModal";
import { WalletView } from "@/components/views/WalletView";
import { OrdersView } from "@/components/views/OrdersView";
import { TopBuyersView } from "@/components/views/TopBuyersView";

export default function V2MonochromeOnyxPage() {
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

  const featuredDrops = PRODUCTS.filter((p) => p.featured);
  const ArrowIcon = lang === "ar" ? ArrowUpLeft : ArrowUpRight;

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
      className="min-h-dvh bg-[#09090B] text-zinc-50 pb-20 md:pb-10"
      dir={lang === "ar" ? "rtl" : "ltr"}
    >
      {/* Ultra-Minimal Monochrome Top Bar */}
      <header className="sticky top-0 z-30 border-b border-white/[0.08] bg-[#09090B]/90 backdrop-blur-xl">
        <div className="mx-auto max-w-6xl px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 shrink-0">
            <Link href="/" title={copy.backToIndex} className="shrink-0">
              <AdrenLogo variant="v2" size={30} className="sm:w-8 sm:h-8" />
            </Link>
            <div className="min-w-0">
              <span
                className={`block text-[13px] sm:text-sm font-semibold whitespace-nowrap ${
                  lang === "en" ? "tracking-tight" : ""
                }`}
              >
                {copy.brandName}
              </span>
              <span className="hidden sm:block text-[10px] font-mono text-zinc-400 tabular-nums whitespace-nowrap">
                {copy.exchangeLabel}
              </span>
            </div>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-1">
            {navTabs.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`rounded-full px-3.5 py-1.5 text-xs transition-colors whitespace-nowrap ${
                  activeTab === t.id
                    ? "bg-white text-[#09090B] font-semibold"
                    : "text-zinc-400 hover:text-white"
                }`}
              >
                {t.label}
              </button>
            ))}
          </nav>

          {/* Right Monochrome Controls */}
          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleLang}
              className="rounded-full border border-white/[0.09] bg-[#131316] px-2 sm:px-2.5 py-1.5 text-[11px] font-medium text-zinc-300 hover:text-white hover:border-white/25 transition-colors inline-flex items-center gap-1 whitespace-nowrap"
            >
              <Globe className="w-3 h-3 text-zinc-500" />
              <span>{lang === "ar" ? "EN" : "عربي"}</span>
            </button>

            <button
              type="button"
              onClick={toggleCurrency}
              className="rounded-full border border-white/[0.09] bg-[#131316] px-2 sm:px-2.5 py-1.5 text-[11px] font-medium tabular-nums text-zinc-300 hover:text-white hover:border-white/25 transition-colors whitespace-nowrap"
            >
              {currency}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("wallet")}
              className="rounded-full border border-white/15 bg-white text-[#09090B] px-2.5 sm:px-3 py-1.5 text-[11px] sm:text-xs font-semibold tabular-nums inline-flex items-center gap-1 sm:gap-1.5 hover:bg-zinc-200 transition-colors whitespace-nowrap"
            >
              <Wallet className="w-3.5 h-3.5 shrink-0" />
              <span>{formatPrice(walletBalanceUsd)}</span>
            </button>
          </div>
        </div>
        {/* Mobile Slim Exchange-Rate Strip */}
        <div className="flex sm:hidden items-center justify-between border-t border-white/[0.06] px-3 py-1 text-[10px] text-zinc-400 tabular-nums">
          <span className="font-mono">{copy.exchangeLabel}</span>
          <span>{lang === "ar" ? "استوديو أدرين الرقمي" : "ADREN Studio"}</span>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 sm:px-6 pt-6 space-y-7">
        {activeTab === "store" && (
          <>
            {/* Asymmetric Bento Hero on Desktop (Stacked Cleanly on Mobile) */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              {/* Featured Drops Main Bento */}
              <div className="lg:col-span-8 rounded-2xl border border-white/[0.08] bg-[#131316] p-5 sm:p-6 flex flex-col justify-between gap-5">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`text-[11px] font-medium text-zinc-400 ${
                      lang === "en" ? "font-mono uppercase tracking-widest" : ""
                    }`}
                  >
                    {copy.featuredDrops}
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-[11px] text-zinc-400">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                    {lang === "ar" ? "تسليم مؤتمت نشط" : "Automated fulfillment live"}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {featuredDrops.map((item) => {
                    const pkg =
                      item.packages.find((p) => p.id === item.defaultPackageId) ||
                      item.packages[0];
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setSelectedProduct(item)}
                        className="group min-w-0 rounded-xl border border-white/[0.08] p-3.5 text-start transition-all hover:border-white/25 flex flex-col justify-between gap-4 overflow-hidden"
                        style={{
                          background: `radial-gradient(circle at 80% 15%, ${item.accentHex}24, transparent 65%), #09090B`,
                        }}
                      >
                        <div className="flex items-center justify-between">
                          <Image
                            src={item.image}
                            alt={lang === "ar" ? item.nameAr : item.nameEn}
                            width={40}
                            height={40}
                            className="w-10 h-10 rounded-lg border border-white/10"
                          />
                          <ArrowIcon className="w-4 h-4 text-zinc-500 group-hover:text-white transition-colors" />
                        </div>
                        <div className="min-w-0 w-full">
                          <p className="text-xs font-semibold text-zinc-100 truncate">
                            {lang === "ar" ? item.nameAr : item.nameEn}
                          </p>
                          <div className="mt-1 flex items-center justify-between gap-2 text-[11px]">
                            <span className="text-zinc-400 truncate">
                              {lang === "ar" ? pkg.labelAr : pkg.labelEn}
                            </span>
                            <span className="font-semibold text-white tabular-nums shrink-0">
                              {formatPrice(pkg.priceUsd)}
                            </span>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Compact Top Buyers Bento Strip (No cheesy trophies, clean numeric ranks) */}
              <div className="lg:col-span-4 rounded-2xl border border-white/[0.08] bg-[#131316] p-5 flex flex-col justify-between gap-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-zinc-100">
                    {copy.topBuyersTab}
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveTab("top_buyers")}
                    className="text-[11px] text-zinc-400 hover:text-white transition-colors"
                  >
                    {lang === "ar" ? "عرض الكل" : "View all"}
                  </button>
                </div>

                <div className="space-y-2">
                  {TOP_BUYERS.slice(0, 4).map((buyer) => (
                    <div
                      key={buyer.rank}
                      className="rounded-xl border border-white/[0.06] bg-[#09090B] px-3 py-2 flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="font-mono text-xs font-bold text-zinc-400 w-6">
                          #{buyer.rank}
                        </span>
                        <span
                          dir="ltr"
                          className="font-mono text-xs text-zinc-200 truncate inline-block [unicode-bidi:isolate]"
                        >
                          {buyer.maskedHandle}
                        </span>
                      </div>
                      <span className="text-xs font-semibold tabular-nums text-white shrink-0">
                        {formatPrice(buyer.totalSpentUsd)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* Studio Search & Minimal Category Rail */}
            <div className="space-y-3">
              <div className="relative">
                <Search className="w-4 h-4 text-zinc-500 absolute top-1/2 -translate-y-1/2 start-3.5" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={copy.searchPlaceholder}
                  className="w-full rounded-xl border border-white/[0.08] bg-[#131316] ps-10 pe-4 py-2.5 text-xs sm:text-sm text-white placeholder:text-zinc-500 outline-none focus:border-white/25 transition-colors"
                />
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar border-b border-white/[0.08] pb-3">
                {CATEGORIES.map((cat) => {
                  const active = selectedCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSelectedCategory(cat.id)}
                      className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs transition-colors ${
                        active
                          ? "bg-white text-[#09090B] font-semibold"
                          : "bg-[#131316] text-zinc-400 border border-white/[0.06] hover:text-zinc-100"
                      }`}
                    >
                      {lang === "ar" ? cat.labelAr : cat.labelEn}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Full-Bleed Dark-Gradient Editorial Product Cards */}
            {filteredProducts.length === 0 ? (
              <div className="rounded-2xl border border-white/[0.08] bg-[#131316] p-12 text-center space-y-3">
                <Package className="w-8 h-8 text-zinc-500 mx-auto" />
                <h3 className="text-sm font-semibold">{copy.noResultsTitle}</h3>
                <p className="text-xs text-zinc-400">{copy.noResultsBody}</p>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory("all");
                    setSearchQuery("");
                  }}
                  className="rounded-full bg-white text-[#09090B] px-5 py-2 text-xs font-semibold"
                >
                  {copy.resetFilters}
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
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
                      className="group rounded-2xl border border-white/[0.08] bg-[#131316] overflow-hidden cursor-pointer transition-all hover:border-white/25 flex flex-col justify-between"
                    >
                      {/* Editorial Full-Bleed Artwork Gradient Header */}
                      <div
                        className="p-5 flex items-center justify-between gap-4 border-b border-white/[0.06]"
                        style={{
                          background: `radial-gradient(circle at 85% 20%, ${product.accentHex}28, transparent 62%), linear-gradient(180deg, ${product.surfaceTint}95 0%, #131316 100%)`,
                        }}
                      >
                        <div className="space-y-1.5 min-w-0">
                          <div className="inline-flex items-center gap-1.5 text-[11px] text-zinc-300">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                            <span className="tabular-nums">
                              {defaultPkg.stock} {copy.inStock}
                            </span>
                          </div>
                          <h3 className="text-sm sm:text-base font-semibold text-white truncate">
                            {lang === "ar" ? product.nameAr : product.nameEn}
                          </h3>
                          <p className="text-xs text-zinc-400 truncate">
                            {lang === "ar" ? product.subtitleAr : product.subtitleEn}
                          </p>
                        </div>

                        <Image
                          src={product.image}
                          alt={lang === "ar" ? product.nameAr : product.nameEn}
                          width={56}
                          height={56}
                          className="w-14 h-14 rounded-2xl border border-white/15 shrink-0 transition-transform duration-200 group-hover:scale-105"
                        />
                      </div>

                      {/* Minimal Monochrome Bottom Action Row */}
                      <div className="px-5 py-3.5 flex items-center justify-between gap-3">
                        <div>
                          <span className="block text-[11px] text-zinc-400">
                            {lang === "ar"
                              ? defaultPkg.labelAr
                              : defaultPkg.labelEn}
                          </span>
                          <span className="text-base font-bold tabular-nums text-white">
                            {formatPrice(defaultPkg.priceUsd)}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedProduct(product);
                          }}
                          className="rounded-full bg-white text-[#09090B] px-4 py-2 text-xs font-semibold hover:bg-zinc-200 active:scale-95 transition-all"
                        >
                          {copy.quickOrder}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}

        {activeTab === "wallet" && <WalletView variant="v2" />}
        {activeTab === "orders" && <OrdersView variant="v2" />}
        {activeTab === "top_buyers" && <TopBuyersView variant="v2" />}
      </main>

      {/* Hairline Edge-to-Edge Native Mobile Tab Bar */}
      <nav className="fixed bottom-0 inset-x-0 z-30 md:hidden border-t border-white/[0.08] bg-[#09090B]/95 backdrop-blur-lg">
        <div className="grid grid-cols-4 h-16">
          {navTabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex flex-col items-center justify-center gap-1 text-[10px] transition-colors ${
                  active ? "text-white font-semibold" : "text-zinc-500"
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Slide-Up Quick Checkout Sheet */}
      <QuickOrderModal
        product={selectedProduct}
        variant="v2"
        onClose={() => setSelectedProduct(null)}
        onGoToOrders={() => setActiveTab("orders")}
      />
    </div>
  );
}
