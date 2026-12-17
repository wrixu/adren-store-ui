"use client";

import React from "react";
import { Plus, X, Zap } from "lucide-react";
import { Lang, Product } from "@/types/store";

export interface V4VisualConfig {
  foilGradient: string;
  accentBar: string;
  iconColor: string;
  callout: string;
  serialCode: string;
  subTag: string;
  durationEn: string;
  durationAr: string;
  heroBadgeEn: string;
  heroBadgeAr: string;
}

export const V4_VISUAL_MAP: Record<string, V4VisualConfig> = {
  "pubg-uc": {
    foilGradient: "linear-gradient(135deg, #1D4ED8 0%, #172554 58%, #0B1221 100%)",
    accentBar: "#3B82F6",
    iconColor: "#1D4ED8",
    callout: "660 UC",
    serialCode: "ADR-UC·01",
    subTag: "PLAYER ID",
    durationEn: "5–15 SEC · MENA",
    durationAr: "5–15 ثانية · مباشر",
    heroBadgeEn: "FLAGSHIP PASS · #01",
    heroBadgeAr: "البطاقة الرائدة · #01",
  },
  "freefire-diamonds": {
    foilGradient: "linear-gradient(135deg, #E11D48 0%, #881337 58%, #1F0812 100%)",
    accentBar: "#F43F5E",
    iconColor: "#E11D48",
    callout: "520+52",
    serialCode: "ADR-FF·02",
    subTag: "GARENA ID",
    durationEn: "INSTANT · MENA",
    durationAr: "فوري · MENA",
    heroBadgeEn: "EXPRESS ID",
    heroBadgeAr: "شحن فوري",
  },
  "mlbb-diamonds": {
    foilGradient: "linear-gradient(135deg, #2563EB 0%, #1E3A8A 60%, #0C152B 100%)",
    accentBar: "#60A5FA",
    iconColor: "#2563EB",
    callout: "278 ✦",
    serialCode: "ADR-ML·03",
    subTag: "ID + ZONE",
    durationEn: "10 SEC · DIRECT",
    durationAr: "10 ثوانٍ · رسمي",
    heroBadgeEn: "DIRECT ZONE",
    heroBadgeAr: "سيرفر مباشر",
  },
  "jawaker-tokens": {
    foilGradient: "linear-gradient(135deg, #BE123C 0%, #7F1D1D 60%, #23080F 100%)",
    accentBar: "#FB7185",
    iconColor: "#BE123C",
    callout: "50K",
    serialCode: "ADR-JW·04",
    subTag: "TOKENS ID",
    durationEn: "INSTANT · VIP",
    durationAr: "فوري · VIP",
    heroBadgeEn: "MENA FAVORITE",
    heroBadgeAr: "الأكثر طلباً",
  },
  "psn-us": {
    foilGradient: "linear-gradient(135deg, #0070D1 0%, #003985 60%, #051636 100%)",
    accentBar: "#38BDF8",
    iconColor: "#0052CC",
    callout: "25$ US",
    serialCode: "ADR-PS·05",
    subTag: "AUTO PIN",
    durationEn: "DIGITAL PIN · US",
    durationAr: "كود رقمي · أمريكي",
    heroBadgeEn: "FLAGSHIP PASS · #02",
    heroBadgeAr: "البطاقة الرائدة · #02",
  },
  "steam-wallet": {
    foilGradient: "linear-gradient(135deg, #2C5364 0%, #1B2838 60%, #0D141D 100%)",
    accentBar: "#66C0F4",
    iconColor: "#1B2838",
    callout: "20$ USD",
    serialCode: "ADR-ST·06",
    subTag: "GLOBAL KEY",
    durationEn: "INSTANT CODE",
    durationAr: "كود فوري عالمي",
    heroBadgeEn: "GLOBAL KEY",
    heroBadgeAr: "مفتاح عالمي",
  },
  "xbox-pass": {
    foilGradient: "linear-gradient(135deg, #16A34A 0%, #14532D 60%, #072211 100%)",
    accentBar: "#4ADE80",
    iconColor: "#107C10",
    callout: "ULTIMATE",
    serialCode: "ADR-XB·07",
    subTag: "GAME PASS",
    durationEn: "30 DAYS · GLOBAL",
    durationAr: "30 يوم · عالمي",
    heroBadgeEn: "CONSOLE & PC",
    heroBadgeAr: "كونسول و PC",
  },
  "valorant-card": {
    foilGradient: "linear-gradient(135deg, #FF4655 0%, #991B1B 60%, #2B080D 100%)",
    accentBar: "#FF4655",
    iconColor: "#E11D48",
    callout: "1000 VP",
    serialCode: "ADR-VL·08",
    subTag: "RIOT PIN",
    durationEn: "INSTANT CODE",
    durationAr: "كود Riot فوري",
    heroBadgeEn: "ESPORTS PIN",
    heroBadgeAr: "بطاقة رسمية",
  },
  "chatgpt-plus": {
    foilGradient: "linear-gradient(135deg, #10A37F 0%, #065F46 60%, #05221B 100%)",
    accentBar: "#34D399",
    iconColor: "#059669",
    callout: "PLUS",
    serialCode: "ADR-AI·09",
    subTag: "PRIVATE KEY",
    durationEn: "30 DAYS · PRO",
    durationAr: "30 يوم · خاص",
    heroBadgeEn: "FLAGSHIP PASS · #03",
    heroBadgeAr: "البطاقة الرائدة · #03",
  },
  "claude-pro": {
    foilGradient: "linear-gradient(135deg, #B91C4A 0%, #6D1230 60%, #220813 100%)",
    accentBar: "#FB7185",
    iconColor: "#9F1239",
    callout: "PRO AI",
    serialCode: "ADR-CL·10",
    subTag: "WORKSPACE",
    durationEn: "30 DAYS · CLAUDE",
    durationAr: "30 يوم · رسمي",
    heroBadgeEn: "AI WORKSPACE",
    heroBadgeAr: "ذكاء اصطناعي",
  },
  "netflix-uhd": {
    foilGradient: "linear-gradient(135deg, #DC2626 0%, #7F1D1D 60%, #260709 100%)",
    accentBar: "#EF4444",
    iconColor: "#E50914",
    callout: "4K UHD",
    serialCode: "ADR-NF·11",
    subTag: "PRIVATE PIN",
    durationEn: "30 DAYS · ULTRA",
    durationAr: "30 يوم · 4K",
    heroBadgeEn: "4K STREAM",
    heroBadgeAr: "جودة 4K",
  },
  "spotify-duo": {
    foilGradient: "linear-gradient(135deg, #1DB954 0%, #14532D 60%, #062111 100%)",
    accentBar: "#22C55E",
    iconColor: "#16A34A",
    callout: "3M KEY",
    serialCode: "ADR-SP·12",
    subTag: "INDIVIDUAL",
    durationEn: "90 DAYS · OFFICIAL",
    durationAr: "90 يوم · رسمي",
    heroBadgeEn: "OFFICIAL KEY",
    heroBadgeAr: "تفعيل رسمي",
  },
  "telegram-premium": {
    foilGradient: "linear-gradient(135deg, #0284C7 0%, #075985 60%, #08273D 100%)",
    accentBar: "#38BDF8",
    iconColor: "#0284C7",
    callout: "6 MONTHS",
    serialCode: "ADR-TG·13",
    subTag: "DIRECT @",
    durationEn: "15 SEC · GIFT",
    durationAr: "15 ثانية · إهداء",
    heroBadgeEn: "FLAGSHIP PASS · #04",
    heroBadgeAr: "البطاقة الرائدة · #04",
  },
  "telegram-stars": {
    foilGradient: "linear-gradient(135deg, #0EA5E9 0%, #1E40AF 60%, #0E1B3E 100%)",
    accentBar: "#60A5FA",
    iconColor: "#2563EB",
    callout: "500 ★",
    serialCode: "ADR-TS·14",
    subTag: "TG STARS",
    durationEn: "INSTANT · @USER",
    durationAr: "فوري · عبر المعرّف",
    heroBadgeEn: "DIRECT STARS",
    heroBadgeAr: "نجوم فورية",
  },
  "discord-nitro": {
    foilGradient: "linear-gradient(135deg, #5865F2 0%, #3730A3 60%, #17143D 100%)",
    accentBar: "#818CF8",
    iconColor: "#4F46E5",
    callout: "NITRO",
    serialCode: "ADR-DC·15",
    subTag: "2 BOOSTS",
    durationEn: "30 DAYS · CLAIM",
    durationAr: "30 يوم · بوست",
    heroBadgeEn: "NITRO PASS",
    heroBadgeAr: "ديسكورد بوست",
  },
  "tiktok-growth": {
    foilGradient: "linear-gradient(135deg, #F43F5E 0%, #881337 60%, #16161C 100%)",
    accentBar: "#FB7185",
    iconColor: "#E11D48",
    callout: "1000",
    serialCode: "ADR-TT·16",
    subTag: "TT COINS",
    durationEn: "2–5 MIN · @HANDLE",
    durationAr: "2–5 دقائق · مباشر",
    heroBadgeEn: "CREATOR PACK",
    heroBadgeAr: "عملات تيك توك",
  },
  "usdt-voucher": {
    foilGradient: "linear-gradient(135deg, #0D9488 0%, #115E59 60%, #052626 100%)",
    accentBar: "#2DD4BF",
    iconColor: "#0D9488",
    callout: "25 USDT",
    serialCode: "ADR-US·17",
    subTag: "ZERO GAS",
    durationEn: "AUTO VOUCHER",
    durationAr: "قسيمة فورية",
    heroBadgeEn: "ZERO FEE",
    heroBadgeAr: "بدون عمولة",
  },
  "adren-wallet-card": {
    foilGradient: "linear-gradient(135deg, #059669 0%, #0F766E 54%, #0B1324 100%)",
    accentBar: "#10B981",
    iconColor: "#059669",
    callout: "25$",
    serialCode: "ADR-WL·18",
    subTag: "VAULT CARD",
    durationEn: "INSTANT REDEEM",
    durationAr: "شحن محفظة فوري",
    heroBadgeEn: "ADREN PASS",
    heroBadgeAr: "بطاقة أدرين",
  },
  "perplexity-vault": {
    foilGradient: "linear-gradient(135deg, #334155 0%, #1E293B 60%, #0B111E 100%)",
    accentBar: "#64748B",
    iconColor: "#334155",
    callout: "1 YEAR",
    serialCode: "ADR-PX·19",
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
      foilGradient: "linear-gradient(135deg, #1D4ED8 0%, #0B1221 100%)",
      accentBar: "#3B82F6",
      iconColor: "#2563EB",
      callout: "PASS",
      serialCode: "ADR-00",
      subTag: "DIGITAL",
      durationEn: "INSTANT",
      durationAr: "فوري",
      heroBadgeEn: "FEATURED",
      heroBadgeAr: "مميز",
    }
  );
}

