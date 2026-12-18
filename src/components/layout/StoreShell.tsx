"use client";

import React, { Suspense, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import {
  BarChart3,
  Globe,
  Headphones,
  LogIn,
  MessageCircle,
  ReceiptText,
  Send,
  Shield,
  ShoppingBag,
  Store,
  UserCheck,
  Wallet,
} from "lucide-react";
import { UI_COPY } from "@/data/translations";
import { useStore } from "@/context/StoreContext";
import { AdrenLogo } from "@/components/AdrenLogo";
import { AnimatedPrice } from "@/components/v4/AnimatedNumber";
import { V4AuthOverlay } from "@/components/v4/V4AuthOverlay";
import { V4BagDrawer } from "@/components/v4/V4BagDrawer";

function AuthQueryWatcher() {
  const searchParams = useSearchParams();
  const { openAuthModal } = useStore();

  useEffect(() => {
    if (searchParams.get("auth") === "signin") {
      const t = setTimeout(() => openAuthModal(), 0);
      return () => clearTimeout(t);
    }
  }, [searchParams, openAuthModal]);

  return null;
}

export function StoreShell({
  children,
  heroGlowSlot,
  pointerSpotlight = false,
}: {
  children: React.ReactNode;
  heroGlowSlot?: React.ReactNode;
  pointerSpotlight?: boolean;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    lang,
    toggleLang,
    currency,
    toggleCurrency,
    exchangeRate,
    settings,
    user,
    profile,
    walletBalanceUsd,
    bag,
    authModalOpen,
    openAuthModal,
    closeAuthModal,
    bagDrawerOpen,
    openBagDrawer,
    closeBagDrawer,
  } = useStore();

  const isAr = lang === "ar";
  const copy = UI_COPY[lang];
  const bagCount = bag.reduce((sum, item) => sum + item.quantity, 0);

  const pageShellRef = useRef<HTMLDivElement | null>(null);
  const pointerSpotRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!pointerSpotlight) return;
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
  }, [pointerSpotlight]);

  const navItems = [
    { href: "/", label: copy.storeTab, icon: Store, match: (p: string) => p === "/" },
    {
      href: "/wallet",
      label: copy.walletLabel,
      icon: Wallet,
      match: (p: string) => p.startsWith("/wallet"),
    },
    {
      href: "/orders",
      label: copy.ordersTab,
      icon: ReceiptText,
      match: (p: string) => p.startsWith("/orders"),
    },
    {
      href: "/leaderboard",
      label: copy.topBuyersTab,
      icon: BarChart3,
      match: (p: string) => p.startsWith("/leaderboard"),
    },
    {
      href: "/support",
      label: copy.supportTab,
      icon: Headphones,
      match: (p: string) => p.startsWith("/support"),
    },
  ];

  // Mobile dock shows Account tab cleanly in 5th slot
  const mobileDockItems = [
    navItems[0],
    navItems[1],
    navItems[2],
    navItems[4],
    {
      href: "/account",
      label: copy.accountTab,
      icon: UserCheck,
      match: (p: string) => p.startsWith("/account"),
    },
  ];

  const exchangeLabel = isAr
    ? `1$ = ${Math.round(exchangeRate).toLocaleString("en-US")} ل.س`
    : `1 USD = ${Math.round(exchangeRate).toLocaleString("en-US")} SYP`;

  const displayHandle =
    profile?.full_name ||
    profile?.telegram_username ||
    profile?.email?.split("@")[0] ||
    user?.email?.split("@")[0] ||
    "";

  const whatsappClean = settings.whatsapp_support_number.replace(/[^\d]/g, "");

  return (
    <div
      ref={pageShellRef}
      className="min-h-dvh bg-[#050507] text-white relative overflow-x-hidden pb-24 md:pb-10 flex flex-col"
      dir={isAr ? "rtl" : "ltr"}
    >
      <Suspense fallback={null}>
        <AuthQueryWatcher />
      </Suspense>
      {/* Background #1: Architectural Micro-Grid + Sparse Emerald Crosshairs */}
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

      {/* Subtle Ambient Aura */}
      <div
        aria-hidden="true"
        className="adren-aura-breath absolute top-0 inset-x-0 h-[360px] pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse 68% 58% at 30% 0%, rgba(16,185,129,0.11), transparent 70%), radial-gradient(ellipse 55% 48% at 75% 8%, rgba(51,65,85,0.20), transparent 70%)",
        }}
      />

      {heroGlowSlot}

      {pointerSpotlight && (
        <div
          ref={pointerSpotRef}
          aria-hidden="true"
          className="hidden md:block pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 z-[1]"
        />
      )}

      {/* Admin Promo Strip (when enabled from /admin) */}
      {settings.promo_banner_enabled &&
        (isAr ? settings.promo_banner_text_ar : settings.promo_banner_text_en) && (
          <div className="relative z-30 border-b border-emerald-500/25 bg-emerald-500/10 px-3 py-1.5 text-center text-[11px] sm:text-xs font-medium text-emerald-300">
            {isAr ? settings.promo_banner_text_ar : settings.promo_banner_text_en}
          </div>
        )}

      {/* Sticky Obsidian Noir Header */}
      <header className="sticky top-0 z-30 border-b border-white/[0.08] bg-[#050507]/96">
        <div className="mx-auto max-w-6xl px-2.5 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-1.5 sm:gap-2">
          <Link href="/" className="flex items-center gap-1.5 sm:gap-2.5 min-w-0 shrink-0">
            <AdrenLogo variant="v4" size={28} className="sm:w-[34px] sm:h-[34px]" />
            <div className="min-w-0">
              <span
                dir="ltr"
                className="font-display text-[11px] sm:text-sm font-bold tracking-tight whitespace-nowrap block"
              >
                <span className="text-white">ADREN </span>
                <span className="text-zinc-400">STORE</span>
              </span>
              <p className="hidden sm:block text-[10px] font-mono text-zinc-500 tabular-nums whitespace-nowrap">
                {exchangeLabel}
              </p>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-1 h-full">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = item.match(pathname);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`relative h-full px-3 inline-flex items-center gap-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    active
                      ? "text-white font-semibold"
                      : "text-zinc-500 hover:text-zinc-200"
                  }`}
                >
                  <Icon
                    className={`w-3.5 h-3.5 ${
                      active ? "text-white" : "text-zinc-600"
                    }`}
                  />
                  <span>{item.label}</span>
                  {active && (
                    <motion.span
                      layoutId="adren-desktop-nav-indicator"
                      transition={{
                        type: "spring",
                        stiffness: 460,
                        damping: 34,
                      }}
                      className="absolute bottom-0 inset-x-2 h-[2px] bg-white rounded-t"
                    />
                  )}
                </Link>
              );
            })}

            {profile?.role === "admin" && (
              <Link
                href="/admin"
                className={`relative h-full px-3 inline-flex items-center gap-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  pathname.startsWith("/admin")
                    ? "text-emerald-300"
                    : "text-emerald-400/80 hover:text-emerald-300"
                }`}
              >
                <Shield className="w-3.5 h-3.5" />
                <span>{isAr ? "الإدارة" : "Admin"}</span>
              </Link>
            )}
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

            {user && (
              <Link
                href="/wallet"
                className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-[#0E0E13] px-3 py-1.5 text-xs font-semibold text-white hover:border-white/30 transition-colors whitespace-nowrap"
              >
                <Wallet className="w-3.5 h-3.5 text-emerald-400" />
                <AnimatedPrice usd={walletBalanceUsd} />
              </Link>
            )}

            <motion.button
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={openBagDrawer}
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

            {user ? (
              <Link
                href="/account"
                className="rounded-full bg-white hover:bg-emerald-400 px-2.5 sm:px-3.5 py-1 sm:py-1.5 text-[10px] sm:text-xs font-bold text-[#050507] inline-flex items-center gap-1 sm:gap-1.5 transition-colors whitespace-nowrap"
              >
                <UserCheck className="w-3.5 h-3.5" />
                <span dir="ltr" className="max-w-[70px] truncate">
                  {displayHandle}
                </span>
              </Link>
            ) : (
              <motion.button
                type="button"
                whileTap={{ scale: 0.95 }}
                onClick={openAuthModal}
                className="rounded-full bg-white hover:bg-emerald-400 px-2.5 sm:px-3.5 py-1 sm:py-1.5 text-[10px] sm:text-xs font-bold text-[#050507] inline-flex items-center gap-1 sm:gap-1.5 transition-colors whitespace-nowrap"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>{isAr ? "دخول" : "Sign In"}</span>
              </motion.button>
            )}
          </div>
        </div>

        {/* Mobile Rate + Live Wallet Bar */}
        <div className="flex sm:hidden items-center justify-between border-t border-white/[0.06] px-3 py-1.5 text-[10px]">
          <span dir="ltr" className="font-mono text-zinc-400 tabular-nums">
            {exchangeLabel}
          </span>
          {user ? (
            <Link
              href="/wallet"
              className="inline-flex items-center gap-1 font-bold text-white"
            >
              <Wallet className="w-3 h-3 text-emerald-400" />
              <AnimatedPrice usd={walletBalanceUsd} />
            </Link>
          ) : (
            <button
              type="button"
              onClick={openAuthModal}
              className="text-emerald-400 font-semibold"
            >
              {isAr ? "فعّل محفظتك" : "Unlock Wallet"}
            </button>
          )}
        </div>
      </header>

      <main className="relative z-10 flex-1 mx-auto w-full max-w-6xl px-3.5 sm:px-6 pt-4 sm:pt-6">
        {children}
      </main>

      {/* Clean Storefront Footer */}
      <footer className="relative z-10 mt-12 border-t border-white/[0.08] bg-[#060609]">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-7 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <AdrenLogo variant="v4" size={26} />
            <div>
              <p className="text-xs font-bold text-white">
                {isAr ? settings.store_name_ar : settings.store_name_en}
              </p>
              <p className="text-[11px] text-zinc-500">
                {isAr
                  ? "شحن فوري مؤتمت · خزنة أكواد رقمية · أرصدة بالدولار والليرة"
                  : "Atomic wallet commerce · Instant key vault · USD & SYP"}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-zinc-400">
            <Link href="/faq" className="hover:text-white transition-colors">
              {isAr ? "الأسئلة الشائعة" : "FAQ"}
            </Link>
            <Link href="/terms" className="hover:text-white transition-colors">
              {isAr ? "الشروط والأحكام" : "Terms"}
            </Link>
            <Link
              href="/refund-policy"
              className="hover:text-white transition-colors"
            >
              {isAr ? "سياسة الاسترجاع" : "Refund Policy"}
            </Link>
            <Link href="/support" className="hover:text-white transition-colors">
              {isAr ? "تذاكر الدعم" : "Support"}
            </Link>

            {settings.telegram_support_url && (
              <a
                href={settings.telegram_support_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-emerald-400 hover:text-emerald-300 font-medium"
              >
                <Send className="w-3 h-3" />
                <span>Telegram</span>
              </a>
            )}
            {whatsappClean && (
              <a
                href={`https://wa.me/${whatsappClean}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-emerald-400 hover:text-emerald-300 font-medium"
              >
                <MessageCircle className="w-3 h-3" />
                <span>WhatsApp</span>
              </a>
            )}
          </div>
        </div>
      </footer>

      {/* Mobile Edge-to-Edge Dock */}
      <nav className="fixed bottom-0 inset-x-0 z-30 md:hidden border-t border-white/[0.09] bg-[#070709]/96">
        <div className="grid grid-cols-5 h-16">
          {mobileDockItems.map((tab) => {
            const Icon = tab.icon;
            const active = tab.match(pathname);
            return (
              <Link
                key={tab.href}
                href={tab.href}
                className={`relative flex flex-col items-center justify-center gap-1 text-[10px] font-medium transition-colors ${
                  active ? "text-white font-semibold" : "text-zinc-500"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="adren-mobile-nav-indicator"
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
              </Link>
            );
          })}
        </div>
      </nav>

      <V4AuthOverlay
        open={authModalOpen}
        onClose={closeAuthModal}
        nextPath={pathname === "/" ? "/" : pathname}
      />

      <V4BagDrawer
        open={bagDrawerOpen}
        onClose={closeBagDrawer}
        onOpenOrders={() => router.push("/orders")}
      />
    </div>
  );
}
