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
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  User,
  Zap,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useStore } from "@/context/StoreContext";
import { AdrenLogo } from "@/components/AdrenLogo";
import { BRAND_SVG_PATHS } from "./brandPaths";
import { TactileMetallicCard } from "./TactileMetallicCard";
import { AnimatedPrice } from "./AnimatedNumber";

interface V4AuthOverlayProps {
  open: boolean;
  onClose: () => void;
  nextPath?: string;
}

export function V4AuthOverlay({
  open,
  onClose,
  nextPath = "/",
}: V4AuthOverlayProps) {
  const { lang, toggleLang, walletBalanceUsd, profile, refreshProfile, showToast } =
    useStore();
  const supabase = createClient();

  const [mode, setMode] = useState<"signin" | "create" | "forgot">("signin");
  const [showPassword, setShowPassword] = useState(false);
  const [fullName, setFullName] = useState("");
  const [telegramHandle, setTelegramHandle] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes("@")) {
      setFeedback({
        type: "error",
        text: isAr
          ? "يرجى إدخال بريد إلكتروني صالح."
          : "Please enter a valid email address.",
      });
      return;
    }

    setLoading(true);
    try {
      if (mode === "forgot") {
        const redirectTo = `${window.location.origin}/auth/callback?next=/auth/reset-password`;
        const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
          redirectTo,
        });
        if (error) throw error;
        setFeedback({
          type: "success",
          text: isAr
            ? "تم إرسال رابط استعادة كلمة المرور إلى بريدك الإلكتروني."
            : "Password reset link sent to your email.",
        });
      } else if (mode === "create") {
        if (password.length < 6) {
          setFeedback({
            type: "error",
            text: isAr
              ? "كلمة المرور يجب أن تكون 6 أحرف على الأقل."
              : "Password must be at least 6 characters.",
          });
          setLoading(false);
          return;
        }
        const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(
          nextPath
        )}`;
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            emailRedirectTo: redirectTo,
            data: {
              full_name: fullName.trim(),
              telegram_username: telegramHandle.trim(),
            },
          },
        });
        if (error) throw error;

        if (data.session) {
          await refreshProfile();
          showToast(isAr ? "تم إنشاء الحساب وتسجيل الدخول" : "Account created");
          onClose();
        } else {
          setFeedback({
            type: "success",
            text: isAr
              ? "تم إنشاء الحساب! تحقق من بريدك الإلكتروني لتأكيد التفعيل."
              : "Account created! Check your email inbox to confirm your address.",
          });
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });
        if (error) throw error;
        await refreshProfile();
        showToast(isAr ? "تم تسجيل الدخول بنجاح" : "Signed in successfully");
        onClose();
      }
    } catch (err) {
      const msg = (err as Error)?.message || "";
      setFeedback({
        type: "error",
        text: msg.includes("Invalid login credentials")
          ? isAr
            ? "بيانات الدخول غير صحيحة."
            : "Invalid email or password."
          : msg.includes("Email not confirmed")
          ? isAr
            ? "يرجى تأكيد بريدك الإلكتروني أولاً عبر الرسالة المرسلة إليك."
            : "Please verify your email address before signing in."
          : msg || (isAr ? "تعذّر إتمام الطلب." : "Authentication failed."),
      });
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setLoading(true);
    setFeedback(null);
    const safeNext = nextPath.startsWith("/") ? nextPath : "/";
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(
          safeNext
        )}`,
      },
    });
    if (error) {
      setLoading(false);
      setFeedback({ type: "error", text: error.message });
    }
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
        {/* Obsidian Black Showcase Side */}
        <div className="lg:col-span-6 relative p-5 sm:p-8 lg:p-12 flex flex-col justify-between gap-6 text-white bg-[#050507] overflow-hidden">
          <div
            className="adren-aura-breath absolute inset-0 pointer-events-none"
            style={{
              background:
                "radial-gradient(ellipse 80% 60% at 40% 25%, rgba(16,185,129,0.16), transparent 65%), radial-gradient(circle at 80% 88%, rgba(255,255,255,0.06), transparent 52%)",
            }}
          />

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

          <div className="relative z-10 max-w-md mx-auto lg:mx-0 w-full space-y-5 my-auto py-2">
            <div className="space-y-2">
              <div
                className={`inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-[11px] text-emerald-300 ${
                  isAr ? "font-medium" : "font-mono uppercase tracking-wider"
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>{isAr ? "خزنة أدرين السوداء" : "ADREN BLACK VAULT"}</span>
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
                  ? "حساب آمن وموثّق لإدارة رصيدك، سجل طلباتك، وكشف أكوادك الرقمية فوراً."
                  : "Secured customer vault for instant wallet orders, deposit receipts, and key reveals."}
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
                    <AdrenLogo variant="v4" size={28} />
                    <span
                      dir="ltr"
                      className="font-display text-xs font-bold tracking-tight text-white"
                    >
                      ADREN NOIR PASS
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-0.5 text-[10px] font-mono text-emerald-300">
                    <Zap className="w-3 h-3" />
                    VAULT
                  </span>
                </div>

                <div className="flex items-end justify-between gap-3">
                  <div>
                    <span className="block text-[10px] text-zinc-500">
                      {isAr ? "البريد" : "ACCOUNT"}
                    </span>
                    <span
                      dir="ltr"
                      className="font-mono text-xs sm:text-sm font-semibold text-white inline-block truncate max-w-[180px]"
                    >
                      {email.trim() || profile?.email || "vault@adren.store"}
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
                  <span dir="ltr">SUPABASE · TLS</span>
                  <span dir="ltr">ATOMIC LEDGER</span>
                </div>
              </div>
            </TactileMetallicCard>
          </div>

          <div className="relative z-10 hidden lg:flex items-center justify-between text-[11px] text-zinc-500 border-t border-white/[0.08] pt-4">
            <span>
              {isAr ? "تشفير جلسات آمن ومعتمد" : "Verified Encrypted Sessions"}
            </span>
            <span dir="ltr" className="font-mono">
              ADREN VAULT v1.0
            </span>
          </div>
        </div>

        {/* Crisp Pure White Auth Panel */}
        <div className="lg:col-span-6 bg-white text-[#09090B] rounded-t-3xl lg:rounded-none -mt-4 lg:mt-0 relative z-20 flex items-center justify-center p-6 sm:p-10">
          <div className="w-full max-w-md space-y-6">
            <div className="space-y-1">
              <h2 className="text-xl sm:text-2xl font-bold text-[#09090B]">
                {mode === "signin"
                  ? isAr
                    ? "تسجيل الدخول"
                    : "Sign in to ADREN"
                  : mode === "create"
                  ? isAr
                    ? "إنشاء حساب جديد"
                    : "Create Vault Account"
                  : isAr
                  ? "استعادة كلمة المرور"
                  : "Reset Password"}
              </h2>
              <p className="text-xs sm:text-sm text-zinc-500">
                {mode === "forgot"
                  ? isAr
                    ? "أدخل بريدك لإرسال رابط تعيين كلمة مرور جديدة."
                    : "Enter your email to receive a secure password reset link."
                  : isAr
                  ? "ادخل بالبريد وكلمة المرور أو بضغطة واحدة عبر Google."
                  : "Sign in using email credentials or one-tap Google OAuth."}
              </p>
            </div>

            {mode !== "forgot" && (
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
                        setFeedback(null);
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
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === "create" && (
                <>
                  <div className="space-y-1">
                    <label className="block text-xs font-semibold text-zinc-700">
                      {isAr ? "الاسم الكامل" : "Full Name"}
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-zinc-400 absolute top-1/2 -translate-y-1/2 start-3.5" />
                      <input
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder={isAr ? "مثال: أحمد الحسن" : "e.g. Ahmad Hasan"}
                        className="w-full rounded-xl border border-zinc-200 bg-zinc-50 ps-10 pe-3.5 py-2.5 text-sm text-[#09090B] outline-none focus:border-zinc-900 focus:bg-white transition-colors"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="block text-xs font-semibold text-zinc-700">
                      {isAr
                        ? "معرّف تيليجرام (اختياري)"
                        : "Telegram @Username (Optional)"}
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      value={telegramHandle}
                      onChange={(e) => setTelegramHandle(e.target.value)}
                      placeholder="@username"
                      className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-sm text-[#09090B] outline-none focus:border-zinc-900 focus:bg-white transition-colors"
                    />
                  </div>
                </>
              )}

              <div className="space-y-1">
                <label className="block text-xs font-semibold text-zinc-700">
                  {isAr ? "البريد الإلكتروني" : "Email Address"}
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-zinc-400 absolute top-1/2 -translate-y-1/2 start-3.5" />
                  <input
                    type="email"
                    required
                    dir="ltr"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-xl border border-zinc-200 bg-zinc-50 ps-10 pe-3.5 py-2.5 text-sm text-[#09090B] outline-none focus:border-zinc-900 focus:bg-white transition-colors"
                  />
                </div>
              </div>

              {mode !== "forgot" && (
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-semibold text-zinc-700">
                      {isAr ? "كلمة المرور" : "Password"}
                    </label>
                    {mode === "signin" && (
                      <button
                        type="button"
                        onClick={() => {
                          setMode("forgot");
                          setFeedback(null);
                        }}
                        className="text-[11px] font-medium text-zinc-500 hover:text-zinc-900"
                      >
                        {isAr ? "نسيت كلمة المرور؟" : "Forgot password?"}
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-zinc-400 absolute top-1/2 -translate-y-1/2 start-3.5" />
                    <input
                      type={showPassword ? "text" : "password"}
                      required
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

              {feedback && (
                <div
                  className={`rounded-xl border px-3.5 py-2.5 flex items-start gap-2 text-xs font-medium ${
                    feedback.type === "error"
                      ? "border-rose-200 bg-rose-50 text-rose-800"
                      : "border-emerald-200 bg-emerald-50 text-emerald-800"
                  }`}
                >
                  <CheckCircle2
                    className={`w-4 h-4 shrink-0 mt-0.5 ${
                      feedback.type === "error"
                        ? "text-rose-600"
                        : "text-emerald-600"
                    }`}
                  />
                  <span>{feedback.text}</span>
                </div>
              )}

              <motion.button
                type="submit"
                disabled={loading}
                whileTap={{ scale: 0.97 }}
                className="w-full rounded-xl bg-[#09090B] hover:bg-zinc-800 disabled:opacity-60 text-white py-3 px-4 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin text-emerald-400" />
                ) : (
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                )}
                <span>
                  {mode === "forgot"
                    ? isAr
                      ? "إرسال رابط الاستعادة"
                      : "Send Reset Link"
                    : mode === "create"
                    ? isAr
                      ? "إنشاء الحساب والمتابعة"
                      : "Create Account"
                    : isAr
                    ? "تسجيل الدخول الآمن"
                    : "Sign In Securely"}
                </span>
              </motion.button>

              {mode === "forgot" && (
                <button
                  type="button"
                  onClick={() => {
                    setMode("signin");
                    setFeedback(null);
                  }}
                  className="w-full text-center text-xs font-medium text-zinc-500 hover:text-zinc-900"
                >
                  {isAr ? "العودة لتسجيل الدخول" : "Back to Sign In"}
                </button>
              )}
            </form>

            {mode !== "forgot" && (
              <div className="pt-4 border-t border-zinc-100 space-y-3">
                <p className="text-center text-[11px] font-medium text-zinc-400">
                  {isAr ? "أو المتابعة السريعة عبر" : "Or continue instantly with"}
                </p>
                <motion.button
                  type="button"
                  disabled={loading}
                  whileTap={{ scale: 0.97 }}
                  onClick={handleGoogleSignIn}
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50 hover:bg-zinc-100 py-2.5 px-3 text-xs font-semibold text-[#09090B] inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="#4285F4">
                    <path d={BRAND_SVG_PATHS.google} />
                  </svg>
                  <span>
                    {isAr ? "المتابعة باستخدام Google" : "Continue with Google"}
                  </span>
                </motion.button>
              </div>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