/**
 * Crisp high-contrast brand mark rendered inside an anodized corner emblem frame.
 */
export function V4BrandEmblem({
  productId,
  size = 24,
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

interface MetalCardFaceProps {
  product: Product;
  lang: Lang;
  outOfStock?: boolean;
  overrideCallout?: string;
  overrideStock?: number;
  showcaseMode?: boolean;
}

/**
 * Executive anodized-alloy Metal Pass face.
 * Uses pure CSS GPU layers (zero backdrop-filter blur) for 60fps mobile scroll.
 */
export function V4MetalPassFace({
  product,
  lang,
  outOfStock = false,
  overrideCallout,
  overrideStock,
  showcaseMode = false,
}: MetalCardFaceProps) {
  const cfg = getVisualConfig(product.id);
  const defaultPkg =
    product.packages.find((pk) => pk.id === product.defaultPackageId) ||
    product.packages[0];
  const stockCount = outOfStock ? 0 : overrideStock ?? defaultPkg.stock;
  const isLowStock = stockCount > 0 && stockCount <= 25;
  const headline = overrideCallout || cfg.callout;

  return (
    <div
      className={`relative overflow-hidden select-none ${
        showcaseMode ? "rounded-2xl border border-white/15" : "rounded-t-2xl"
      }`}
      style={{
        background: outOfStock
          ? "linear-gradient(135deg, #27272A 0%, #18181B 60%, #09090B 100%)"
          : cfg.foilGradient,
      }}
    >
      {/* Top 2px precision accent bevel */}
      <div
        className="h-[2px] w-full opacity-90"
        style={{ backgroundColor: outOfStock ? "#52525B" : cfg.accentBar }}
      />

      {/* Subtle architectural dot matrix */}
      <div className="absolute inset-0 v4-card-dots opacity-40 pointer-events-none" />

      {/* Oversized faint background emblem watermark */}
      <div className="absolute -bottom-4 -end-4 opacity-[0.11] pointer-events-none scale-[2.3] rotate-[-12deg]">
        <V4BrandEmblem productId={product.id} size={42} />
      </div>

      <div className={`relative z-10 ${showcaseMode ? "p-4 sm:p-5" : "p-3 sm:p-3.5"}`}>
        {/* Top Row: Brand Chip + Stock + Instant Indicator */}
        <div className="flex items-center justify-between gap-1 mb-3">
          <span
            dir="ltr"
            className="font-mono text-[8px] sm:text-[10px] font-semibold tracking-wide text-white/85 bg-black/35 border border-white/10 rounded-md px-1.5 sm:px-2 py-0.5 whitespace-nowrap"
          >
            {product.brandTag}
          </span>

          <div className="flex items-center gap-1 shrink-0">
            <span
              className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-semibold border ${
                outOfStock
                  ? "bg-rose-950/90 border-rose-500/35 text-rose-300"
                  : isLowStock
                  ? "bg-black/45 border-rose-400/35 text-rose-200"
                  : "bg-black/45 border-white/12 text-emerald-300"
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  outOfStock
                    ? "bg-rose-400"
                    : isLowStock
                    ? "bg-rose-400"
                    : "bg-emerald-400"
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
              <span className="w-5 h-5 rounded-md bg-black/45 border border-white/12 flex items-center justify-center">
                <Zap className="w-3 h-3 text-emerald-400" />
              </span>
            )}
          </div>
        </div>

        {/* Middle: Corner-Anchored White Anodized Emblem + Bold Callout */}
        <div className="flex items-center gap-3 py-1">
          <div
            className={`${
              showcaseMode ? "w-12 h-12 rounded-xl" : "w-10 h-10 sm:w-11 sm:h-11 rounded-xl"
            } bg-white flex items-center justify-center shrink-0 shadow-[inset_0_-2px_0_rgba(0,0,0,0.08)] ${
              outOfStock ? "opacity-50 grayscale" : ""
            }`}
          >
            <V4BrandEmblem productId={product.id} size={showcaseMode ? 28 : 24} />
          </div>

          <div className="min-w-0 flex-1">
            <div
              dir="ltr"
              className={`font-display font-bold tracking-tight leading-tight truncate ${
                showcaseMode ? "text-xl sm:text-2xl" : "text-base sm:text-lg"
              } ${outOfStock ? "text-zinc-400 line-through" : "text-white"}`}
            >
              {headline}
            </div>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span
                dir="ltr"
                className="font-mono text-[9px] sm:text-[10px] font-semibold text-white/80 tracking-wide"
              >
                {cfg.subTag}
              </span>
              <span className="text-white/30 hidden sm:inline">·</span>
              <span
                dir="ltr"
                className="font-mono text-[9px] text-white/60 hidden sm:inline"
              >
                {cfg.serialCode}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Precision Perforated Seam + Edition Strip */}
      <div className="relative z-10 px-3 sm:px-3.5 pb-2 pt-1.5 border-t border-dashed border-white/20 bg-black/25 flex items-center justify-between gap-2 text-[9px] sm:text-[10px]">
        <span className="font-medium text-white/85 truncate">
          {lang === "ar" ? cfg.durationAr : cfg.durationEn}
        </span>
        <span dir="ltr" className="font-mono text-white/55 shrink-0">
          {outOfStock ? "OFFLINE" : "VERIFIED"}
        </span>
      </div>
    </div>
  );
}

