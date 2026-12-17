"use client";

import React, { useEffect, useState } from "react";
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
  Send,
  ShieldCheck,
  Zap,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { AdrenLogo } from "@/components/AdrenLogo";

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
  const { lang, toggleLang, walletBalanceUsd, formatPrice } = useStore();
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
    setTimeout(() => {
      onAuthenticated(handle);
      setSubmittedNote(null);
      onClose();
    }, 750);
  };

  const handleQuickProvider = (provider: string) => {
    setSubmittedNote(
      isAr ? `تم الربط السريع عبر ${provider}` : `Connected via ${provider}`
    );
    setTimeout(() => {
      onAuthenticated(`@adren_${provider.toLowerCase()}`);
      setSubmittedNote(null);
      onClose();
    }, 550);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      dir={isAr ? "rtl" : "ltr"}
      className="fixed inset-0 z-50 overflow-y-auto bg-[#050B16]"
    >
      <div className="min-h-dvh grid grid-cols-1 lg:grid-cols-12">
        {/* Left / Top Brand Vault Showcase */}
        <div
          className="lg:col-span-6 relative p-5 sm:p-8 lg:p-12 flex flex-col justify-between gap-6 text-white overflow-hidden"
          style={{
            background:
              "linear-gradient(145deg, #042F2E 0%, #0C366B 55%, #061124 100%)",
          }}
        >
          <div className="absolute inset-0 v4-card-dots opacity-35 pointer-events-none" />

          {/* Top Navigation Bar inside Showcase */}
          <div className="relative z-10 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-black/25 px-3.5 py-2 text-xs font-semibold text-white hover:bg-black/40 transition-colors"
            >
              <BackArrow className="w-3.5 h-3.5" />
              <span>{isAr ? "العودة للمتجر" : "Back to Store"}</span>
            </button>

            <button
              type="button"
              onClick={toggleLang}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-black/25 px-3 py-2 text-xs font-semibold text-white hover:bg-black/40 transition-colors"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>{isAr ? "EN" : "عربي"}</span>
            </button>
          </div>

          {/* Interactive Metallic Hardware Vault Pass Preview */}
          <div className="relative z-10 max-w-md mx-auto lg:mx-0 w-full space-y-5 my-auto py-2">
            <div className="space-y-2">
              <div
                className={`inline-flex items-center gap-2 rounded-lg border border-emerald-400/30 bg-emerald-500/15 px-2.5 py-1 text-[11px] text-emerald-300 ${
                  isAr ? "font-medium" : "font-mono uppercase tracking-wider"
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>
                  {isAr ? "بوابة الخزنة الموحّدة" : "ADREN VAULT ACCESS"}
                </span>
              </div>
              <h1
                className={`text-2xl sm:text-3xl font-bold leading-tight ${
                  isAr ? "" : "font-display tracking-tight"
                }`}
              >
                {isAr
                  ? "محفظة واحدة. شحن فوري خلال ثوانٍ."
                  : "One Vault. Instant Top-Up Execution."}
              </h1>
              <p className="hidden sm:block text-xs sm:text-sm text-slate-300 leading-relaxed">
                {isAr
                  ? "اربط حسابك لمتابعة الطلبات، استخدام رصيد المحفظة، والمزامنة المباشرة مع بوت تيليجرام أدرين."
                  : "Sync your wallet balance, digital keys, and instant orders seamlessly between web and Telegram."}
              </p>
            </div>

            {/* Physical Metal Keycard Preview */}
            <div
              className="rounded-2xl border border-white/20 p-5 space-y-5 shadow-[0_18px_40px_rgba(0,0,0,0.38)]"
              style={{
                background:
                  "linear-gradient(135deg, rgba(15,23,42,0.92) 0%, rgba(6,78,59,0.88) 100%)",
              }}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <AdrenLogo variant="v4" size={28} />
                  <span
                    dir="ltr"
                    className="font-display text-xs font-bold tracking-tight text-white"
                  >
                    ADREN METAL PASS
                  </span>
                </div>
                <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/20 border border-emerald-400/30 px-2 py-0.5 text-[10px] font-mono text-emerald-300">
                  <Zap className="w-3 h-3" />
                  ACTIVE
                </span>
              </div>

              <div className="flex items-end justify-between gap-3">
                <div>
                  <span className="block text-[10px] text-slate-400">
                    {isAr ? "معرّف الخزنة" : "VAULT HOLDER"}
                  </span>
                  <span
                    dir="ltr"
                    className="font-mono text-sm font-semibold text-white inline-block"
                  >
                    {identifier.trim() || "@adren_kazem"}
                  </span>
                </div>

                <div className="text-end">
                  <span className="block text-[10px] text-slate-400">
                    {isAr ? "الرصيد التجريبي" : "DEMO BALANCE"}
                  </span>
                  <span className="font-display text-base font-bold tabular-nums text-emerald-300">
                    {formatPrice(walletBalanceUsd)}
                  </span>
                </div>
              </div>

              <div className="pt-3 border-t border-white/10 flex items-center justify-between text-[10px] font-mono text-slate-400">
                <span>ID · ADR-8840-SYR</span>
                <span>24/7 AUTO ENGINE</span>
              </div>
            </div>
          </div>

          <div className="relative z-10 hidden lg:flex items-center justify-between text-[11px] text-slate-400 border-t border-white/10 pt-4">
            <span>
              {isAr ? (
                <>
                  تشفير جلسات <span dir="ltr" className="inline-block">256-bit</span>
                </>
              ) : (
                "256-bit Encrypted Session"
              )}
            </span>
            <span className="font-mono">SLA 99.98%</span>
          </div>
        </div>

        {/* Right / Bottom Crisp White Auth Surface */}
        <div className="lg:col-span-6 bg-white text-[#090E1C] rounded-t-3xl lg:rounded-none -mt-4 lg:mt-0 relative z-20 flex items-center justify-center p-6 sm:p-10">
          <div className="w-full max-w-md space-y-6">
            <div className="space-y-1">
              <h2 className="text-xl sm:text-2xl font-bold text-[#090E1C]">
                {mode === "signin"
                  ? isAr
                    ? "تسجيل الدخول للخزنة"
                    : "Sign in to ADREN"
                  : isAr
                  ? "إنشاء حساب موثّق"
                  : "Create Vault Account"}
              </h2>
              <p className="text-xs sm:text-sm text-slate-500">
                {isAr
                  ? "ادخل عبر رمز تيليجرام الفوري أو البريد الإلكتروني."
                  : "Continue via instant Telegram Bot OTP or your email credentials."}
              </p>
            </div>

            {/* Segmented Mode Tabs */}
            <div className="grid grid-cols-2 rounded-xl bg-slate-100 p-1 gap-1">
              <button
                type="button"
                onClick={() => {
                  setMode("signin");
                  setSubmittedNote(null);
                }}
                className={`rounded-lg py-2.5 text-xs font-semibold transition-colors ${
                  mode === "signin"
                    ? "bg-white text-[#090E1C] shadow-sm"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                {isAr ? "تسجيل الدخول" : "Sign In"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("create");
                  setSubmittedNote(null);
                }}
                className={`rounded-lg py-2.5 text-xs font-semibold transition-colors ${
                  mode === "create"
                    ? "bg-white text-[#090E1C] shadow-sm"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                {isAr ? "حساب جديد" : "Create Account"}
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === "create" && (
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-slate-700">
                    {isAr ? "الاسم الكامل" : "Full Name"}
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={isAr ? "مثال: كاظم الأحمد" : "e.g. Kazem Ahmad"}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-[#090E1C] outline-none focus:border-blue-600 focus:bg-white transition-colors"
                  />
                </div>
              )}

              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700">
                  {isAr
                    ? "البريد الإلكتروني أو معرّف تيليجرام"
                    : "Email or Telegram @Handle"}
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3.5" />
                  <input
                    type="text"
                    dir="ltr"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="you@adren.store or @username"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 ps-10 pe-3.5 py-2.5 text-sm text-[#090E1C] outline-none focus:border-blue-600 focus:bg-white transition-colors"
                  />
                </div>
              </div>

              {(mode === "create" || authMethod === "password") && (
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-slate-700">
                    {isAr ? "كلمة المرور" : "Password"}
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3.5" />
                    <input
                      type={showPassword ? "text" : "password"}
                      dir="ltr"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 ps-10 pe-10 py-2.5 text-sm text-[#090E1C] outline-none focus:border-blue-600 focus:bg-white transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute top-1/2 -translate-y-1/2 end-3 text-slate-400 hover:text-slate-700"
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

              <button
                type="submit"
                className="w-full rounded-xl bg-[#090E1C] hover:bg-[#131C36] text-white py-3 px-4 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-transform active:scale-[0.98]"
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
                          : "Activate Vault Account"
                        : isAr
                        ? "دخول آمن"
                        : "Unlock Vault"}
                    </span>
                  </>
                )}
              </button>

              {mode === "signin" && (
                <button
                  type="button"
                  onClick={() =>
                    setAuthMethod((prev) =>
                      prev === "telegram_otp" ? "password" : "telegram_otp"
                    )
                  }
                  className="w-full text-center text-xs font-medium text-slate-500 hover:text-blue-600 transition-colors"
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

            {/* Quick Auth Providers */}
            <div className="pt-4 border-t border-slate-100 space-y-3">
              <p className="text-center text-[11px] font-medium text-slate-400">
                {isAr ? "ربط سريع بضغطة واحدة" : "One-tap quick access"}
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => handleQuickProvider("Telegram")}
                  className="rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 py-2.5 px-3 text-xs font-semibold text-[#090E1C] inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <Send className="w-3.5 h-3.5 text-[#229ED9]" />
                  <span>Telegram</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickProvider("Google")}
                  className="rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 py-2.5 px-3 text-xs font-semibold text-[#090E1C] inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <span className="w-4 h-4 rounded-full bg-white border border-slate-200 text-[10px] font-bold flex items-center justify-center text-blue-600">
                    G
                  </span>
                  <span>Google</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
