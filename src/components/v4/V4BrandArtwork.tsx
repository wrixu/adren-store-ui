"use client";

import React from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import { Plus, X, Zap } from "lucide-react";
import type { Lang, StoreProduct } from "@/types/store";
import { BRAND_SVG_PATHS } from "./brandPaths";
import { AnimatedPrice } from "./AnimatedNumber";

export interface V4VisualConfig {
  spotlightHex: string;
  callout: string;
  subTag: string;
  durationEn: string;
  durationAr: string;
  badgeEn: string;
  badgeAr: string;
}

export const V4_VISUAL_MAP: Record<string, V4VisualConfig> = {
  "pubg-uc": {
    spotlightHex: "#3B82F6",
    callout: "660 UC",
    subTag: "PLAYER ID",
    durationEn: "5–15 SEC · MENA",
    durationAr: "5–15 ثانية · مباشر",
    badgeEn: "HOT DROP #01",
    badgeAr: "الأكثر طلباً #01",
  },
  "free-fire": {
    spotlightHex: "#F43F5E",
    callout: "520",
    subTag: "GARENA ID",
    durationEn: "INSTANT · MENA",
    durationAr: "فوري · MENA",
    badgeEn: "EXPRESS ID",
    badgeAr: "شحن فوري",
  },
  "freefire-diamonds": {
    spotlightHex: "#F43F5E",
    callout: "520",
    subTag: "GARENA ID",
    durationEn: "INSTANT · MENA",
    durationAr: "فوري · MENA",
    badgeEn: "EXPRESS ID",
    badgeAr: "شحن فوري",
  },
  "mlbb-diamonds": {
    spotlightHex: "#2563EB",
    callout: "257",
    subTag: "ID + ZONE",
    durationEn: "10 SEC · DIRECT",
    durationAr: "10 ثوانٍ · رسمي",
    badgeEn: "ZONE DIRECT",
    badgeAr: "سيرفر مباشر",
  },
  "jawaker-tokens": {
    spotlightHex: "#10B981",
    callout: "10K",
    subTag: "TOKENS ID",
    durationEn: "INSTANT · VIP",
    durationAr: "فوري · VIP",
    badgeEn: "MENA HIT",
    badgeAr: "مطلوب يومياً",
  },
  "psn-us": {
    spotlightHex: "#0070D1",
    callout: "$25 US",
    subTag: "AUTO CODE",
    durationEn: "DIGITAL PIN · US",
    durationAr: "كود رقمي · أمريكي",
    badgeEn: "HOT DROP #02",
    badgeAr: "الأكثر طلباً #02",
  },
  "steam-global": {
    spotlightHex: "#66C0F4",
    callout: "$20 USD",
    subTag: "GLOBAL KEY",
    durationEn: "INSTANT CODE",
    durationAr: "كود فوري عالمي",
    badgeEn: "GLOBAL KEY",
    badgeAr: "مفتاح عالمي",
  },
  "steam-wallet": {
    spotlightHex: "#66C0F4",
    callout: "$20 USD",
    subTag: "GLOBAL KEY",
    durationEn: "INSTANT CODE",
    durationAr: "كود فوري عالمي",
    badgeEn: "GLOBAL KEY",
    badgeAr: "مفتاح عالمي",
  },
  "xbox-gamepass": {
    spotlightHex: "#22C55E",
    callout: "ULTIMATE",
    subTag: "GAME PASS",
    durationEn: "30 DAYS · GLOBAL",
    durationAr: "30 يوم · عالمي",
    badgeEn: "PC + CONSOLE",
    badgeAr: "كونسول و PC",
  },
  "valorant-vp": {
    spotlightHex: "#FA4454",
    callout: "1000 VP",
    subTag: "RIOT PIN",
    durationEn: "INSTANT CODE",
    durationAr: "كود Riot فوري",
    badgeEn: "ESPORTS PIN",
    badgeAr: "بطاقة رسمية",
  },
  "chatgpt-plus": {
    spotlightHex: "#10B981",
    callout: "PLUS",
    subTag: "PRIVATE KEY",
    durationEn: "30 DAYS · PRO",
    durationAr: "30 يوم · خاص",
    badgeEn: "HOT DROP #03",
    badgeAr: "الأكثر طلباً #03",
  },
  "claude-pro": {
    spotlightHex: "#FB7185",
    callout: "PRO AI",
    subTag: "WORKSPACE",
    durationEn: "30 DAYS · CLAUDE",
    durationAr: "30 يوم · رسمي",
    badgeEn: "AI STUDIO",
    badgeAr: "ذكاء اصطناعي",
  },
  "netflix-4k": {
    spotlightHex: "#E50914",
    callout: "4K UHD",
    subTag: "PRIVATE PIN",
    durationEn: "30 DAYS · ULTRA",
    durationAr: "30 يوم · 4K",
    badgeEn: "4K STREAM",
    badgeAr: "جودة 4K",
  },
  "spotify-premium": {
    spotlightHex: "#1ED760",
    callout: "3M KEY",
    subTag: "INDIVIDUAL",
    durationEn: "90 DAYS · OFFICIAL",
    durationAr: "90 يوم · رسمي",
    badgeEn: "OFFICIAL KEY",
    badgeAr: "تفعيل رسمي",
  },
  "telegram-premium": {
    spotlightHex: "#26A5E4",
    callout: "3 MONTHS",
    subTag: "DIRECT @",
    durationEn: "15 SEC · GIFT",
    durationAr: "15 ثانية · إهداء",
    badgeEn: "HOT DROP #04",
    badgeAr: "الأكثر طلباً #04",
  },
  "telegram-stars": {
    spotlightHex: "#38BDF8",
    callout: "250 ★",
    subTag: "TG STARS",
    durationEn: "INSTANT · @USER",
    durationAr: "فوري · عبر المعرّف",
    badgeEn: "DIRECT STARS",
    badgeAr: "نجوم فورية",
  },
  "discord-nitro": {
    spotlightHex: "#5865F2",
    callout: "NITRO",
    subTag: "MONTHLY",
    durationEn: "30 DAYS · CLAIM",
    durationAr: "30 يوم · رسمي",
    badgeEn: "NITRO PASS",
    badgeAr: "ديسكورد نايترو",
  },
  "tiktok-boost": {
    spotlightHex: "#F43F5E",
    callout: "10K",
    subTag: "TT GROWTH",
    durationEn: "5–20 MIN · LINK",
    durationAr: "5–20 دقيقة · مباشر",
    badgeEn: "CREATOR PACK",
    badgeAr: "باقة تيك توك",
  },
  "adren-gift-balance": {
    spotlightHex: "#10B981",
    callout: "$25",
    subTag: "VAULT CARD",
    durationEn: "INSTANT REDEEM",
    durationAr: "شحن محفظة فوري",
    badgeEn: "ADREN PASS",
    badgeAr: "بطاقة أدرين",
  },
};

