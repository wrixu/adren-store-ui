"use client";

import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Globe,
  KeyRound,
  Lock,
  Mail,
  ShieldCheck,
  Zap,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { AdrenLogo } from "@/components/AdrenLogo";
import { BRAND_SVG_PATHS } from "./brandPaths";
import { TactileMetallicCard } from "./TactileMetallicCard";
import { AnimatedPrice } from "./AnimatedNumber";

interface V4AuthOverlayProps {
  open: boolean;
  onClose: () => void;
  onAuthenticated: (emailOrHandle: string) => void;
}

export function V4AuthOverlay({
  open,
  onClose,
  onAuthenticated,
}: V4AuthOverlayProps) {
  const { lang, toggleLang, walletBalanceUsd, showToast } = useStore();
  const [mode, setMode] = useState<"signin" | "create">("signin");
  const [authMethod, setAuthMethod] = useState<"telegram_otp" | "password">(
    "telegram_otp"
  );
  const [showPassword, setShowPassword] = useState(false);
  const [name, setName] = useState("");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [submittedNote, setSubmittedNote] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  const isAr = lang === "ar";
  const BackArrow = isAr ? ArrowRight : ArrowLeft;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const handle =
      identifier.trim() || (name.trim() ? `@${name.trim()}` : "@adren_kazem");
    const msg =
      mode === "signin" && authMethod === "telegram_otp"
        ? isAr
          ? `تم إرسال رمز التحقق الفوري إلى ${handle}`
          : `Instant Telegram OTP dispatched to ${handle}`
        : isAr
        ? `تم توثيق الجلسة باسم ${handle}`
        : `Vault session unlocked for ${handle}`;
    setSubmittedNote(msg);
    showToast(msg);
    setTimeout(() => {
      onAuthenticated(handle);
      setSubmittedNote(null);
      onClose();
    }, 600);
  };

  const handleQuickProvider = (provider: string) => {
    const msg = isAr
      ? `تم الربط السريع عبر ${provider}`
      : `Connected via ${provider}`;
    setSubmittedNote(msg);
    showToast(msg);
    setTimeout(() => {
      onAuthenticated(`@adren_${provider.toLowerCase()}`);
      setSubmittedNote(null);
      onClose();
    }, 450);
  };

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      dir={isAr ? "rtl" : "ltr"}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18 }}
      className="fixed inset-0 z-50 overflow-y-auto bg-[#050507]"
    >
      <div className="min-h-dvh grid grid-cols-1 lg:grid-cols-12">
        {/* Obsidian Black Showcase Side with Breathing Aura */}
        <div className="lg:col-span-6 relative p-5 sm:p-8 lg:p-12 flex flex-col justify-between gap-6 text-white bg-[#050507] overflow-hidden">
          <div
            className="adren-aura-breath absolute inset-0 pointer-events-none"
            style={{
              background:
                "radial-gradient(ellipse 80% 60% at 40% 25%, rgba(16,185,129,0.16), transparent 65%), radial-gradient(circle at 80% 88%, rgba(255,255,255,0.06), transparent 52%)",
            }}
          />

          {/* Top Navigation Bar */}
          <div className="relative z-10 flex items-center justify-between gap-3">
            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={onClose}
              className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/[0.1] transition-colors"
            >
              <BackArrow className="w-3.5 h-3.5" />
              <span>{isAr ? "العودة للمتجر" : "Back to Store"}</span>
            </motion.button>

            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={toggleLang}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-3 py-2 text-xs font-semibold text-white hover:bg-white/[0.1] transition-colors"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>{isAr ? "EN" : "عربي"}</span>
            </motion.button>
          </div>

          {/* Interactive Tactile Metallic Noir Card */}
          <div className="relative z-10 max-w-md mx-auto lg:mx-0 w-full space-y-5 my-auto py-2">
            <div className="space-y-2">
              <div
                className={`inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-[11px] text-emerald-300 ${
                  isAr ? "font-medium" : "font-mono uppercase tracking-wider"
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>
                  {isAr ? "خزنة أدرين السوداء" : "ADREN BLACK VAULT"}
                </span>
              </div>
              <h1
                className={`text-2xl sm:text-3xl font-bold leading-tight ${
                  isAr ? "" : "font-display tracking-tight"
                }`}
              >
                {isAr
                  ? "محفظة واحدة. وصول فوري لكل بطاقاتك."
                  : "One Obsidian Vault. Instant Keys."}
              </h1>
              <p className="hidden sm:block text-xs sm:text-sm text-zinc-400 leading-relaxed">
                {isAr
                  ? "مزامنة مباشرة للرصيد والطلبات بين متجر الويب وبوت تيليجرام أدرين."
                  : "Seamless wallet balance and order sync across web and ADREN Telegram bot."}
              </p>
            </div>

            <TactileMetallicCard
              className="rounded-2xl border border-white/15 p-5 shadow-[0_16px_44px_rgba(0,0,0,0.55)]"
              style={{
                background:
                  "linear-gradient(145deg, #17171E 0%, #0A0A0D 55%, #050507 100%)",
              }}
            >
              <div
                className="absolute -top-5 -mx-5 inset-x-0 h-[1.5px]"
                style={{
                  background:
                    "linear-gradient(90deg, transparent, #10B981, transparent)",
                }}
              />

              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <AdrenLogo variant="v2" size={28} />
                    <span
                      dir="ltr"
                      className="font-display text-xs font-bold tracking-tight text-white"
                    >
                      ADREN NOIR PASS
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-0.5 text-[10px] font-mono text-emerald-300">
                    <Zap className="w-3 h-3" />
                    LIVE
                  </span>
                </div>

                <div className="flex items-end justify-between gap-3">
                  <div>
                    <span className="block text-[10px] text-zinc-500">
                      {isAr ? "المعرّف" : "HOLDER"}
                    </span>
                    <span
                      dir="ltr"
                      className="font-mono text-sm font-semibold text-white inline-block"
                    >
                      {identifier.trim() || "@adren_kazem"}
                    </span>
                  </div>

                  <div className="text-end">
                    <span className="block text-[10px] text-zinc-500">
                      {isAr ? "الرصيد" : "BALANCE"}
                    </span>
                    <AnimatedPrice
                      usd={walletBalanceUsd}
                      className="font-display text-base font-bold text-emerald-400"
                    />
                  </div>
                </div>

                <div className="pt-3 border-t border-white/[0.08] flex items-center justify-between text-[10px] font-mono text-zinc-500">
                  <span dir="ltr">ADR · 8840 · BLACK</span>
                  <span dir="ltr">AUTO DISPATCH</span>
                </div>
              </div>
            </TactileMetallicCard>
          </div>

          <div className="relative z-10 hidden lg:flex items-center justify-between text-[11px] text-zinc-500 border-t border-white/[0.08] pt-4">
            <span>
              {isAr ? (
                <>
                  تشفير جلسات{" "}
                  <span dir="ltr" className="inline-block">
                    256-bit
                  </span>
                </>
              ) : (
                "256-bit Encrypted Session"
              )}
            </span>
            <span dir="ltr" className="font-mono">
              99.98% UPTIME
            </span>
          </div>
        </div>

        {/* Crisp Pure White Auth Panel with layoutId Spring Toggle */}
        <div className="lg:col-span-6 bg-white text-[#09090B] rounded-t-3xl lg:rounded-none -mt-4 lg:mt-0 relative z-20 flex items-center justify-center p-6 sm:p-10">
          <div className="w-full max-w-md space-y-6">
            <div className="space-y-1">
              <h2 className="text-xl sm:text-2xl font-bold text-[#09090B]">
                {mode === "signin"
                  ? isAr
                    ? "تسجيل الدخول"
                    : "Sign in to ADREN"
                  : isAr
                  ? "إنشاء حساب جديد"
                  : "Create Vault Account"}
              </h2>
              <p className="text-xs sm:text-sm text-zinc-500">
                {isAr
                  ? "ادخل عبر رمز تيليجرام الفوري أو البريد الإلكتروني."
                  : "Continue via instant Telegram OTP or email credentials."}
              </p>
            </div>

            <div className="grid grid-cols-2 rounded-xl bg-zinc-100 p-1 gap-1 relative">
              {(
                [
                  { id: "signin", label: isAr ? "تسجيل الدخول" : "Sign In" },
                  { id: "create", label: isAr ? "حساب جديد" : "Create Account" },
                ] as const
              ).map((tab) => {
                const isActive = mode === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setMode(tab.id);
                      setSubmittedNote(null);
                    }}
                    className={`relative rounded-lg py-2.5 text-xs font-semibold transition-colors z-10 ${
                      isActive
                        ? "text-[#09090B]"
                        : "text-zinc-500 hover:text-zinc-800"
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="v4-auth-mode-pill"
                        transition={{
                          type: "spring",
                          stiffness: 460,
                          damping: 34,
                        }}
                        className="absolute inset-0 rounded-lg bg-white shadow-sm -z-10"
                      />
                    )}
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === "create" && (
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-zinc-700">
                    {isAr ? "الاسم الكامل" : "Full Name"}
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={isAr ? "مثال: كاظم الأحمد" : "e.g. Kazem Ahmad"}
                    className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm text-[#09090B] outline-none focus:border-zinc-900 focus:bg-white transition-colors"
                  />
                </div>
              )}

              <div className="space-y-1">
                <label className="block text-xs font-semibold text-zinc-700">
                  {isAr
                    ? "البريد الإلكتروني أو معرّف تيليجرام"
                    : "Email or Telegram @Handle"}
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-zinc-400 absolute top-1/2 -translate-y-1/2 start-3.5" />
                  <input
                    type="text"
                    dir="ltr"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="you@adren.store or @username"
                    className="w-full rounded-xl border border-zinc-200 bg-zinc-50 ps-10 pe-3.5 py-2.5 text-sm text-[#09090B] outline-none focus:border-zinc-900 focus:bg-white transition-colors"
                  />
                </div>
              </div>

              {(mode === "create" || authMethod === "password") && (
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-zinc-700">
                    {isAr ? "كلمة المرور" : "Password"}
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-zinc-400 absolute top-1/2 -translate-y-1/2 start-3.5" />
                    <input
                      type={showPassword ? "text" : "password"}
                      dir="ltr"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full rounded-xl border border-zinc-200 bg-zinc-50 ps-10 pe-10 py-2.5 text-sm text-[#09090B] outline-none focus:border-zinc-900 focus:bg-white transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute top-1/2 -translate-y-1/2 end-3 text-zinc-400 hover:text-zinc-700"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>
              )}

              {submittedNote && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 flex items-center gap-2 text-xs font-medium text-emerald-800">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{submittedNote}</span>
                </div>
              )}

              <motion.button
                type="submit"
                whileTap={{ scale: 0.97 }}
                className="w-full rounded-xl bg-[#09090B] hover:bg-zinc-800 text-white py-3 px-4 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
              >
                {mode === "signin" && authMethod === "telegram_otp" ? (
                  <>
                    <KeyRound className="w-4 h-4 text-emerald-400" />
                    <span>
                      {isAr
                        ? "إرسال رمز فوري عبر البوت / البريد"
                        : "Send Instant Verification Code"}
                    </span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4 text-emerald-400" />
                    <span>
                      {mode === "create"
                        ? isAr
                          ? "تفعيل البطاقة والمتابعة"
                          : "Activate Account"
                        : isAr
                        ? "دخول آمن"
                        : "Sign In"}
                    </span>
                  </>
                )}
              </motion.button>

              {mode === "signin" && (
                <button
                  type="button"
                  onClick={() =>
                    setAuthMethod((prev) =>
                      prev === "telegram_otp" ? "password" : "telegram_otp"
                    )
                  }
                  className="w-full text-center text-xs font-medium text-zinc-500 hover:text-zinc-900 transition-colors"
                >
                  {authMethod === "telegram_otp"
                    ? isAr
                      ? "استخدام كلمة المرور بدلاً من الرمز"
                      : "Use password instead"
                    : isAr
                    ? "الدخول برمز تحقق سريع"
                    : "Switch to instant OTP code"}
                </button>
              )}
            </form>

            <div className="pt-4 border-t border-zinc-100 space-y-3">
              <p className="text-center text-[11px] font-medium text-zinc-400">
                {isAr ? "ربط سريع بضغطة واحدة" : "One-tap quick access"}
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  onClick={() => handleQuickProvider("Telegram")}
                  className="rounded-xl border border-zinc-200 bg-zinc-50 hover:bg-zinc-100 py-2.5 px-3 text-xs font-semibold text-[#09090B] inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="#26A5E4">
                    <path d={BRAND_SVG_PATHS.telegram} />
                  </svg>
                  <span>Telegram</span>
                </motion.button>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  onClick={() => handleQuickProvider("Google")}
                  className="rounded-xl border border-zinc-200 bg-zinc-50 hover:bg-zinc-100 py-2.5 px-3 text-xs font-semibold text-[#09090B] inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="#4285F4">
                    <path d={BRAND_SVG_PATHS.google} />
                  </svg>
                  <span>Google</span>
                </motion.button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
