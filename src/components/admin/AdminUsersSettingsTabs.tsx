"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Ban,
  Headphones,
  Key,
  Loader2,
  Save,
  Search,
  Settings,
  Trash2,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import {
  adminReplyTicketAction,
  adminRevokeUserApiKeyAction,
  adminUpdateStoreSettingsAction,
  adminUpdateUserProfileAction,
} from "@/lib/actions/admin";
import type { AdminUserItem } from "@/lib/data/admin";
import type {
  StoreSettings,
  SupportMessageRecord,
  SupportTicketRecord,
  VipTier,
} from "@/types/store";

export function AdminUsersSupportTab({
  users,
  tickets,
  messagesByTicket,
  emailById,
}: {
  users: AdminUserItem[];
  tickets: SupportTicketRecord[];
  messagesByTicket: Record<string, SupportMessageRecord[]>;
  emailById: Record<string, string>;
}) {
  const router = useRouter();
  const { lang, showToast } = useStore();
  const isAr = lang === "ar";

  const [query, setQuery] = useState("");
  const [userDrafts, setUserDrafts] = useState<
    Record<string, { vipTier: VipTier; discount: number; isBanned: boolean }>
  >(() =>
    Object.fromEntries(
      users.map((u) => [
        u.id,
        {
          vipTier: u.vip_tier,
          discount: u.vip_discount_percent,
          isBanned: u.is_banned,
        },
      ])
    )
  );
  const [savingUserId, setSavingUserId] = useState<string | null>(null);

  const [ticketReplies, setTicketReplies] = useState<Record<string, string>>({});
  const [busyTicketId, setBusyTicketId] = useState<string | null>(null);

  const filteredUsers = users.filter((u) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      u.email.toLowerCase().includes(q) ||
      u.full_name.toLowerCase().includes(q) ||
      u.telegram_username.toLowerCase().includes(q)
    );
  });

  const handleSaveUser = async (userId: string) => {
    const draft = userDrafts[userId];
    if (!draft) return;
    setSavingUserId(userId);
    try {
      const res = await adminUpdateUserProfileAction(
        userId,
        {
          vipTier: draft.vipTier,
          vipDiscountPercent: draft.discount,
          isBanned: draft.isBanned,
        },
        lang
      );
      if (!res.ok) {
        showToast(res.error, "error");
        return;
      }
      router.refresh();
      showToast(isAr ? "تم تحديث حساب المستخدم" : "User updated");
    } finally {
      setSavingUserId(null);
    }
  };

  const handleTicketReply = async (
    ticketId: string,
    status: "answered" | "closed"
  ) => {
    setBusyTicketId(ticketId);
    try {
      const res = await adminReplyTicketAction(
        ticketId,
        ticketReplies[ticketId] || "",
        status,
        lang
      );
      if (!res.ok) {
        showToast(res.error, "error");
        return;
      }
      setTicketReplies((prev) => ({ ...prev, [ticketId]: "" }));
      router.refresh();
      showToast(isAr ? "تم الرد على التذكرة" : "Ticket updated");
    } finally {
      setBusyTicketId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Users & VIP Tiers & Reseller API Keys */}
      <div className="rounded-2xl border border-white/[0.09] bg-[#0B0B0F] p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="text-sm font-bold">
            {isAr ? "العملاء، فئات VIP ومفاتيح API" : "Users, VIP Tiers & API Keys"} ({users.length})
          </h3>
          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-zinc-500 absolute top-1/2 -translate-y-1/2 start-3" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={isAr ? "بحث بالبريد أو الاسم..." : "Search email or handle..."}
              className="w-full rounded-xl border border-white/10 bg-[#050507] ps-9 pe-3 py-2 text-xs text-white"
            />
          </div>
        </div>

        <div className="space-y-2.5 max-h-[520px] overflow-y-auto">
          {filteredUsers.map((u) => {
            const draft = userDrafts[u.id] || {
              vipTier: u.vip_tier,
              discount: u.vip_discount_percent,
              isBanned: u.is_banned,
            };
            return (
              <div
                key={u.id}
                className="rounded-xl border border-white/[0.08] bg-[#050507] p-3.5 space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold text-white" dir="ltr">
                      {u.email}{" "}
                      {u.role === "admin" && (
                        <span className="text-emerald-400">[ADMIN]</span>
                      )}
                    </p>
                    <p className="text-[11px] text-zinc-400 tabular-nums">
                      {u.full_name || "—"} · Bal: ${u.balance_usd.toFixed(2)} · Spent: $
                      {u.total_spent_usd.toFixed(2)} · Orders: {u.orders_count}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={draft.vipTier}
                      onChange={(e) =>
                        setUserDrafts((prev) => ({
                          ...prev,
                          [u.id]: { ...draft, vipTier: e.target.value as VipTier },
                        }))
                      }
                      className="rounded-lg border border-white/12 bg-[#0B0B0F] px-2.5 py-1.5 text-xs text-white"
                    >
                      <option value="standard">Standard (0%)</option>
                      <option value="silver">Silver (2%)</option>
                      <option value="emerald_noir">Emerald Noir (5%)</option>
                    </select>

                    <input
                      type="number"
                      min="0"
                      max="50"
                      step="0.5"
                      dir="ltr"
                      value={draft.discount}
                      onChange={(e) =>
                        setUserDrafts((prev) => ({
                          ...prev,
                          [u.id]: { ...draft, discount: Number(e.target.value) },
                        }))
                      }
                      className="w-16 rounded-lg border border-white/12 bg-[#0B0B0F] px-2 py-1.5 text-xs font-mono text-white"
                      title="Custom VIP %"
                    />

                    <label className="inline-flex items-center gap-1 text-xs text-rose-300">
                      <input
                        type="checkbox"
                        checked={draft.isBanned}
                        onChange={(e) =>
                          setUserDrafts((prev) => ({
                            ...prev,
                            [u.id]: { ...draft, isBanned: e.target.checked },
                          }))
                        }
                      />
                      <Ban className="w-3 h-3" />
                      <span>{isAr ? "حظر" : "Ban"}</span>
                    </label>

                    <button
                      type="button"
                      disabled={savingUserId === u.id}
                      onClick={() => handleSaveUser(u.id)}
                      className="rounded-lg bg-white hover:bg-emerald-400 text-[#050507] px-3 py-1.5 text-xs font-bold"
                    >
                      {savingUserId === u.id ? "..." : isAr ? "حفظ" : "Save"}
                    </button>
                  </div>
                </div>

                {u.api_keys.filter((k) => k.is_active).length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1 border-t border-white/[0.06]">
                    {u.api_keys
                      .filter((k) => k.is_active)
                      .map((k) => (
                        <span
                          key={k.id}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#0B0B0F] px-2.5 py-1 text-[10px] font-mono text-zinc-300"
                        >
                          <Key className="w-3 h-3 text-emerald-400" />
                          <span>{k.key_prefix}...</span>
                          <button
                            type="button"
                            onClick={async () => {
                              await adminRevokeUserApiKeyAction(k.id, lang);
                              router.refresh();
                            }}
                            className="text-rose-400 hover:text-rose-300"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Support Tickets */}
      <div className="rounded-2xl border border-white/[0.09] bg-[#0B0B0F] p-5 space-y-4">
        <h3 className="text-sm font-bold flex items-center gap-2">
          <Headphones className="w-4 h-4 text-emerald-400" />
          <span>{isAr ? "تذاكر الدعم الفني" : "Customer Support Tickets"} ({tickets.length})</span>
        </h3>

        <div className="space-y-3">
          {tickets.map((t) => {
            const msgs = messagesByTicket[t.id] ?? [];
            return (
              <div
                key={t.id}
                className="rounded-xl border border-white/[0.08] bg-[#050507] p-4 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span dir="ltr" className="font-mono text-[11px] text-zinc-400">
                      #{t.ticket_code} · {emailById[t.user_id] || t.user_id}
                    </span>
                    <h4 className="text-xs sm:text-sm font-bold text-white">
                      {t.subject}
                    </h4>
                  </div>
                  <span className="rounded-full border border-white/12 px-2 py-0.5 text-[10px]">
                    {t.status}
                  </span>
                </div>

                <div className="space-y-1.5 max-h-40 overflow-y-auto">
                  {msgs.map((m) => (
                    <div
                      key={m.id}
                      className={`rounded-lg px-3 py-2 text-xs ${
                        m.sender_role === "admin"
                          ? "bg-emerald-500/12 text-emerald-200 border border-emerald-500/20"
                          : "bg-[#0B0B0F] text-zinc-300 border border-white/[0.06]"
                      }`}
                    >
                      <strong className="me-1.5">
                        {m.sender_role === "admin" ? "Admin:" : "User:"}
                      </strong>
                      {m.message}
                    </div>
                  ))}
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={ticketReplies[t.id] || ""}
                    onChange={(e) =>
                      setTicketReplies((prev) => ({
                        ...prev,
                        [t.id]: e.target.value,
                      }))
                    }
                    placeholder={isAr ? "اكتب رد الدعم للعميل..." : "Reply to customer..."}
                    className="flex-1 rounded-xl border border-white/10 bg-[#0B0B0F] px-3 py-2 text-xs text-white"
                  />
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      disabled={busyTicketId === t.id}
                      onClick={() => handleTicketReply(t.id, "answered")}
                      className="rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#050507] px-3 py-2 text-xs font-bold"
                    >
                      {isAr ? "إرسال الرد" : "Reply"}
                    </button>
                    <button
                      type="button"
                      disabled={busyTicketId === t.id}
                      onClick={() => handleTicketReply(t.id, "closed")}
                      className="rounded-xl border border-white/12 px-3 py-2 text-xs text-zinc-300"
                    >
                      {isAr ? "إغلاق" : "Close"}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function AdminSettingsTab({ settings }: { settings: StoreSettings }) {
  const router = useRouter();
  const { lang, showToast } = useStore();
  const isAr = lang === "ar";

  const [form, setForm] = useState({
    usdToSypRate: String(settings.usd_to_syp_rate),
    heroTitleAr: settings.hero_banner_title_ar,
    heroTitleEn: settings.hero_banner_title_en,
    heroSubtitleAr: settings.hero_banner_subtitle_ar,
    heroSubtitleEn: settings.hero_banner_subtitle_en,
    promoBannerEnabled: settings.promo_banner_enabled,
    promoBannerTextAr: settings.promo_banner_text_ar,
    promoBannerTextEn: settings.promo_banner_text_en,
    liveTickerEnabled: settings.live_ticker_enabled,
    telegramSupportUrl: settings.telegram_support_url,
    whatsappSupportNumber: settings.whatsapp_support_number,
    termsAr: settings.terms_content_ar,
    termsEn: settings.terms_content_en,
    refundAr: settings.refund_policy_ar,
    refundEn: settings.refund_policy_en,
    faqJson: JSON.stringify(settings.faq_content || [], null, 2),
  });
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    let parsedFaq = [];
    try {
      parsedFaq = JSON.parse(form.faqJson || "[]");
      if (!Array.isArray(parsedFaq)) throw new Error("FAQ must be array");
    } catch {
      showToast(isAr ? "صيغة JSON للأسئلة غير صالحة." : "Invalid FAQ JSON.", "error");
      return;
    }

    setSaving(true);
    try {
      const res = await adminUpdateStoreSettingsAction(
        {
          usdToSypRate: Number(form.usdToSypRate),
          heroTitleAr: form.heroTitleAr,
          heroTitleEn: form.heroTitleEn,
          heroSubtitleAr: form.heroSubtitleAr,
          heroSubtitleEn: form.heroSubtitleEn,
          promoBannerEnabled: form.promoBannerEnabled,
          promoBannerTextAr: form.promoBannerTextAr,
          promoBannerTextEn: form.promoBannerTextEn,
          liveTickerEnabled: form.liveTickerEnabled,
          telegramSupportUrl: form.telegramSupportUrl,
          whatsappSupportNumber: form.whatsappSupportNumber,
          termsAr: form.termsAr,
          termsEn: form.termsEn,
          refundAr: form.refundAr,
          refundEn: form.refundEn,
          faqContent: parsedFaq,
        },
        lang
      );
      if (!res.ok) {
        showToast(res.error, "error");
        return;
      }
      router.refresh();
      showToast(isAr ? "تم حفظ إعدادات المتجر" : "Store settings saved");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSave}
      className="rounded-2xl border border-white/[0.09] bg-[#0B0B0F] p-5 space-y-4"
    >
      <div className="flex items-center gap-2">
        <Settings className="w-4 h-4 text-emerald-400" />
        <h2 className="text-sm font-bold">
          {isAr ? "إعدادات المتجر، البانرات، الدعم والسياسات" : "Storefront Settings & Legal"}
        </h2>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="text-xs text-zinc-400 block mb-1">
            {isAr ? "رابط تيليجرام الدعم" : "Telegram Support URL"}
          </label>
          <input
            type="text"
            dir="ltr"
            value={form.telegramSupportUrl}
            onChange={(e) =>
              setForm((p) => ({ ...p, telegramSupportUrl: e.target.value }))
            }
            placeholder="https://t.me/adren_support"
            className="w-full rounded-xl border border-white/10 bg-[#050507] px-3 py-2 text-xs font-mono text-white"
          />
        </div>
        <div>
          <label className="text-xs text-zinc-400 block mb-1">
            {isAr ? "رقم واتساب الدعم (مع الرمز الدولي)" : "WhatsApp Support Number"}
          </label>
          <input
            type="text"
            dir="ltr"
            value={form.whatsappSupportNumber}
            onChange={(e) =>
              setForm((p) => ({ ...p, whatsappSupportNumber: e.target.value }))
            }
            placeholder="+9639xxxxxxxx"
            className="w-full rounded-xl border border-white/10 bg-[#050507] px-3 py-2 text-xs font-mono text-white"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-4 text-xs text-zinc-300">
        <label className="inline-flex items-center gap-2">
          <input
            type="checkbox"
            checked={form.liveTickerEnabled}
            onChange={(e) =>
              setForm((p) => ({ ...p, liveTickerEnabled: e.target.checked }))
            }
          />
          <span>{isAr ? "تفعيل شريط الطلبات المباشر (Live Ticker)" : "Enable Live Ticker"}</span>
        </label>
        <label className="inline-flex items-center gap-2">
          <input
            type="checkbox"
            checked={form.promoBannerEnabled}
            onChange={(e) =>
              setForm((p) => ({ ...p, promoBannerEnabled: e.target.checked }))
            }
          />
          <span>{isAr ? "إظهار شريط الإعلان العلوي" : "Enable Top Promo Strip"}</span>
        </label>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <input
          type="text"
          value={form.promoBannerTextAr}
          onChange={(e) =>
            setForm((p) => ({ ...p, promoBannerTextAr: e.target.value }))
          }
          placeholder={isAr ? "نص الإعلان بالعربية" : "Promo Strip AR"}
          className="rounded-xl border border-white/10 bg-[#050507] px-3 py-2 text-xs text-white"
        />
        <input
          type="text"
          dir="ltr"
          value={form.promoBannerTextEn}
          onChange={(e) =>
            setForm((p) => ({ ...p, promoBannerTextEn: e.target.value }))
          }
          placeholder="Promo Strip EN"
          className="rounded-xl border border-white/10 bg-[#050507] px-3 py-2 text-xs text-white"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <input
          type="text"
          value={form.heroTitleAr}
          onChange={(e) => setForm((p) => ({ ...p, heroTitleAr: e.target.value }))}
          placeholder="Hero Title AR"
          className="rounded-xl border border-white/10 bg-[#050507] px-3 py-2 text-xs text-white"
        />
        <input
          type="text"
          dir="ltr"
          value={form.heroTitleEn}
          onChange={(e) => setForm((p) => ({ ...p, heroTitleEn: e.target.value }))}
          placeholder="Hero Title EN"
          className="rounded-xl border border-white/10 bg-[#050507] px-3 py-2 text-xs text-white"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <textarea
          rows={3}
          value={form.termsAr}
          onChange={(e) => setForm((p) => ({ ...p, termsAr: e.target.value }))}
          placeholder="الشروط والأحكام بالعربية"
          className="rounded-xl border border-white/10 bg-[#050507] p-3 text-xs text-white"
        />
        <textarea
          rows={3}
          dir="ltr"
          value={form.termsEn}
          onChange={(e) => setForm((p) => ({ ...p, termsEn: e.target.value }))}
          placeholder="Terms EN"
          className="rounded-xl border border-white/10 bg-[#050507] p-3 text-xs text-white"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <textarea
          rows={3}
          value={form.refundAr}
          onChange={(e) => setForm((p) => ({ ...p, refundAr: e.target.value }))}
          placeholder="سياسة الاسترجاع بالعربية"
          className="rounded-xl border border-white/10 bg-[#050507] p-3 text-xs text-white"
        />
        <textarea
          rows={3}
          dir="ltr"
          value={form.refundEn}
          onChange={(e) => setForm((p) => ({ ...p, refundEn: e.target.value }))}
          placeholder="Refund Policy EN"
          className="rounded-xl border border-white/10 bg-[#050507] p-3 text-xs text-white"
        />
      </div>

      <div>
        <label className="text-xs text-zinc-400 block mb-1">
          FAQ JSON (array of q_ar, q_en, a_ar, a_en)
        </label>
        <textarea
          rows={4}
          dir="ltr"
          value={form.faqJson}
          onChange={(e) => setForm((p) => ({ ...p, faqJson: e.target.value }))}
          className="w-full rounded-xl border border-white/10 bg-[#050507] p-3 text-[11px] font-mono text-zinc-200"
        />
      </div>

      <button
        type="submit"
        disabled={saving}
        className="rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#050507] px-5 py-2.5 text-xs font-bold inline-flex items-center gap-2 transition-colors disabled:opacity-50"
      >
        {saving ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : (
          <Save className="w-4 h-4" />
        )}
        <span>{isAr ? "حفظ جميع الإعدادات" : "Save All Settings"}</span>
      </button>
    </form>
  );
}
