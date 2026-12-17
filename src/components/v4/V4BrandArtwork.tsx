"use client";

import React from "react";
import { motion } from "framer-motion";
import { Box, Plus, X, Zap } from "lucide-react";
import { Lang, Product } from "@/types/store";

export interface V4VisualConfig {
  gradient: string;
  iconColor: string;
  callout: string;
  subTag: string;
  durationEn: string;
  durationAr: string;
  heroBadgeEn: string;
  heroBadgeAr: string;
}

export const V4_VISUAL_MAP: Record<string, V4VisualConfig> = {
  "pubg-uc": {
    gradient: "linear-gradient(135deg, #2563EB 0%, #1E3A8A 48%, #091326 100%)",
    iconColor: "#1D4ED8",
    callout: "660 UC",
    subTag: "PLAYER ID",
    durationEn: "5–15 SEC · DIRECT",
    durationAr: "5–15 ثانية · مباشر",
    heroBadgeEn: "MOST WANTED #1",
    heroBadgeAr: "الأكثر طلباً #1",
  },
  "freefire-diamonds": {
    gradient: "linear-gradient(135deg, #E11D48 0%, #9F1239 52%, #3B0719 100%)",
    iconColor: "#E11D48",
    callout: "520+52",
    subTag: "GARENA ID",
    durationEn: "INSTANT · MENA",
    durationAr: "فوري · MENA",
    heroBadgeEn: "FAST TOP-UP",
    heroBadgeAr: "شحن سريع",
  },
  "mlbb-diamonds": {
    gradient: "linear-gradient(135deg, #3B82F6 0%, #1E40AF 55%, #0B1636 100%)",
    iconColor: "#2563EB",
    callout: "278 ✦",
    subTag: "ID + ZONE",
    durationEn: "10 SEC · OFFICIAL",
    durationAr: "10 ثوانٍ · رسمي",
    heroBadgeEn: "DIRECT ZONE",
    heroBadgeAr: "سيرفر مباشر",
  },
  "jawaker-tokens": {
    gradient: "linear-gradient(135deg, #BE123C 0%, #7F1D1D 55%, #2D070F 100%)",
    iconColor: "#BE123C",
    callout: "50K",
    subTag: "TOKENS ID",
    durationEn: "INSTANT · VIP",
    durationAr: "فوري · VIP",
    heroBadgeEn: "MENA HIT",
    heroBadgeAr: "الأكثر مبيعاً",
  },
  "psn-us": {
    gradient: "linear-gradient(135deg, #0070D1 0%, #00439C 52%, #001A40 100%)",
    iconColor: "#0052CC",
    callout: "25$ US",
    subTag: "AUTO CODE",
    durationEn: "DIGITAL PIN · US",
    durationAr: "كود رقمي · أمريكي",
    heroBadgeEn: "MOST WANTED #2",
    heroBadgeAr: "الأكثر طلباً #2",
  },
  "steam-wallet": {
    gradient: "linear-gradient(135deg, #336699 0%, #1B2838 56%, #0B121B 100%)",
    iconColor: "#1B2838",
    callout: "20$ USD",
    subTag: "GLOBAL KEY",
    durationEn: "INSTANT CODE",
    durationAr: "كود فوري عالمي",
    heroBadgeEn: "GLOBAL KEY",
    heroBadgeAr: "مفتاح عالمي",
  },
  "xbox-pass": {
    gradient: "linear-gradient(135deg, #16A34A 0%, #107C10 54%, #052E16 100%)",
    iconColor: "#107C10",
    callout: "ULTIMATE",
    subTag: "GAME PASS",
    durationEn: "30 DAYS · GLOBAL",
    durationAr: "30 يوم · عالمي",
    heroBadgeEn: "CONSOLE & PC",
    heroBadgeAr: "كونسول و PC",
  },
  "valorant-card": {
    gradient: "linear-gradient(135deg, #FF4655 0%, #B91C1C 55%, #37090E 100%)",
    iconColor: "#E11D48",
    callout: "1000 VP",
    subTag: "RIOT PIN",
    durationEn: "INSTANT CODE",
    durationAr: "كود Riot فوري",
    heroBadgeEn: "ESPORTS PIN",
    heroBadgeAr: "بطاقة رسمية",
  },
  "chatgpt-plus": {
    gradient: "linear-gradient(135deg, #10A37F 0%, #047857 54%, #042920 100%)",
    iconColor: "#059669",
    callout: "PLUS",
    subTag: "PRIVATE KEY",
    durationEn: "30 DAYS · PRO",
    durationAr: "30 يوم · خاص",
    heroBadgeEn: "MOST WANTED #3",
    heroBadgeAr: "الأكثر طلباً #3",
  },
  "claude-pro": {
    gradient: "linear-gradient(135deg, #C2415C 0%, #881337 56%, #2F0B1A 100%)",
    iconColor: "#9F1239",
    callout: "PRO AI",
    subTag: "WORKSPACE",
    durationEn: "30 DAYS · CLAUDE",
    durationAr: "30 يوم · رسمي",
    heroBadgeEn: "AI STUDIO",
    heroBadgeAr: "ذكاء اصطناعي",
  },
  "netflix-uhd": {
    gradient: "linear-gradient(135deg, #E50914 0%, #991B1B 55%, #350608 100%)",
    iconColor: "#E50914",
    callout: "4K UHD",
    subTag: "PRIVATE PIN",
    durationEn: "30 DAYS · ULTRA",
    durationAr: "30 يوم · 4K",
    heroBadgeEn: "4K STREAM",
    heroBadgeAr: "جودة 4K",
  },
  "spotify-duo": {
    gradient: "linear-gradient(135deg, #1DB954 0%, #15803D 55%, #062914 100%)",
    iconColor: "#16A34A",
    callout: "3M KEY",
    subTag: "INDIVIDUAL",
    durationEn: "90 DAYS · OFFICIAL",
    durationAr: "90 يوم · رسمي",
    heroBadgeEn: "MUSIC PASS",
    heroBadgeAr: "تفعيل رسمي",
  },
  "telegram-premium": {
    gradient: "linear-gradient(135deg, #229ED9 0%, #0284C7 54%, #093552 100%)",
    iconColor: "#0284C7",
    callout: "6 MONTHS",
    subTag: "DIRECT @",
    durationEn: "15 SEC · GIFT",
    durationAr: "15 ثانية · إهداء",
    heroBadgeEn: "MOST WANTED #4",
    heroBadgeAr: "الأكثر طلباً #4",
  },
  "telegram-stars": {
    gradient: "linear-gradient(135deg, #0EA5E9 0%, #1D4ED8 54%, #111D47 100%)",
    iconColor: "#2563EB",
    callout: "500 ★",
    subTag: "TG STARS",
    durationEn: "INSTANT · @USER",
    durationAr: "فوري · عبر المعرّف",
    heroBadgeEn: "DIRECT STARS",
    heroBadgeAr: "نجوم فورية",
  },
  "discord-nitro": {
    gradient: "linear-gradient(135deg, #5865F2 0%, #4338CA 54%, #1A1745 100%)",
    iconColor: "#4F46E5",
    callout: "NITRO",
    subTag: "2 BOOSTS",
    durationEn: "30 DAYS · CLAIM",
    durationAr: "30 يوم · بوست",
    heroBadgeEn: "NITRO BOOST",
    heroBadgeAr: "ديسكورد بوست",
  },
  "tiktok-growth": {
    gradient: "linear-gradient(135deg, #F43F5E 0%, #881337 54%, #17171D 100%)",
    iconColor: "#E11D48",
    callout: "1000",
    subTag: "TT COINS",
    durationEn: "2–5 MIN · @HANDLE",
    durationAr: "2–5 دقائق · مباشر",
    heroBadgeEn: "CREATOR PACK",
    heroBadgeAr: "عملات تيك توك",
  },
  "usdt-voucher": {
    gradient: "linear-gradient(135deg, #26A17B 0%, #0F766E 54%, #042927 100%)",
    iconColor: "#0D9488",
    callout: "25 USDT",
    subTag: "ZERO GAS",
    durationEn: "AUTO VOUCHER",
    durationAr: "قسيمة فورية",
    heroBadgeEn: "ZERO FEE",
    heroBadgeAr: "بدون عمولة",
  },
  "adren-wallet-card": {
    gradient: "linear-gradient(135deg, #10B981 0%, #0F766E 48%, #0F172A 100%)",
    iconColor: "#059669",
    callout: "25$",
    subTag: "VAULT CARD",
    durationEn: "INSTANT REDEEM",
    durationAr: "شحن محفظة فوري",
    heroBadgeEn: "ADREN PASS",
    heroBadgeAr: "بطاقة أدرين",
  },
  "perplexity-vault": {
    gradient: "linear-gradient(135deg, #334155 0%, #1E293B 54%, #0F172A 100%)",
    iconColor: "#334155",
    callout: "1 YEAR",
    subTag: "PRO VAULT",
    durationEn: "365 DAYS · AI",
    durationAr: "سنة كاملة · AI",
    heroBadgeEn: "RESTOCKING",
    heroBadgeAr: "قريباً",
  },
};

