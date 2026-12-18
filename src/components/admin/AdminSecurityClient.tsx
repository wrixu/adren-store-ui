"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2, KeyRound, Loader2, ShieldAlert, ShieldCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useStore } from "@/context/StoreContext";
import { StoreShell } from "@/components/layout/StoreShell";

export function AdminSecurityClient({
  hasVerifiedTotp,
  verifiedFactorId,
  currentAal,
}: {
  hasVerifiedTotp: boolean;
  verifiedFactorId: string | null;
  currentAal: "aal1" | "aal2";
}) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const { lang, showToast } = useStore();
  const isAr = lang === "ar";

  const [enrolling, setEnrolling] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [factorId, setFactorId] = useState<string>(verifiedFactorId || "");
  const [qrSvgUrl, setQrSvgUrl] = useState<string | null>(null);
  const [manualSecret, setManualSecret] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleStartEnroll = async () => {
    setErrorMsg(null);
    setEnrolling(true);
    try {
      // Remove any leftover unverified TOTP factors so enroll never hits name conflicts
      const { data: factorsData } = await supabase.auth.mfa.listFactors();
      for (const f of factorsData?.all ?? []) {
        if (f.factor_type === "totp" && f.status !== "verified") {
          await supabase.auth.mfa.unenroll({ factorId: f.id });
        }
      }

      const { data, error } = await supabase.auth.mfa.enroll({
        factorType: "totp",
        friendlyName: "ADREN Admin Authenticator",
      });
      if (error || !data) {
        setErrorMsg(error?.message || "Failed to start 2FA enrollment");
        return;
      }
      setFactorId(data.id);
      setQrSvgUrl(data.totp.qr_code);
      setManualSecret(data.totp.secret);
    } finally {
      setEnrolling(false);
    }
  };

  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const cleanCode = code.replace(/\s+/g, "");
    if (cleanCode.length !== 6 || !factorId) {
      setErrorMsg(
        isAr ? "يرجى إدخال رمز مؤلف من 6 أرقام." : "Enter the 6-digit TOTP code."
      );
      return;
    }

    setVerifying(true);
    try {
      const { error } = await supabase.auth.mfa.challengeAndVerify({
        factorId,
        code: cleanCode,
      });
      if (error) {
        setErrorMsg(
          isAr ? "الرمز غير صحيح أو منتهي الصلاحية." : error.message
        );
        return;
      }
      showToast(
        isAr ? "تم توثيق الجلسة الثنائية بنجاح" : "2FA Verified — Admin unlocked"
      );
      router.push("/admin");
      router.refresh();
    } finally {
      setVerifying(false);
    }
  };

  return (
    <StoreShell>
      <div className="max-w-lg mx-auto py-6 space-y-5">
        <div className="rounded-2xl border border-white/12 bg-[#0B0B0F] p-6 space-y-5">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-white">
                {isAr
                  ? "حماية لوحة الإدارة — التحقق الثنائي 2FA"
                  : "Admin Security Gate (TOTP 2FA)"}
              </h1>
              <p className="text-xs text-zinc-400 mt-0.5 leading-relaxed">
                {isAr
                  ? "يتطلب الوصول إلى /admin وتنفيذ العمليات المالية والموافقات جلسة موثّقة بالتحقق الثنائي."
                  : "Accessing /admin and executing financial approvals requires an AAL2 verified authenticator session."}
              </p>
            </div>
          </div>

          {currentAal === "aal2" && hasVerifiedTotp ? (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-emerald-300">
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  {isAr
                    ? "جلستك موثقة حالياً بمستوى AAL2"
                    : "Your session is currently AAL2 verified"}
                </span>
              </div>
              <button
                type="button"
                onClick={() => router.push("/admin")}
                className="w-full rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#050507] py-2.5 text-xs font-bold inline-flex items-center justify-center gap-2"
              >
                <span>{isAr ? "الدخول إلى لوحة الإدارة" : "Enter Admin Dashboard"}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          ) : hasVerifiedTotp ? (
            <form onSubmit={handleVerifyCode} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-zinc-300 block">
                  {isAr
                    ? "أدخل الرمز المكون من 6 أرقام من تطبيق المصادقة (Google Authenticator / Authy)"
                    : "Enter 6-digit code from your Authenticator App"}
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-zinc-500 absolute top-1/2 -translate-y-1/2 start-3.5" />
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    dir="ltr"
                    required
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    placeholder="123456"
                    className="w-full rounded-xl border border-white/12 bg-[#050507] ps-10 pe-4 py-3 text-base font-mono tracking-[0.35em] text-white outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              {errorMsg && (
                <p className="text-xs text-rose-400 flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4 shrink-0" />
                  <span>{errorMsg}</span>
                </p>
              )}

              <button
                type="submit"
                disabled={verifying}
                className="w-full rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#050507] py-3 text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
              >
                {verifying && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{isAr ? "تحقق وافتح لوحة الإدارة" : "Verify & Unlock /admin"}</span>
              </button>
            </form>
          ) : (
            <div className="space-y-4">
              {!qrSvgUrl ? (
                <button
                  type="button"
                  disabled={enrolling}
                  onClick={handleStartEnroll}
                  className="w-full rounded-xl bg-white hover:bg-emerald-400 text-[#050507] py-3 text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
                >
                  {enrolling && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>
                    {isAr
                      ? "تجهيز رمز التفعيل (QR Code)"
                      : "Generate 2FA Setup QR Code"}
                  </span>
                </button>
              ) : (
                <form onSubmit={handleVerifyCode} className="space-y-4">
                  <div className="rounded-2xl border border-white/10 bg-[#050507] p-4 flex flex-col items-center gap-3 text-center">
                    <p className="text-xs text-zinc-300">
                      {isAr
                        ? "امسح رمز QR بتطبيق Google Authenticator أو أدخل المفتاح يدوياً:"
                        : "Scan this QR code in Google Authenticator or enter the key manually:"}
                    </p>
                    <div className="rounded-xl bg-white p-2.5">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={qrSvgUrl}
                        alt="TOTP QR Code"
                        width={176}
                        height={176}
                      />
                    </div>
                    {manualSecret && (
                      <code
                        dir="ltr"
                        className="font-mono text-[11px] bg-[#0B0B0F] border border-white/10 rounded-lg px-3 py-1.5 text-emerald-300 select-all"
                      >
                        {manualSecret}
                      </code>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-zinc-300 block">
                      {isAr
                        ? "أدخل رمز التأكيد (6 أرقام)"
                        : "Enter 6-digit verification code"}
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      dir="ltr"
                      required
                      value={code}
                      onChange={(e) => setCode(e.target.value)}
                      placeholder="123456"
                      className="w-full rounded-xl border border-white/12 bg-[#050507] px-4 py-3 text-base font-mono tracking-[0.35em] text-center text-white outline-none focus:border-emerald-500"
                    />
                  </div>

                  {errorMsg && (
                    <p className="text-xs text-rose-400 flex items-center gap-1.5">
                      <ShieldAlert className="w-4 h-4 shrink-0" />
                      <span>{errorMsg}</span>
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={verifying}
                    className="w-full rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#050507] py-3 text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
                  >
                    {verifying && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>
                      {isAr
                        ? "تأكيد وتفعيل الحماية الثنائية"
                        : "Activate 2FA & Enter /admin"}
                    </span>
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </StoreShell>
  );
}
