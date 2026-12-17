"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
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
  Sparkles,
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
  const { lang, toggleLang } = useStore();
  const [mode, setMode] = useState<"signin" | "create">("signin");
  const [usePassword, setUsePassword] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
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
    const label =
      email.trim() || (name.trim() ? `@${name.trim()}` : "@adren_kazem");
    const msg =
      mode === "signin" && !usePassword
        ? isAr
          ? `تم إرسال رمز الدخول إلى ${label}`
          : `Vault 6-digit code sent to ${label}`
        : isAr
        ? `تم تسجيل الدخول باسم ${label}`
        : `Signed in as ${label}`;
    setSubmittedNote(msg);
    setTimeout(() => {
      onAuthenticated(label);
      setSubmittedNote(null);
      onClose();
    }, 900);
  };

  const handleOAuth = (provider: string) => {
    setSubmittedNote(
      isAr ? `جارٍ الربط عبر ${provider}...` : `Connected via ${provider}`
    );
    setTimeout(() => {
      onAuthenticated(`@adren_${provider.toLowerCase()}`);
      setSubmittedNote(null);
      onClose();
    }, 650);
  };

  return (
    <AnimatePresence>
      <motion.div
        role="dialog"
        aria-modal="true"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        dir={isAr ? "rtl" : "ltr"}
        className="fixed inset-0 z-50 overflow-y-auto"
        style={{
          background:
            "linear-gradient(135deg, #1D4ED8 0%, #0F52BA 38%, #047857 100%)",
        }}
      >
        {/* Architectural Dot-Grid + Sweeping Vault Arcs */}
        <div className="fixed inset-0 v4-card-dots opacity-35 pointer-events-none" />
        <div
          className="fixed inset-0 pointer-events-none"
          style={{
            background:
              "radial-gradient(circle at 20% 25%, rgba(255,255,255,0.16), transparent 45%), radial-gradient(circle at 85% 75%, rgba(16,185,129,0.28), transparent 50%)",
          }}
        />

        {/* Animated Vault Sweep Beam when switching to Create Pass */}
        <AnimatePresence mode="wait">
          <motion.svg
            key={mode}
            initial={{ pathLength: 0, opacity: 0 }}
            animate={{ pathLength: 1, opacity: 0.35 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.65, ease: "easeOut" }}
            className="fixed inset-0 w-full h-full pointer-events-none"
            viewBox="0 0 1200 800"
            preserveAspectRatio="none"
            fill="none"
          >
            <motion.path
              d="M -60 660 Q 420 280 1280 140"
              stroke="#FFFFFF"
              strokeWidth="2"
              strokeDasharray="8 8"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.7 }}
            />
            <circle
              cx="940"
              cy="220"
              r="210"
              stroke="#FFFFFF"
              strokeOpacity="0.2"
              strokeWidth="1.5"
              strokeDasharray="6 6"
            />
          </motion.svg>
        </AnimatePresence>

        {/* Top Bar */}
        <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 pt-4 sm:pt-6 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-black/20 backdrop-blur-md px-4 py-2 text-xs font-semibold text-white hover:bg-black/30 transition-colors"
          >
            <BackArrow className="w-3.5 h-3.5" />
            <span>{isAr ? "تصفح المتجر" : "Browse store"}</span>
          </button>

          <button
            type="button"
            onClick={toggleLang}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-black/20 backdrop-blur-md px-3 py-2 text-xs font-semibold text-white hover:bg-black/30 transition-colors"
          >
            <Globe className="w-3.5 h-3.5" />
            <span>{isAr ? "EN" : "عربي"}</span>
          </button>
        </div>

        {/* Main Split Layout */}
        <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-12 min-h-[calc(100dvh-72px)] flex items-center">
          <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            {/* Hero Copy Side */}
            <div className="lg:col-span-6 space-y-4 text-white text-center lg:text-start">
              <div
                className={`inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 backdrop-blur-md px-3.5 py-1 text-[11px] ${
                  isAr ? "font-medium" : "font-mono tracking-wider uppercase"
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" />
                <span>{isAr ? "بوابة الخزنة المشفّرة" : "VAULT PASS · ENCRYPTED"}</span>
              </div>

              <p className="text-sm sm:text-base font-medium text-white/85">
                {isAr ? "أهلاً بك في تيرمينال" : "Welcome to the Vault"}
              </p>

              <h1
                dir="ltr"
                className="font-display text-3xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-[1.05]"
              >
                <span className="block lg:inline text-white">ADREN </span>
                <span className="block lg:inline text-emerald-300">STORE</span>
              </h1>

              <p className="hidden sm:block text-sm sm:text-base text-white/85 max-w-md mx-auto lg:mx-0 leading-relaxed">
                {isAr
                  ? "اشحن ألعابك واشتراكاتك الرقمية خلال ثوانٍ — رصيد واحد موحّد بين الويب وبوت تيليجرام."
                  : "Your top-ups and digital keys dispense in seconds — one unified balance across web and Telegram."}
              </p>

              <div className="hidden lg:flex items-center gap-4 pt-2 text-xs text-white/80">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-300" />
                  {isAr ? "42,810+ طلب منجز" : "42,810+ instant orders"}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-emerald-300" />
                  {isAr ? "تسليم مؤتمت 24/7" : "24/7 Automated Dispense"}
                </span>
              </div>
            </div>

            {/* Floating Pure-White Keycard Auth Stub */}
            <div className="lg:col-span-6 flex justify-center lg:justify-end">
              <motion.div
                initial={{ opacity: 0, y: 18, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.24, ease: "easeOut" }}
                className="relative w-full max-w-md rounded-3xl bg-white text-[#090E1C] shadow-[0_28px_70px_rgba(0,0,0,0.42)] overflow-hidden"
              >
                <div className="p-6 sm:p-7 space-y-5">
                  {/* Top Metadata + Logo + Inline Stamp */}
                  <div className="flex items-center justify-between gap-2 min-h-[44px]">
                    <div className="flex items-center gap-2.5">
                      <AdrenLogo variant="v4" size={30} />
                      <span
                        dir="ltr"
                        className="font-mono text-[11px] font-semibold tracking-wider text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-md px-2 py-0.5"
                      >
                        {mode === "signin" ? "KEYCARD · 10S" : "NEW PASS · LIVE"}
                      </span>
                    </div>

                    {mode === "create" && (
                      <motion.div
                        initial={{ scale: 0.7, opacity: 0, rotate: -20 }}
                        animate={{ scale: 1, opacity: 1, rotate: 12 }}
                        className="w-11 h-11 sm:w-12 sm:h-12 rounded-full border-2 border-dashed border-emerald-500/45 flex items-center justify-center text-center pointer-events-none shrink-0"
                      >
                        <span className="font-mono text-[7px] sm:text-[8px] font-bold uppercase tracking-wider text-emerald-700 leading-tight">
                          NEW
                          <br />
                          PASS
                        </span>
                      </motion.div>
                    )}
                  </div>

                  {/* Segmented Mode Switcher */}
                  <div className="grid grid-cols-2 rounded-2xl bg-slate-100 p-1 gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setMode("signin");
                        setSubmittedNote(null);
                      }}
                      className={`rounded-xl py-2.5 text-xs font-semibold transition-all ${
                        mode === "signin"
                          ? "bg-white text-[#090E1C] shadow-sm"
                          : "text-slate-500 hover:text-slate-800"
                      }`}
                    >
                      {isAr ? "تسجيل الدخول" : "Sign in"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMode("create");
                        setSubmittedNote(null);
                      }}
                      className={`rounded-xl py-2.5 text-xs font-semibold transition-all ${
                        mode === "create"
                          ? "bg-white text-[#090E1C] shadow-sm"
                          : "text-slate-500 hover:text-slate-800"
                      }`}
                    >
                      {isAr ? "إنشاء بطاقة" : "Create account"}
                    </button>
                  </div>

                  {/* Form */}
                  <form onSubmit={handleSubmit} className="space-y-3.5">
                    {mode === "create" && (
                      <div className="space-y-1">
                        <label className="block text-xs font-semibold text-slate-700">
                          {isAr ? "الاسم أو اللقب" : "Name"}
                        </label>
                        <input
                          type="text"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          placeholder={isAr ? "مثال: كاظم" : "e.g. Kazem"}
                          className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-[#090E1C] outline-none focus:border-blue-500 focus:bg-white transition-colors"
                        />
                      </div>
                    )}

                    <div className="space-y-1">
                      <label className="block text-xs font-semibold text-slate-700">
                        {isAr ? "البريد الإلكتروني" : "Email address"}
                      </label>
                      <div className="relative">
                        <Mail className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3.5" />
                        <input
                          type="email"
                          dir="ltr"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="you@adren.store"
                          className="w-full rounded-xl border border-blue-200 bg-slate-50/70 ps-10 pe-3.5 py-2.5 text-sm text-[#090E1C] outline-none focus:border-blue-600 focus:bg-white transition-colors"
                        />
                      </div>
                    </div>

                    {(mode === "create" || usePassword) && (
                      <div className="space-y-1">
                        <div className="flex items-center justify-between">
                          <label className="text-xs font-semibold text-slate-700">
                            {isAr ? "كلمة المرور" : "Password"}
                          </label>
                          {mode === "signin" && (
                            <button
                              type="button"
                              onClick={() =>
                                setSubmittedNote(
                                  isAr
                                    ? "تم إرسال رابط الاستعادة لبريدك"
                                    : "Recovery link sent to email"
                                )
                              }
                              className="text-[11px] font-medium text-blue-600 hover:underline"
                            >
                              {isAr ? "نسيت كلمة المرور؟" : "Forgot password?"}
                            </button>
                          )}
                        </div>
                        <div className="relative">
                          <Lock className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3.5" />
                          <input
                            type={showPassword ? "text" : "password"}
                            dir="ltr"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="••••••••"
                            className="w-full rounded-xl border border-slate-200 bg-slate-50/70 ps-10 pe-10 py-2.5 text-sm text-[#090E1C] outline-none focus:border-blue-600 focus:bg-white transition-colors"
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
                        {mode === "create" && (
                          <p className="text-[11px] text-slate-500">
                            {isAr
                              ? "8 أحرف على الأقل لحماية خزنتك."
                              : "At least 8 characters to secure your vault."}
                          </p>
                        )}
                      </div>
                    )}

                    {submittedNote && (
                      <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 flex items-center gap-2 text-xs font-medium text-emerald-800">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>{submittedNote}</span>
                      </div>
                    )}

                    <button
                      type="submit"
                      className="w-full rounded-xl bg-[#090E1C] hover:bg-[#131C36] text-white py-3 px-4 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all active:scale-[0.98] shadow-md"
                    >
                      {mode === "signin" && !usePassword ? (
                        <>
                          <KeyRound className="w-4 h-4 text-emerald-400" />
                          <span>
                            {isAr ? "أرسل لي رمز الدخول" : "Send me a code"}
                          </span>
                        </>
                      ) : (
                        <>
                          <ShieldCheck className="w-4 h-4 text-emerald-400" />
                          <span>
                            {mode === "create"
                              ? isAr
                                ? "إنشاء البطاقة والدخول"
                                : "Create Vault Pass"
                              : isAr
                              ? "تسجيل الدخول"
                              : "Sign in"}
                          </span>
                        </>
                      )}
                    </button>

                    {mode === "signin" && (
                      <button
                        type="button"
                        onClick={() => setUsePassword((prev) => !prev)}
                        className="w-full text-center text-xs font-medium text-slate-500 hover:text-blue-600 transition-colors pt-0.5"
                      >
                        {usePassword
                          ? isAr
                            ? "الدخول برمز سريع عبر البريد بدلاً من ذلك"
                            : "Use a 6-digit email code instead"
                          : isAr
                          ? "تسجيل الدخول بكلمة المرور بدلاً من ذلك"
                          : "Sign in with password instead"}
                      </button>
                    )}
                  </form>
                </div>

                {/* Notched Tear Line */}
                <div className="relative flex items-center">
                  <span className="w-5 h-5 rounded-full bg-[#0D6288] -ms-2.5 shrink-0" />
                  <div className="flex-1 border-t border-dashed border-slate-200 mx-1" />
                  <span className="w-5 h-5 rounded-full bg-[#0B6770] -me-2.5 shrink-0" />
                </div>

                {/* OAuth Stub */}
                <div className="px-6 sm:px-7 pt-4 pb-6 bg-slate-50/70 space-y-3">
                  <p className="text-center text-[11px] font-medium text-slate-400">
                    {isAr ? "أو المتابعة السريعة عبر" : "or continue with"}
                  </p>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => handleOAuth("Telegram")}
                      className="rounded-xl border border-slate-200 bg-white hover:bg-slate-50 py-2.5 px-3 text-xs font-semibold text-[#090E1C] inline-flex items-center justify-center gap-2 transition-colors"
                    >
                      <Send className="w-3.5 h-3.5 text-[#229ED9]" />
                      <span>Telegram</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOAuth("Google")}
                      className="rounded-xl border border-slate-200 bg-white hover:bg-slate-50 py-2.5 px-3 text-xs font-semibold text-[#090E1C] inline-flex items-center justify-center gap-2 transition-colors"
                    >
                      <span className="w-4 h-4 rounded-full bg-slate-100 border border-slate-200 text-[10px] font-bold flex items-center justify-center text-blue-600">
                        G
                      </span>
                      <span>Google</span>
                    </button>
                  </div>
                </div>
              </motion.div>
            </div>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