/**
 * High-FPS 60fps Metal Pass Card (Zero backdrop-blur, pure CSS GPU transform).
 */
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
    <div
      onClick={onSelect}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect();
        }
      }}
      className="group rounded-2xl border border-white/[0.09] bg-[#0B111E] overflow-hidden cursor-pointer transition-transform duration-150 ease-out active:scale-[0.98] md:hover:-translate-y-0.5 md:hover:border-blue-500/45 flex flex-col justify-between will-change-transform"
    >
      <V4MetalPassFace
        product={product}
        lang={lang}
        outOfStock={outOfStock}
      />

      {/* Matte Alloy Bottom Dock */}
      <div className="p-3 sm:p-3.5 flex flex-col justify-between gap-2.5 flex-1 bg-[#0B111E]">
        <h3 className="text-xs sm:text-[13px] font-semibold text-zinc-100 line-clamp-2 leading-snug min-h-[2.25rem]">
          {lang === "ar" ? product.nameAr : product.nameEn}
        </h3>

        <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-white/[0.06]">
          <div className="min-w-0">
            <span
              className={`font-display text-sm sm:text-base font-bold tabular-nums block truncate ${
                outOfStock ? "text-zinc-500" : "text-white"
              }`}
            >
              {formattedPrice}
            </span>
          </div>

          <button
            type="button"
            aria-label={lang === "ar" ? "شراء" : "Buy"}
            onClick={(e) => {
              e.stopPropagation();
              onSelect();
            }}
            className={`h-8 px-2.5 sm:px-3 rounded-lg inline-flex items-center justify-center gap-1 text-[11px] font-semibold shrink-0 transition-transform duration-150 active:scale-95 ${
              outOfStock
                ? "bg-white/[0.06] text-zinc-500 border border-white/[0.08]"
                : "bg-emerald-500 hover:bg-emerald-400 text-[#052E1C]"
            }`}
          >
            {outOfStock ? (
              <X className="w-3.5 h-3.5" />
            ) : (
              <>
                <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                <span className="hidden sm:inline">
                  {lang === "ar" ? "شراء" : "Buy"}
                </span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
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
    <div
      onClick={onSelect}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect();
        }
      }}
      className="rounded-xl border border-white/[0.09] bg-[#0B111E] hover:border-blue-500/45 p-3 flex items-center justify-between gap-3 cursor-pointer transition-transform duration-150 active:scale-[0.99]"
    >
      <div className="flex items-center gap-3 min-w-0">
        <div
          className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 border border-white/15 ${
            outOfStock ? "grayscale opacity-55" : ""
          }`}
          style={{ background: cfg.foilGradient }}
        >
          <div className="w-7 h-7 rounded-lg bg-white flex items-center justify-center">
            <V4BrandEmblem productId={product.id} size={18} />
          </div>
        </div>
        <div className="min-w-0">
          <h3 className="text-xs sm:text-sm font-semibold text-white truncate">
            {lang === "ar" ? product.nameAr : product.nameEn}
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

      <div className="flex items-center gap-2.5 shrink-0">
        <span
          className={`font-display text-sm font-bold tabular-nums ${
            outOfStock ? "text-zinc-500" : "text-white"
          }`}
        >
          {formattedPrice}
        </span>
        <button
          type="button"
          aria-label={lang === "ar" ? "شراء" : "Buy"}
          onClick={(e) => {
            e.stopPropagation();
            onSelect();
          }}
          className={`h-8 px-2.5 rounded-lg inline-flex items-center justify-center gap-1 text-[11px] font-semibold transition-transform active:scale-95 ${
            outOfStock
              ? "bg-white/[0.06] text-zinc-500 border border-white/[0.08]"
              : "bg-emerald-500 hover:bg-emerald-400 text-[#052E1C]"
          }`}
        >
          {outOfStock ? (
            <X className="w-3.5 h-3.5" />
          ) : (
            <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
          )}
        </button>
      </div>
    </div>
  );
}
