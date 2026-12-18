"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, CheckCircle2, KeyRound, Loader2, ShieldAlert, ShieldCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useStore } from "@/context/StoreContext";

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
    <div className="min-h-dvh bg-[#0B0F17] text-[#E5EDF7] px-4 py-10 flex items-center justify-center">
      <div className="w-full max-w-lg space-y-5">
        <div className="rounded-2xl border border-[#243044] bg-[#111827] p-6 space-y-5 shadow-2xl">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-[#E5EDF7]">
                {isAr
                  ? "حماية لوحة الإدارة — التحقق الثنائي 2FA"
                  : "Admin Security Gate (TOTP 2FA)"}
              </h1>
              <p className="text-[13px] text-[#94A3B8] mt-1 leading-relaxed">
                {isAr
                  ? "يتطلب الوصول إلى /admin وتنفيذ العمليات المالية والموافقات جلسة موثّقة بالتحقق الثنائي."
                  : "Accessing /admin and executing financial approvals requires an AAL2 verified authenticator session."}
              </p>
            </div>
          </div>

          {currentAal === "aal2" && hasVerifiedTotp ? (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/12 p-4 space-y-3">
              <div className="flex items-center gap-2 text-[13px] font-semibold text-emerald-300">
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
                className="w-full rounded-xl bg-emerald-500 hover:bg-emerald-600 text-[#052E16] py-2.5 text-[13px] font-bold inline-flex items-center justify-center gap-2 transition-colors"
              >
                <span>{isAr ? "الدخول إلى لوحة الإدارة" : "Enter Admin Dashboard"}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          ) : hasVerifiedTotp ? (
            <form onSubmit={handleVerifyCode} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-[13px] font-medium text-[#E5EDF7] block">
                  {isAr
                    ? "أدخل الرمز المكون من 6 أرقام من تطبيق المصادقة (Google Authenticator / Authy)"
                    : "Enter 6-digit code from your Authenticator App"}
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-[#64748B] absolute top-1/2 -translate-y-1/2 start-3.5" />
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    dir="ltr"
                    required
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    placeholder="123456"
                    className="w-full rounded-xl border border-[#243044] bg-[#182234] ps-10 pe-4 py-3 text-base font-mono tracking-[0.35em] text-[#E5EDF7] outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              {errorMsg && (
                <p className="text-[13px] text-rose-400 flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4 shrink-0" />
                  <span>{errorMsg}</span>
                </p>
              )}

              <button
                type="submit"
                disabled={verifying}
                className="w-full rounded-xl bg-emerald-500 hover:bg-emerald-600 text-[#052E16] py-3 text-[13px] sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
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
                  className="w-full rounded-xl bg-emerald-500 hover:bg-emerald-600 text-[#052E16] py-3 text-[13px] sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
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
                  <div className="rounded-2xl border border-[#243044] bg-[#182234] p-4 flex flex-col items-center gap-3 text-center">
                    <p className="text-[13px] text-[#E5EDF7]">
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
                        className="font-mono text-[12px] bg-[#111827] border border-[#243044] rounded-lg px-3 py-1.5 text-emerald-300 select-all"
                      >
                        {manualSecret}
                      </code>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[13px] font-medium text-[#E5EDF7] block">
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
                      className="w-full rounded-xl border border-[#243044] bg-[#182234] px-4 py-3 text-base font-mono tracking-[0.35em] text-center text-[#E5EDF7] outline-none focus:border-emerald-500"
                    />
                  </div>

                  {errorMsg && (
                    <p className="text-[13px] text-rose-400 flex items-center gap-1.5">
                      <ShieldAlert className="w-4 h-4 shrink-0" />
                      <span>{errorMsg}</span>
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={verifying}
                    className="w-full rounded-xl bg-emerald-500 hover:bg-emerald-600 text-[#052E16] py-3 text-[13px] sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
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

          <div className="pt-2 border-t border-[#243044] flex justify-end">
            <Link
              href="/"
              className="text-[13px] text-[#94A3B8] hover:text-[#E5EDF7] inline-flex items-center gap-1 transition-colors"
            >
              <span>{isAr ? "العودة للمتجر" : "Back to Store"}</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