export function getVisualConfig(productId: string): V4VisualConfig {
  return (
    V4_VISUAL_MAP[productId] || {
      gradient: "linear-gradient(135deg, #2563EB 0%, #0F172A 100%)",
      iconColor: "#2563EB",
      callout: "PASS",
      subTag: "DIGITAL",
      durationEn: "INSTANT",
      durationAr: "فوري",
      heroBadgeEn: "FEATURED",
      heroBadgeAr: "مميز",
    }
  );
}

/**
 * Crisp high-contrast brand symbol inside a floating white rounded-2xl tile.
 */
export function V4BrandEmblem({
  productId,
  size = 28,
}: {
  productId: string;
  size?: number;
}) {
  const cfg = getVisualConfig(productId);
  const c = cfg.iconColor;

  switch (productId) {
    case "pubg-uc":
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
          <path
            d="M5 10L16 4L27 10V22L16 28L5 22V10Z"
            fill={c}
            fillOpacity="0.14"
            stroke={c}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <rect x="9" y="12" width="14" height="8" rx="2.5" fill={c} />
          <path d="M12.5 14.5V17.5M19.5 14.5V17.5" stroke="#FFF" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case "freefire-diamonds":
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
          <polygon points="16,4 27,13 16,28 5,13" fill={c} />
          <polygon points="16,4 21,13 16,28 11,13" fill="#FFF" fillOpacity="0.28" />
          <line x1="5" y1="13" x2="27" y2="13" stroke="#FFF" strokeWidth="1.6" />
        </svg>
      );
    case "mlbb-diamonds":
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
          <path d="M16 4L26 9.5V19.5L16 28L6 19.5V9.5L16 4Z" fill={c} />
          <polygon points="16,9 21,16 16,23 11,16" fill="#FFF" />
        </svg>
      );
    case "jawaker-tokens":
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
          <rect x="7" y="5" width="18" height="22" rx="3.5" fill={c} />
          <path d="M16 10.5L20.5 16L16 21.5L11.5 16L16 10.5Z" fill="#FFF" />
        </svg>
      );
    case "psn-us":
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
          <rect x="4" y="8" width="24" height="16" rx="5" fill={c} />
          <path d="M10 13.5V18.5M7.5 16H12.5" stroke="#FFF" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="21" cy="14" r="1.4" fill="#FFF" />
          <circle cx="23.5" cy="16.5" r="1.4" fill="#FFF" />
          <circle cx="21" cy="19" r="1.4" fill="#FFF" />
          <circle cx="18.5" cy="16.5" r="1.4" fill="#FFF" />
        </svg>
      );
    case "steam-wallet":
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
          <circle cx="16" cy="16" r="12" fill={c} />
          <circle cx="20" cy="12" r="3.5" stroke="#FFF" strokeWidth="2.2" />
          <circle cx="11.5" cy="20" r="3" stroke="#FFF" strokeWidth="2.2" />
          <path d="M13.5 18L17.5 14" stroke="#FFF" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
    case "xbox-pass":
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
          <circle cx="16" cy="16" r="12" fill={c} />
          <path d="M9.5 10C12.5 12 19.5 19.5 22.5 22M22.5 10C19.5 12 12.5 19.5 9.5 22" stroke="#FFF" strokeWidth="2.6" strokeLinecap="round" />
        </svg>
      );
    case "valorant-card":
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
          <path d="M5 8L14.5 22H9L5 16.5V8Z" fill={c} />
          <path d="M27 8L17.5 22H23L27 16.5V8Z" fill={c} />
        </svg>
      );
    case "chatgpt-plus":
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
          <circle cx="16" cy="16" r="11.5" stroke={c} strokeWidth="2.2" />
          <path d="M16 7.5L22.5 11.2V18.8L16 22.5L9.5 18.8V11.2L16 7.5Z" stroke={c} strokeWidth="2" />
          <circle cx="16" cy="15" r="2.5" fill={c} />
        </svg>
      );
    case "claude-pro":
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
          <g stroke={c} strokeWidth="2.6" strokeLinecap="round">
            <line x1="16" y1="5" x2="16" y2="27" />
            <line x1="5" y1="16" x2="27" y2="16" />
            <line x1="8.2" y1="8.2" x2="23.8" y2="23.8" />
            <line x1="23.8" y1="8.2" x2="8.2" y2="23.8" />
          </g>
          <circle cx="16" cy="16" r="3" fill="#FFF" stroke={c} strokeWidth="2" />
        </svg>
      );
    case "netflix-uhd":
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
          <path d="M9 26V6H13.5L18.5 18.5V6H23V26H18.5L13.5 13.5V26H9Z" fill={c} />
        </svg>
      );
    case "spotify-duo":
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
          <circle cx="16" cy="16" r="12" fill={c} />
          <path d="M10 12.5C14 11 19 11.5 22.5 13.5" stroke="#FFF" strokeWidth="2.3" strokeLinecap="round" />
          <path d="M11 16.5C14.5 15.3 18.2 15.7 21.2 17.3" stroke="#FFF" strokeWidth="2.1" strokeLinecap="round" />
          <path d="M12.2 20.3C14.8 19.5 17.6 19.7 19.8 21" stroke="#FFF" strokeWidth="1.9" strokeLinecap="round" />
        </svg>
      );
    case "telegram-premium":
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
          <circle cx="16" cy="16" r="12" fill={c} />
          <path d="M22.5 10.5L8.5 16L13.5 17.8L19.5 13.2L15 18.6L19.8 22.2L22.5 10.5Z" fill="#FFF" />
        </svg>
      );
    case "telegram-stars":
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
          <path d="M16 4L19.6 12.4L28 13.5L21.5 19.2L23.4 27.5L16 23L8.6 27.5L10.5 19.2L4 13.5L12.4 12.4L16 4Z" fill={c} />
        </svg>
      );
    case "discord-nitro":
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
          <path d="M8 9.5C11 7.8 13.5 7.5 16 7.5C18.5 7.5 21 7.8 24 9.5L26 21.5C23 23.5 20 24.5 17.5 24.5L16.5 22H15.5L14.5 24.5C12 24.5 9 23.5 6 21.5L8 9.5Z" fill={c} />
          <circle cx="12.5" cy="16" r="2" fill="#FFF" />
          <circle cx="19.5" cy="16" r="2" fill="#FFF" />
        </svg>
      );
    case "tiktok-growth":
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
          <path d="M19 6V18.5C19 21.5 16.5 24 13.5 24C10.5 24 8 21.5 8 18.5C8 15.5 10.5 13 13.5 13C14.2 13 14.9 13.1 15.5 13.4V17.2C14.9 16.8 14.2 16.6 13.5 16.6C12.4 16.6 11.6 17.4 11.6 18.5C11.6 19.6 12.4 20.4 13.5 20.4C14.6 20.4 15.4 19.6 15.4 18.5V6H19Z" fill="#09090B" />
          <path d="M19 6C19.6 9.2 21.8 11.4 25 11.8V15.4C22.4 15.2 20.3 14 19 12.2" stroke={c} strokeWidth="2.6" strokeLinecap="round" />
        </svg>
      );
    case "usdt-voucher":
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
          <polygon points="16,4 27,10.5 27,21.5 16,28 5,21.5 5,10.5" fill={c} />
          <path d="M10.5 11.5H21.5M16 11.5V22.5" stroke="#FFF" strokeWidth="2.4" strokeLinecap="round" />
          <ellipse cx="16" cy="16.5" rx="6" ry="2.2" stroke="#FFF" strokeWidth="1.8" />
        </svg>
      );
    case "adren-wallet-card":
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
          <path d="M16 5L25 26H20L16 15.5L12 26H7L16 5Z" fill="#090E1C" />
          <path d="M11.5 22L19 19L20.5 22.5H11.5Z" fill={c} />
        </svg>
      );
    default:
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none">
          <circle cx="16" cy="16" r="10" stroke={c} strokeWidth="2.4" />
          <circle cx="16" cy="16" r="3.5" fill={c} />
        </svg>
      );
  }
}