export function getVisualConfig(
  slug: string,
  product?: StoreProduct
): V4VisualConfig {
  const mapped = V4_VISUAL_MAP[slug];
  if (mapped) return mapped;

  const defaultPkg =
    product?.packages.find((pk) => pk.is_popular) || product?.packages[0];

  return {
    spotlightHex: product?.accent_hex || "#10B981",
    callout: defaultPkg?.label_en || "PASS",
    subTag: product?.brand_tag || "DIGITAL",
    durationEn: product?.delivery_speed_en || "INSTANT",
    durationAr: product?.delivery_speed_ar || "فوري",
    badgeEn: product?.brand_tag || "FEATURED",
    badgeAr: product?.brand_tag || "مميز",
  };
}

export const V4_CARD_ITEM_VARIANTS = {
  hidden: { opacity: 0, y: 10 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.18, ease: "easeOut" as const },
  },
};

export function V4BrandEmblem({
  productSlug,
  imageUrl,
  size = 28,
}: {
  productSlug: string;
  imageUrl?: string;
  size?: number;
}) {
  const pathMap: Record<string, string> = {
    "pubg-uc": BRAND_SVG_PATHS.pubg,
    "psn-us": BRAND_SVG_PATHS.playstation,
    "steam-global": BRAND_SVG_PATHS.steam,
    "steam-wallet": BRAND_SVG_PATHS.steam,
    "xbox-gamepass": BRAND_SVG_PATHS.xbox,
    "valorant-vp": BRAND_SVG_PATHS.valorant,
    "chatgpt-plus": BRAND_SVG_PATHS.openai,
    "claude-pro": BRAND_SVG_PATHS.claude,
    "netflix-4k": BRAND_SVG_PATHS.netflix,
    "spotify-premium": BRAND_SVG_PATHS.spotify,
    "telegram-premium": BRAND_SVG_PATHS.telegram,
    "telegram-stars": BRAND_SVG_PATHS.telegram,
    "discord-nitro": BRAND_SVG_PATHS.discord,
    "tiktok-boost": BRAND_SVG_PATHS.tiktok,
  };

  if (imageUrl && imageUrl.startsWith("http")) {
    return (
      <Image
        src={imageUrl}
        alt={productSlug}
        width={size}
        height={size}
        className="w-full h-full object-cover rounded-xl"
      />
    );
  }

  const svgPath = pathMap[productSlug];
  if (svgPath) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="currentColor"
        xmlns="http://www.w3.org/2000/svg"
        className="text-white"
      >
        <path d={svgPath} />
      </svg>
    );
  }

  if (productSlug === "free-fire" || productSlug === "freefire-diamonds") {
    return (
      <span
        dir="ltr"
        className="font-display font-bold text-white tracking-tighter leading-none"
        style={{ fontSize: Math.round(size * 0.62) }}
      >
        FF
      </span>
    );
  }
  if (productSlug === "mlbb-diamonds") {
    return (
      <span
        dir="ltr"
        className="font-display font-bold text-white tracking-tighter leading-none"
        style={{ fontSize: Math.round(size * 0.56) }}
      >
        ML
      </span>
    );
  }
  if (productSlug === "jawaker-tokens") {
    return (
      <span
        dir="ltr"
        className="font-display font-bold text-white tracking-tighter leading-none"
        style={{ fontSize: Math.round(size * 0.48) }}
      >
        JWK
      </span>
    );
  }

  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
      <path d="M16 4L27 27H21.2L16 15.6L10.8 27H5L16 4Z" fill="#FFFFFF" />
      <path d="M10.5 22.2L19.8 18.6L21.5 22.5H10.5Z" fill="#10B981" />
    </svg>
  );
}

