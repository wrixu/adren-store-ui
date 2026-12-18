"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Lock, ShieldCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useStore } from "@/context/StoreContext";
import { StoreShell } from "@/components/layout/StoreShell";

export default function ResetPasswordPage() {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const { lang, showToast } = useStore();
  const isAr = lang === "ar";

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 6) {
      showToast(
        isAr
          ? "كلمة المرور يجب أن تكون 6 أحرف على الأقل."
          : "Password must be at least 6 characters.",
        "error"
      );
      return;
    }
    if (password !== confirm) {
      showToast(
        isAr ? "كلمتا المرور غير متطابقتين." : "Passwords do not match.",
        "error"
      );
      return;
    }

    setSaving(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) {
        showToast(error.message, "error");
        return;
      }
      showToast(
        isAr
          ? "تم تعيين كلمة المرور الجديدة بنجاح"
          : "New password saved successfully"
      );
      router.push("/account");
    } finally {
      setSaving(false);
    }
  };

  return (
    <StoreShell>
      <div className="max-w-md mx-auto py-8">
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-white/12 bg-[#0B0B0F] p-6 space-y-4"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-base font-bold">
                {isAr ? "تعيين كلمة مرور جديدة" : "Set New Password"}
              </h1>
              <p className="text-xs text-zinc-400">
                {isAr
                  ? "أدخل كلمة مرور قوية لحسابك في متجر أدرين."
                  : "Enter a strong password for your ADREN Vault."}
              </p>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs text-zinc-300 block">
              {isAr ? "كلمة المرور الجديدة" : "New Password"}
            </label>
            <input
              type="password"
              required
              dir="ltr"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#050507] px-3.5 py-2.5 text-sm font-mono text-white outline-none focus:border-emerald-500"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs text-zinc-300 block">
              {isAr ? "تأكيد كلمة المرور" : "Confirm Password"}
            </label>
            <input
              type="password"
              required
              dir="ltr"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#050507] px-3.5 py-2.5 text-sm font-mono text-white outline-none focus:border-emerald-500"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#050507] py-3 text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
          >
            {saving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <ShieldCheck className="w-4 h-4" />
            )}
            <span>{isAr ? "حفظ كلمة المرور" : "Save Password"}</span>
          </button>
        </form>
      </div>
    </StoreShell>
  );
}