interface CollectibleArtworkProps {
  product: Product;
  lang: Lang;
  outOfStock?: boolean;
  compact?: boolean;
}

/**
 * Rich collectible digital vault keycard face.
 */
export function V4CollectibleArtwork({
  product,
  lang,
  outOfStock = false,
  compact = false,
}: CollectibleArtworkProps) {
  const cfg = getVisualConfig(product.id);
  const defaultPkg =
    product.packages.find((pk) => pk.id === product.defaultPackageId) ||
    product.packages[0];
  const stockCount = outOfStock ? 0 : defaultPkg.stock;
  const isLowStock = stockCount > 0 && stockCount <= 25;

  return (
    <div
      className={`relative overflow-hidden select-none ${
        compact ? "rounded-2xl" : "rounded-t-2xl"
      }`}
      style={{
        background: outOfStock
          ? "linear-gradient(135deg, #27272A 0%, #18181B 55%, #09090B 100%)"
          : cfg.gradient,
      }}
    >
      {/* Dot-grid texture overlay */}
      <div className="absolute inset-0 v4-card-dots opacity-55 pointer-events-none" />

      {/* Glossy diagonal sheen */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "linear-gradient(125deg, rgba(255,255,255,0.16) 0%, rgba(255,255,255,0.03) 34%, transparent 60%)",
        }}
      />

      {/* Concentric dashed precision vault arcs in top-end corner */}
      <svg
        className="absolute -top-6 -end-6 w-28 h-28 text-white/20 pointer-events-none"
        viewBox="0 0 120 120"
        fill="none"
      >
        <circle
          cx="60"
          cy="60"
          r="30"
          stroke="currentColor"
          strokeWidth="1"
          strokeDasharray="3 4"
        />
        <circle
          cx="60"
          cy="60"
          r="48"
          stroke="currentColor"
          strokeWidth="1"
          strokeDasharray="3 5"
        />
      </svg>

      <div className={`relative z-10 ${compact ? "p-5" : "p-3.5 sm:p-4"}`}>
        {/* Top Metadata Badges */}
        {!compact && (
          <div className="flex items-center justify-between gap-2 mb-3">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-semibold backdrop-blur-md border ${
                outOfStock
                  ? "bg-rose-950/85 border-rose-500/35 text-rose-300"
                  : isLowStock
                  ? "bg-black/50 border-rose-400/35 text-rose-200"
                  : "bg-black/45 border-white/15 text-emerald-300"
              }`}
            >
              {outOfStock ? (
                <span>{lang === "ar" ? "نفد المخزون" : "Out of stock"}</span>
              ) : (
                <>
                  <Box className="w-3 h-3 text-emerald-400 shrink-0" />
                  <span className="tabular-nums">
                    {isLowStock
                      ? lang === "ar"
                        ? `باقي ${stockCount}`
                        : `Only ${stockCount} left`
                      : stockCount}
                  </span>
                </>
              )}
            </span>

            <span className="w-7 h-7 rounded-full bg-black/45 border border-white/15 backdrop-blur-md flex items-center justify-center shrink-0">
              <Zap
                className={`w-3.5 h-3.5 ${
                  outOfStock ? "text-zinc-500" : "text-emerald-400"
                }`}
              />
            </span>
          </div>
        )}

        {/* Centerpiece White Icon Tile + Oversized Callout */}
        <div
          className={`flex flex-col items-center text-center ${
            compact ? "py-2 gap-2.5" : "py-1.5 gap-2"
          }`}
        >
          <div
            className={`${
              compact ? "w-16 h-16 rounded-2xl" : "w-13 h-13 sm:w-14 sm:h-14 rounded-2xl"
            } bg-white flex items-center justify-center shadow-[0_12px_28px_rgba(0,0,0,0.36)] ${
              outOfStock ? "opacity-55 grayscale" : ""
            }`}
          >
            <V4BrandEmblem productId={product.id} size={compact ? 36 : 30} />
          </div>

          <div className="space-y-1">
            <div
              dir="ltr"
              className={`font-display font-bold tracking-tight leading-none ${
                compact ? "text-2xl sm:text-3xl" : "text-lg sm:text-xl"
              } ${outOfStock ? "text-zinc-400" : "text-white"}`}
            >
              {cfg.callout}
            </div>
            <div>
              <span
                dir="ltr"
                className="inline-flex items-center rounded-full border border-white/25 bg-black/25 px-2.5 py-0.5 font-mono text-[9px] sm:text-[10px] font-semibold tracking-wider text-white/90 backdrop-blur-sm"
              >
                {cfg.subTag}
              </span>
            </div>
          </div>
        </div>

        {/* Out-of-stock center stamp */}
        {outOfStock && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="w-16 h-16 rounded-full border-2 border-rose-500/60 bg-rose-950/55 backdrop-blur-[2px] flex items-center justify-center">
              <X className="w-8 h-8 text-rose-400" />
            </div>
          </div>
        )}
      </div>

      {/* Perforated Dashed Divider + Semicircular Side Notches + Edition Bar */}
      <div className="relative z-10 pb-2.5 pt-1">
        <div className="relative flex items-center">
          <span className="w-3.5 h-3.5 rounded-full bg-[#04070E] -ms-2 shrink-0" />
          <div className="flex-1 border-t border-dashed border-white/30 mx-1" />
          <span className="w-3.5 h-3.5 rounded-full bg-[#04070E] -me-2 shrink-0" />
        </div>
        <p
          dir={lang === "en" ? "ltr" : "rtl"}
          className={`mt-1.5 text-center text-[9px] sm:text-[10px] font-semibold ${
            lang === "en" ? "font-mono tracking-wider" : ""
          } ${outOfStock ? "text-zinc-500" : "text-white/90"}`}
        >
          {lang === "ar" ? cfg.durationAr : cfg.durationEn}
        </p>
      </div>
    </div>
  );
}

export function V4CollectibleCard({
  product,
  lang,
  formattedPrice,
  outOfStock = false,
  onSelect,
}: {
  product: Product;
  lang: Lang;
  formattedPrice: string;
  outOfStock?: boolean;
  onSelect: () => void;
}) {
  return (
    <motion.div
      whileHover={{ y: -3 }}
      whileTap={{ scale: 0.985 }}
      transition={{ duration: 0.16, ease: "easeOut" }}
      onClick={onSelect}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect();
        }
      }}
      className="group rounded-2xl border border-white/[0.09] bg-[#0B1221] overflow-hidden cursor-pointer transition-colors hover:border-blue-500/45 shadow-[0_12px_30px_rgba(0,0,0,0.45)] flex flex-col justify-between"
    >
      <V4CollectibleArtwork
        product={product}
        lang={lang}
        outOfStock={outOfStock}
      />

      {/* Tactile Dark Footer */}
      <div className="p-3.5 sm:p-4 flex flex-col justify-between gap-3 flex-1 bg-[#0B1221]">
        <h3 className="text-xs sm:text-sm font-semibold text-zinc-100 line-clamp-2 leading-snug min-h-[2.4rem]">
          {lang === "ar" ? product.nameAr : product.nameEn}
        </h3>

        <div className="flex items-end justify-between gap-2 pt-1">
          <div className="min-w-0">
            <span className="block text-[10px] text-zinc-400">
              {lang === "ar" ? "السعر" : "Price"}
            </span>
            <span
              className={`font-display text-sm sm:text-base font-bold tabular-nums ${
                outOfStock ? "text-zinc-500" : "text-white"
              }`}
            >
              {formattedPrice}
            </span>
          </div>

          <button
            type="button"
            aria-label={lang === "ar" ? "طلب سريع" : "Quick add"}
            onClick={(e) => {
              e.stopPropagation();
              onSelect();
            }}
            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-all active:scale-95 ${
              outOfStock
                ? "bg-white/[0.06] text-zinc-500 border border-white/[0.08]"
                : "bg-gradient-to-br from-blue-500 to-emerald-500 text-white shadow-[0_4px_14px_rgba(37,99,235,0.35)] hover:brightness-110"
            }`}
          >
            {outOfStock ? (
              <X className="w-4 h-4" />
            ) : (
              <Plus className="w-4 h-4 stroke-[2.5]" />
            )}
          </button>
        </div>
      </div>
    </motion.div>
  );
}

