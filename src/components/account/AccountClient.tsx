"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  Check,
  Copy,
  Key,
  Loader2,
  Lock,
  LogOut,
  Plus,
  Server,
  Shield,
  ShieldCheck,
  Terminal,
  Trash2,
  User,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useStore } from "@/context/StoreContext";
import { getVipTierMeta } from "@/lib/pricing";
import {
  createApiKeyAction,
  revokeApiKeyAction,
  updateProfileAction,
} from "@/lib/actions/store";
import { StoreShell } from "@/components/layout/StoreShell";
import { AnimatedPrice } from "@/components/v4/AnimatedNumber";
import type { ApiKeyRecord } from "@/types/store";

export function AccountClient({
  apiKeys,
  hasVerifiedTotp,
}: {
  apiKeys: ApiKeyRecord[];
  hasVerifiedTotp: boolean;
}) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const {
    lang,
    profile,
    refreshProfile,
    signOut,
    showToast,
  } = useStore();

  const isAr = lang === "ar";
  const [fullName, setFullName] = useState(profile?.full_name || "");
  const [telegramUsername, setTelegramUsername] = useState(
    profile?.telegram_username || ""
  );
  const [savingProfile, setSavingProfile] = useState(false);

  const [newPassword, setNewPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);

  const [keyLabel, setKeyLabel] = useState("");
  const [creatingKey, setCreatingKey] = useState(false);
  const [revealedNewKey, setRevealedNewKey] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState(false);

  if (!profile) return null;

  const vipMeta = getVipTierMeta(profile.vip_tier, lang);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await updateProfileAction(
        { fullName, telegramUsername },
        lang
      );
      if (!res.ok) {
        showToast(res.error, "error");
        return;
      }
      await refreshProfile();
      showToast(isAr ? "تم تحديث بيانات الحساب" : "Profile updated");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      showToast(
        isAr
          ? "كلمة المرور يجب أن تكون 6 أحرف على الأقل."
          : "Password must be at least 6 characters.",
        "error"
      );
      return;
    }
    setSavingPassword(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) {
        showToast(error.message, "error");
        return;
      }
      setNewPassword("");
      showToast(isAr ? "تم تحديث كلمة المرور" : "Password updated cleanly");
    } finally {
      setSavingPassword(false);
    }
  };

  const handleCreateApiKey = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingKey(true);
    try {
      const res = await createApiKeyAction(keyLabel || "Production Key", lang);
      if (!res.ok) {
        showToast(res.error, "error");
        return;
      }
      setRevealedNewKey(res.rawKey);
      setKeyLabel("");
      router.refresh();
      showToast(
        isAr
          ? "تم إنشاء مفتاح API — انسخه الآن فلن يظهر مجدداً"
          : "API key created — copy it now, shown once only"
      );
    } finally {
      setCreatingKey(false);
    }
  };

  const handleRevokeKey = async (keyId: string) => {
    const res = await revokeApiKeyAction(keyId, lang);
    if (!res.ok) {
      showToast(res.error, "error");
      return;
    }
    router.refresh();
    showToast(isAr ? "تم تعطيل المفتاح" : "API key revoked");
  };

  const handleCopyNewKey = async () => {
    if (!revealedNewKey) return;
    try {
      await navigator.clipboard.writeText(revealedNewKey);
    } catch {
      // ignore
    }
    setCopiedKey(true);
    showToast(isAr ? "تم نسخ مفتاح API" : "API key copied");
    setTimeout(() => setCopiedKey(false), 1600);
  };

  return (
    <StoreShell>
      <div className="space-y-5">
        {/* Account Overview Header */}
        <div className="rounded-2xl border border-white/[0.09] bg-[#0B0B0F] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-12 h-12 rounded-2xl border border-emerald-500/30 bg-emerald-500/12 text-emerald-400 flex items-center justify-center font-bold text-base shrink-0">
              {(profile.full_name || profile.email).slice(0, 2).toUpperCase()}
            </div>
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-base font-bold text-white truncate">
                  {profile.full_name || profile.email}
                </h1>
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${vipMeta.badgeClass}`}
                >
                  <ShieldCheck className="w-3 h-3" />
                  {vipMeta.label} · {vipMeta.discountText}
                </span>
              </div>
              <p dir="ltr" className="text-xs font-mono text-zinc-400 truncate">
                {profile.email}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {profile.role === "admin" && (
              <Link
                href="/admin"
                className="rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#050507] px-3.5 py-2 text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
              >
                <Shield className="w-3.5 h-3.5" />
                <span>{isAr ? "لوحة الإدارة (/admin)" : "Admin Panel"}</span>
              </Link>
            )}
            <button
              type="button"
              onClick={signOut}
              className="rounded-xl border border-white/12 bg-white/[0.04] hover:bg-rose-500/15 hover:border-rose-500/30 hover:text-rose-300 px-3.5 py-2 text-xs font-semibold text-zinc-300 inline-flex items-center gap-1.5 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{isAr ? "تسجيل الخروج" : "Sign Out"}</span>
            </button>
          </div>
        </div>

        {/* Metrics Strip */}
        <div className="grid grid-cols-3 gap-3">
          <div className="rounded-2xl border border-white/[0.08] bg-[#0B0B0F] p-4">
            <span className="block text-[11px] text-zinc-400">
              {isAr ? "الرصيد الحالي" : "Balance"}
            </span>
            <AnimatedPrice
              usd={profile.balance_usd}
              className="font-display text-lg sm:text-xl font-bold text-emerald-400 mt-1 block"
            />
          </div>
          <div className="rounded-2xl border border-white/[0.08] bg-[#0B0B0F] p-4">
            <span className="block text-[11px] text-zinc-400">
              {isAr ? "إجمالي الإنفاق" : "Total Spent"}
            </span>
            <AnimatedPrice
              usd={profile.total_spent_usd}
              className="font-display text-lg sm:text-xl font-bold text-white mt-1 block"
            />
          </div>
          <div className="rounded-2xl border border-white/[0.08] bg-[#0B0B0F] p-4">
            <span className="block text-[11px] text-zinc-400">
              {isAr ? "عدد الطلبات" : "Orders"}
            </span>
            <span className="font-display text-lg sm:text-xl font-bold text-white mt-1 block tabular-nums">
              {profile.orders_count}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Profile Edit */}
          <form
            onSubmit={handleSaveProfile}
            className="rounded-2xl border border-white/[0.09] bg-[#0B0B0F] p-5 space-y-4"
          >
            <div className="flex items-center gap-2">
              <User className="w-4 h-4 text-emerald-400" />
              <h2 className="text-sm font-bold">
                {isAr ? "بيانات الحساب" : "Profile Settings"}
              </h2>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs text-zinc-400">
                {isAr ? "الاسم الكامل" : "Full Name"}
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#050507] px-3.5 py-2.5 text-sm text-white outline-none focus:border-emerald-500"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs text-zinc-400">
                {isAr ? "معرّف تيليجرام (اختياري)" : "Telegram @Username"}
              </label>
              <input
                type="text"
                dir="ltr"
                value={telegramUsername}
                onChange={(e) => setTelegramUsername(e.target.value)}
                placeholder="@username"
                className="w-full rounded-xl border border-white/10 bg-[#050507] px-3.5 py-2.5 text-sm font-mono text-white outline-none focus:border-emerald-500"
              />
            </div>

            <motion.button
              type="submit"
              disabled={savingProfile}
              whileTap={{ scale: 0.97 }}
              className="rounded-xl bg-white hover:bg-emerald-400 text-[#050507] px-4 py-2.5 text-xs font-bold inline-flex items-center gap-2 transition-colors disabled:opacity-50"
            >
              {savingProfile && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{isAr ? "حفظ التعديلات" : "Save Profile"}</span>
            </motion.button>
          </form>

          {/* Security & Password */}
          <div className="rounded-2xl border border-white/[0.09] bg-[#0B0B0F] p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Lock className="w-4 h-4 text-emerald-400" />
                <h2 className="text-sm font-bold">
                  {isAr ? "الأمان وكلمة المرور" : "Security & Password"}
                </h2>
              </div>
              {profile.role === "admin" && (
                <Link
                  href="/admin/security"
                  className={`text-[11px] font-semibold px-2.5 py-1 rounded-full border ${
                    hasVerifiedTotp
                      ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                      : "border-rose-500/30 bg-rose-500/10 text-rose-300"
                  }`}
                >
                  {hasVerifiedTotp
                    ? isAr
                      ? "2FA مفعّل"
                      : "2FA Active"
                    : isAr
                    ? "تفعيل 2FA للأدمن"
                    : "Enable Admin 2FA"}
                </Link>
              )}
            </div>

            <form onSubmit={handleUpdatePassword} className="space-y-3">
              <div className="space-y-1.5">
                <label className="block text-xs text-zinc-400">
                  {isAr ? "كلمة مرور جديدة" : "New Password"}
                </label>
                <input
                  type="password"
                  dir="ltr"
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-white/10 bg-[#050507] px-3.5 py-2.5 text-sm font-mono text-white outline-none focus:border-emerald-500"
                />
              </div>

              <motion.button
                type="submit"
                disabled={savingPassword}
                whileTap={{ scale: 0.97 }}
                className="rounded-xl border border-white/14 bg-white/[0.06] hover:bg-white/[0.12] text-white px-4 py-2.5 text-xs font-semibold inline-flex items-center gap-2 transition-colors disabled:opacity-50"
              >
                {savingPassword && (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                )}
                <span>{isAr ? "تحديث كلمة المرور" : "Update Password"}</span>
              </motion.button>
            </form>
          </div>
        </div>

        {/* Reseller REST API Keys & Docs */}
        <div className="rounded-2xl border border-white/[0.09] bg-[#0B0B0F] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm sm:text-base font-bold flex items-center gap-2">
                <Server className="w-4 h-4 text-emerald-400" />
                <span>
                  {isAr
                    ? "مفاتيح واجهة برمجة الموزّعين (Reseller API)"
                    : "Reseller Fulfillment API Keys"}
                </span>
              </h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                {isAr
                  ? "ربط فعلي لشراء المنتجات برمجياً من محفظتك عبر Bearer API."
                  : "Live REST API to submit atomic wallet orders from partner bots."}
              </p>
            </div>
          </div>

          <form onSubmit={handleCreateApiKey} className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={keyLabel}
              onChange={(e) => setKeyLabel(e.target.value)}
              placeholder={isAr ? "اسم المفتاح (مثال: Telegram Bot)" : "Key label (e.g. Store Bot)"}
              className="flex-1 rounded-xl border border-white/10 bg-[#050507] px-3.5 py-2.5 text-xs text-white outline-none focus:border-emerald-500"
            />
            <button
              type="submit"
              disabled={creatingKey}
              className="rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#050507] px-4 py-2.5 text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
            >
              {creatingKey ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Plus className="w-3.5 h-3.5" />
              )}
              <span>{isAr ? "توليد مفتاح جديد" : "Generate Secret Key"}</span>
            </button>
          </form>

          {revealedNewKey && (
            <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-4 space-y-2">
              <p className="text-xs font-semibold text-emerald-300">
                {isAr
                  ? "احفظ هذا المفتاح الآن — يظهر مرة واحدة فقط لأسباب أمنية:"
                  : "Copy this secret key now — it cannot be revealed again:"}
              </p>
              <div className="flex items-center justify-between gap-2 bg-[#050507] border border-white/10 rounded-lg px-3 py-2">
                <code dir="ltr" className="font-mono text-xs text-white break-all">
                  {revealedNewKey}
                </code>
                <button
                  type="button"
                  onClick={handleCopyNewKey}
                  className="rounded-lg border border-white/12 bg-white/[0.06] px-2.5 py-1 text-xs inline-flex items-center gap-1 shrink-0"
                >
                  {copiedKey ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{isAr ? "نسخ" : "Copy"}</span>
                </button>
              </div>
            </div>
          )}

          {apiKeys.length > 0 && (
            <div className="space-y-2">
              {apiKeys.map((k) => (
                <div
                  key={k.id}
                  className="rounded-xl border border-white/[0.08] bg-[#050507] px-3.5 py-2.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <Key className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      <span className="text-xs font-semibold text-white truncate">
                        {k.label}
                      </span>
                      <span
                        className={`text-[10px] px-1.5 py-0.5 rounded border ${
                          k.is_active
                            ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-400"
                            : "border-zinc-700 bg-zinc-900 text-zinc-500"
                        }`}
                      >
                        {k.is_active
                          ? isAr
                            ? "نشط"
                            : "Active"
                          : isAr
                          ? "معطّل"
                          : "Revoked"}
                      </span>
                    </div>
                    <p dir="ltr" className="text-[11px] font-mono text-zinc-400 mt-0.5">
                      {k.key_prefix}••••••••••••••••
                    </p>
                  </div>

                  {k.is_active && (
                    <button
                      type="button"
                      onClick={() => handleRevokeKey(k.id)}
                      className="p-2 rounded-lg text-zinc-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                      aria-label="Revoke API key"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}

          <div
            className="rounded-xl border border-white/[0.08] bg-[#050507] p-4 space-y-2"
            dir="ltr"
          >
            <div className="flex items-center gap-2 text-[11px] text-zinc-400 font-mono">
              <Terminal className="w-3.5 h-3.5 text-emerald-400" />
              <span>POST /api/v1/orders · GET /api/v1/products</span>
            </div>
            <pre className="text-[11px] font-mono text-zinc-300 overflow-x-auto leading-relaxed">
{`Authorization: Bearer adr_live_...
Content-Type: application/json

{
  "package_slug": "pubg-660",
  "quantity": 1,
  "target_inputs": { "player_id": "5148920341" },
  "idempotency_key": "bot_ord_1001"
}`}
            </pre>
          </div>
        </div>
      </div>
    </StoreShell>
  );
}