interface ObsidianSpotlightProps {
  product: StoreProduct;
  lang: Lang;
  outOfStock?: boolean;
  overrideCallout?: string;
  overrideStock?: number;
  showcaseMode?: boolean;
}

export function V4ObsidianStage({
  product,
  lang,
  outOfStock = false,
  overrideCallout,
  overrideStock,
  showcaseMode = false,
}: ObsidianSpotlightProps) {
  const cfg = getVisualConfig(product.slug, product);
  const defaultPkg =
    product.packages.find((pk) => pk.is_popular) || product.packages[0];
  const stockCount = outOfStock
    ? 0
    : overrideStock ?? defaultPkg?.available_stock ?? 0;
  const isLowStock = stockCount > 0 && stockCount <= 10;
  const headline = overrideCallout || cfg.callout;
  const glowColor = outOfStock ? "#3F3F46" : cfg.spotlightHex;

  return (
    <div
      className={`relative overflow-hidden select-none bg-[#07070A] ${
        showcaseMode ? "rounded-2xl border border-white/10" : ""
      }`}
    >
      <div
        className="h-[1.5px] w-full"
        style={{
          background: `linear-gradient(90deg, transparent 5%, ${glowColor} 50%, transparent 95%)`,
        }}
      />

      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: `radial-gradient(ellipse 85% 75% at 50% 0%, ${glowColor}38 0%, ${glowColor}10 52%, transparent 82%)`,
        }}
      />

      <div
        aria-hidden="true"
        className="absolute inset-0 overflow-hidden pointer-events-none select-none"
      >
        <div
          className="absolute -bottom-5 -end-5 opacity-[0.045] rotate-[-14deg]"
          style={{ color: outOfStock ? "#71717A" : glowColor }}
        >
          <V4BrandEmblem
            productSlug={product.slug}
            imageUrl={
              product.image_url?.startsWith("http") ? undefined : product.image_url
            }
            size={94}
          />
        </div>
      </div>

      {!outOfStock && (
        <div
          className="hidden md:block absolute inset-0 pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-300"
          style={{
            background: `radial-gradient(ellipse 90% 80% at 50% -5%, ${glowColor}42 0%, transparent 72%)`,
          }}
        />
      )}

      <div
        className={`relative z-10 flex flex-col justify-between ${
          showcaseMode ? "p-5 min-h-[175px]" : "p-3.5 sm:p-4 min-h-[146px]"
        }`}
      >
        {!showcaseMode && (
          <div className="flex items-center justify-between gap-1.5">
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium border ${
                outOfStock
                  ? "bg-rose-950/80 border-rose-500/30 text-rose-300"
                  : isLowStock
                  ? "bg-rose-950/60 border-rose-500/35 text-rose-300"
                  : "bg-black/55 border-white/10 text-zinc-200"
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  outOfStock || isLowStock ? "bg-rose-400" : "bg-emerald-400"
                }`}
              />
              <span className="tabular-nums">
                {outOfStock
                  ? lang === "ar"
                    ? "نفد"
                    : "Out"
                  : stockCount}
              </span>
            </span>

            {!outOfStock && (
              <span className="inline-flex items-center gap-0.5 rounded-full bg-black/55 border border-white/10 px-1.5 py-0.5 text-[9px] font-mono text-zinc-300">
                <Zap className="w-2.5 h-2.5 text-emerald-400" />
                <span className="hidden sm:inline">
                  {product.delivery_type === "digital_code"
                    ? lang === "ar"
                      ? "كود آلي"
                      : "KEY"
                    : lang === "ar"
                    ? "فوري"
                    : "FAST"}
                </span>
              </span>
            )}
          </div>
        )}

        <div className="flex flex-col items-center text-center py-1.5 gap-2.5">
          <div
            className={`${
              showcaseMode
                ? "w-16 h-16 rounded-2xl"
                : "w-13 h-13 sm:w-14 sm:h-14 rounded-2xl"
            } flex items-center justify-center border border-white/15 bg-white/[0.06] transition-transform duration-200 group-hover:scale-105 ${
              outOfStock ? "opacity-45 grayscale" : ""
            }`}
            style={{
              boxShadow: outOfStock
                ? undefined
                : `inset 0 1px 0 rgba(255,255,255,0.2), 0 10px 26px -6px ${glowColor}55`,
            }}
          >
            <V4BrandEmblem
              productSlug={product.slug}
              imageUrl={product.image_url}
              size={showcaseMode ? 32 : 26}
            />
          </div>

          <div className="space-y-1 max-w-full">
            <div
              dir="ltr"
              className={`font-display font-bold tracking-tight leading-none truncate ${
                showcaseMode ? "text-2xl sm:text-3xl" : "text-base sm:text-lg"
              } ${outOfStock ? "text-zinc-500 line-through" : "text-white"}`}
            >
              {headline}
            </div>
            <div className="flex items-center justify-center gap-1.5">
              <span
                dir="ltr"
                className="font-mono text-[9px] font-semibold tracking-wider text-zinc-400 uppercase whitespace-nowrap"
              >
                {cfg.subTag}
              </span>
              <span className="text-zinc-700 hidden sm:inline">·</span>
              <span className="text-[9px] sm:text-[10px] text-zinc-400 truncate hidden sm:inline">
                {lang === "ar" ? cfg.durationAr : cfg.durationEn}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function V4CollectibleCard({
  product,
  lang,
  priceUsd,
  currency,
  outOfStock = false,
  onSelect,
}: {
  product: StoreProduct;
  lang: Lang;
  priceUsd: number;
  currency: "USD" | "SYP";
  outOfStock?: boolean;
  onSelect: () => void;
}) {
  const isSyp = currency === "SYP";

  return (
    <motion.div
      variants={V4_CARD_ITEM_VARIANTS}
      whileTap={{ scale: 0.96 }}
      transition={{ duration: 0.14 }}
      onClick={onSelect}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect();
        }
      }}
      className="group rounded-2xl border border-white/[0.08] bg-[#0B0B0F] overflow-hidden cursor-pointer transition-colors duration-150 md:hover:-translate-y-0.5 md:hover:border-white/25 focus-visible:outline-none focus-visible:border-emerald-400/60 flex flex-col justify-between will-change-transform"
    >
      <V4ObsidianStage
        product={product}
        lang={lang}
        outOfStock={outOfStock}
      />

      <div className="p-3 sm:p-3.5 border-t border-white/[0.06] bg-[#0E0E13] flex flex-col justify-between gap-2.5 flex-1">
        <h3 className="text-xs sm:text-[13px] font-medium text-zinc-200 line-clamp-2 leading-snug min-h-[2.2rem]">
          {lang === "ar" ? product.name_ar : product.name_en}
        </h3>

        <div className="flex items-center justify-between gap-1.5 pt-0.5">
          {isSyp ? (
            <div className="min-w-0 leading-tight">
              <AnimatedPrice
                usd={priceUsd}
                mode="value-only"
                className={`font-display text-[13px] sm:text-sm font-bold block ${
                  outOfStock ? "text-zinc-500" : "text-white"
                }`}
              />
              <span className="text-[9px] font-medium text-zinc-400">
                {lang === "ar" ? "ل.س" : "SYP"}
              </span>
            </div>
          ) : (
            <AnimatedPrice
              usd={priceUsd}
              className={`font-display text-sm sm:text-base font-bold whitespace-nowrap ${
                outOfStock ? "text-zinc-500" : "text-white"
              }`}
            />
          )}

          <motion.button
            type="button"
            whileTap={{ scale: 0.9 }}
            aria-label={lang === "ar" ? "شراء" : "Buy"}
            onClick={(e) => {
              e.stopPropagation();
              onSelect();
            }}
            className={`h-8 px-2.5 sm:px-3 rounded-full inline-flex items-center justify-center gap-1 text-[11px] font-semibold shrink-0 transition-colors duration-150 ${
              outOfStock
                ? "bg-white/[0.05] text-zinc-500 border border-white/[0.08]"
                : "bg-white text-[#050507] hover:bg-emerald-400"
            }`}
          >
            {outOfStock ? (
              <X className="w-3.5 h-3.5" />
            ) : (
              <>
                <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                <span className="hidden sm:inline">
                  {lang === "ar" ? "طلب" : "Buy"}
                </span>
              </>
            )}
          </motion.button>
        </div>
      </div>
    </motion.div>
  );
}

export function V4ListRow({
  product,
  lang,
  priceUsd,
  outOfStock = false,
  onSelect,
}: {
  product: StoreProduct;
  lang: Lang;
  priceUsd: number;
  outOfStock?: boolean;
  onSelect: () => void;
}) {
  const cfg = getVisualConfig(product.slug, product);
  const defaultPkg =
    product.packages.find((pk) => pk.is_popular) || product.packages[0];

  return (
    <motion.div
      variants={V4_CARD_ITEM_VARIANTS}
      whileTap={{ scale: 0.985 }}
      onClick={onSelect}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect();
        }
      }}
      className="rounded-2xl border border-white/[0.08] bg-[#0B0B0F] hover:border-white/25 p-3 sm:p-3.5 flex items-center justify-between gap-3 cursor-pointer transition-colors"
    >
      <div className="flex items-center gap-3 min-w-0">
        <div
          className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 border border-white/12 bg-[#111117] ${
            outOfStock ? "grayscale opacity-45" : ""
          }`}
          style={{
            background: outOfStock
              ? undefined
              : `radial-gradient(circle at 50% 0%, ${cfg.spotlightHex}40, #111117 75%)`,
          }}
        >
          <V4BrandEmblem
            productSlug={product.slug}
            imageUrl={product.image_url}
            size={22}
          />
        </div>
        <div className="min-w-0">
          <h3 className="text-xs sm:text-sm font-semibold text-white line-clamp-2 leading-snug">
            {lang === "ar" ? product.name_ar : product.name_en}
          </h3>
          <div className="flex items-center gap-2 mt-0.5 text-[11px]">
            <span
              className={
                outOfStock
                  ? "text-rose-400 font-medium"
                  : "text-emerald-400 font-medium"
              }
            >
              {outOfStock
                ? lang === "ar"
                  ? "نفد المخزون"
                  : "Out of stock"
                : lang === "ar"
                ? `متوفر (${defaultPkg?.available_stock ?? 0})`
                : `In stock (${defaultPkg?.available_stock ?? 0})`}
            </span>
            {defaultPkg && (
              <>
                <span className="text-zinc-600">·</span>
                <span
                  dir={
                    lang === "ar" && /[\u0600-\u06FF]/.test(defaultPkg.label_ar)
                      ? "rtl"
                      : "ltr"
                  }
                  className="text-zinc-400 truncate inline-block"
                >
                  {lang === "ar" ? defaultPkg.label_ar : defaultPkg.label_en}
                </span>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-3 shrink-0">
        <AnimatedPrice
          usd={priceUsd}
          className={`font-display text-sm font-bold ${
            outOfStock ? "text-zinc-500" : "text-white"
          }`}
        />
        <motion.button
          type="button"
          whileTap={{ scale: 0.9 }}
          aria-label={lang === "ar" ? "شراء" : "Buy"}
          onClick={(e) => {
            e.stopPropagation();
            onSelect();
          }}
          className={`h-8 px-3 rounded-full inline-flex items-center justify-center gap-1 text-[11px] font-semibold transition-colors ${
            outOfStock
              ? "bg-white/[0.05] text-zinc-500 border border-white/[0.08]"
              : "bg-white text-[#050507] hover:bg-emerald-400"
          }`}
        >
          {outOfStock ? (
            <X className="w-3.5 h-3.5" />
          ) : (
            <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
          )}
        </motion.button>
      </div>
    </motion.div>
  );
}