export function V4ListRow({
  product,
  lang,
  formattedPrice,
  outOfStock = false,
  onSelect,
}: {
  product: Product;
  lang: Lang;
  formattedPrice: string;
  outOfStock?: boolean;
  onSelect: () => void;
}) {
  const cfg = getVisualConfig(product.id);
  const defaultPkg =
    product.packages.find((pk) => pk.id === product.defaultPackageId) ||
    product.packages[0];

  return (
    <motion.div
      whileTap={{ scale: 0.99 }}
      onClick={onSelect}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect();
        }
      }}
      className="rounded-2xl border border-white/[0.09] bg-[#0B1221]/90 hover:border-blue-500/45 p-3 sm:p-3.5 flex items-center justify-between gap-3 cursor-pointer transition-colors"
    >
      <div className="flex items-center gap-3 min-w-0">
        <div
          className={`w-13 h-13 rounded-xl flex items-center justify-center shrink-0 border border-white/15 relative overflow-hidden ${
            outOfStock ? "grayscale opacity-60" : ""
          }`}
          style={{ background: cfg.gradient }}
        >
          <div className="w-8 h-8 rounded-lg bg-white flex items-center justify-center shadow">
            <V4BrandEmblem productId={product.id} size={20} />
          </div>
        </div>
        <div className="min-w-0">
          <h3 className="text-xs sm:text-sm font-semibold text-white truncate">
            {lang === "ar" ? product.nameAr : product.nameEn}
          </h3>
          <div className="flex items-center gap-2 mt-1 text-[11px]">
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
                ? `متوفر (${defaultPkg.stock})`
                : `In stock (${defaultPkg.stock})`}
            </span>
            <span className="text-zinc-500">·</span>
            <span className="text-zinc-400 truncate">
              {lang === "ar" ? defaultPkg.labelAr : defaultPkg.labelEn}
            </span>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-3 shrink-0">
        <div className="text-end">
          <span className="block text-[10px] text-zinc-400">
            {lang === "ar" ? "السعر" : "Price"}
          </span>
          <span
            className={`font-display text-sm font-bold tabular-nums ${
              outOfStock ? "text-zinc-500" : "text-white"
            }`}
          >
            {formattedPrice}
          </span>
        </div>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onSelect();
          }}
          className={`w-9 h-9 rounded-xl flex items-center justify-center transition-all ${
            outOfStock
              ? "bg-white/[0.06] text-zinc-500 border border-white/[0.08]"
              : "bg-gradient-to-br from-blue-500 to-emerald-500 text-white shadow-[0_4px_14px_rgba(37,99,235,0.3)]"
          }`}
        >
          {outOfStock ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
        </button>
      </div>
    </motion.div>
  );
}
