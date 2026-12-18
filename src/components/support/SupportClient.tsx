"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  CheckCircle2,
  Clock,
  Headphones,
  Loader2,
  MessageCircle,
  Send,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import {
  createSupportTicketAction,
  replySupportTicketAction,
} from "@/lib/actions/store";
import { StoreShell } from "@/components/layout/StoreShell";
import type { SupportMessageRecord, SupportTicketRecord } from "@/types/store";

export function SupportClient({
  tickets,
  messagesByTicket,
  ordersForSelect,
  defaultOrderId,
}: {
  tickets: SupportTicketRecord[];
  messagesByTicket: Record<string, SupportMessageRecord[]>;
  ordersForSelect: { id: string; order_number: string; product_name_ar: string; product_name_en: string }[];
  defaultOrderId: string;
}) {
  const router = useRouter();
  const { lang, settings, showToast } = useStore();
  const isAr = lang === "ar";

  const [subject, setSubject] = useState("");
  const [category, setCategory] = useState<
    "general" | "order_issue" | "deposit_issue" | "api_reseller"
  >(defaultOrderId ? "order_issue" : "general");
  const [orderId, setOrderId] = useState(defaultOrderId);
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [sendingReplyId, setSendingReplyId] = useState<string | null>(null);

  const whatsappClean = settings.whatsapp_support_number.replace(/[^\d]/g, "");

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await createSupportTicketAction(
        {
          subject,
          category,
          orderId: orderId || null,
          message,
        },
        lang
      );
      if (!res.ok) {
        showToast(res.error, "error");
        return;
      }
      setSubject("");
      setMessage("");
      router.refresh();
      showToast(
        isAr
          ? `تم فتح تذكرة الدعم #${res.ticketCode}`
          : `Support ticket #${res.ticketCode} created`
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleReply = async (ticketId: string) => {
    const text = (replyDrafts[ticketId] || "").trim();
    if (!text) return;
    setSendingReplyId(ticketId);
    try {
      const res = await replySupportTicketAction(ticketId, text, lang);
      if (!res.ok) {
        showToast(res.error, "error");
        return;
      }
      setReplyDrafts((prev) => ({ ...prev, [ticketId]: "" }));
      router.refresh();
      showToast(isAr ? "تم إرسال ردك بنجاح" : "Reply sent");
    } finally {
      setSendingReplyId(null);
    }
  };

  return (
    <StoreShell>
      <div className="space-y-5">
        <div className="rounded-2xl border border-white/[0.09] bg-[#0B0B0F] p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/12 border border-emerald-500/25 text-emerald-400 flex items-center justify-center">
              <Headphones className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-bold">
                {isAr ? "مركز الدعم والتذاكر" : "Support Center"}
              </h1>
              <p className="text-xs text-zinc-400">
                {isAr
                  ? "متابعة مباشرة مع فريق أدرين مع تنبيه فوري للإدارة."
                  : "Direct ticket support with instant admin Telegram alerts."}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {settings.telegram_support_url && (
              <a
                href={settings.telegram_support_url}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-xl border border-white/12 bg-[#050507] hover:border-emerald-500/40 px-3 py-2 text-xs font-semibold inline-flex items-center gap-1.5 text-zinc-200 transition-colors"
              >
                <Send className="w-3.5 h-3.5 text-emerald-400" />
                <span>Telegram</span>
              </a>
            )}
            {whatsappClean && (
              <a
                href={`https://wa.me/${whatsappClean}`}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-xl border border-white/12 bg-[#050507] hover:border-emerald-500/40 px-3 py-2 text-xs font-semibold inline-flex items-center gap-1.5 text-zinc-200 transition-colors"
              >
                <MessageCircle className="w-3.5 h-3.5 text-emerald-400" />
                <span>WhatsApp</span>
              </a>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Open New Ticket */}
          <form
            onSubmit={handleCreateTicket}
            className="lg:col-span-5 rounded-2xl border border-white/[0.09] bg-[#0B0B0F] p-5 space-y-4 self-start"
          >
            <h2 className="text-sm font-bold">
              {isAr ? "فتح تذكرة جديدة" : "Open New Ticket"}
            </h2>

            <div className="space-y-1.5">
              <label className="text-xs text-zinc-400 block">
                {isAr ? "نوع الاستفسار" : "Category"}
              </label>
              <select
                value={category}
                onChange={(e) =>
                  setCategory(
                    e.target.value as
                      | "general"
                      | "order_issue"
                      | "deposit_issue"
                      | "api_reseller"
                  )
                }
                className="w-full rounded-xl border border-white/10 bg-[#050507] px-3 py-2.5 text-xs text-white outline-none focus:border-emerald-500"
              >
                <option value="general">{isAr ? "استفسار عام" : "General Inquiry"}</option>
                <option value="order_issue">{isAr ? "مشكلة في طلب" : "Order Issue"}</option>
                <option value="deposit_issue">{isAr ? "مشكلة إيداع" : "Deposit Issue"}</option>
                <option value="api_reseller">{isAr ? "API / موزّعين" : "Reseller API"}</option>
              </select>
            </div>

            {ordersForSelect.length > 0 && (
              <div className="space-y-1.5">
                <label className="text-xs text-zinc-400 block">
                  {isAr ? "ربط بطلب (اختياري)" : "Related Order (Optional)"}
                </label>
                <select
                  value={orderId}
                  onChange={(e) => setOrderId(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-[#050507] px-3 py-2.5 text-xs text-white outline-none focus:border-emerald-500"
                >
                  <option value="">{isAr ? "— بدون —" : "— None —"}</option>
                  {ordersForSelect.map((o) => (
                    <option key={o.id} value={o.id}>
                      #{o.order_number} ·{" "}
                      {isAr ? o.product_name_ar : o.product_name_en}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-xs text-zinc-400 block">
                {isAr ? "عنوان التذكرة" : "Subject"}
              </label>
              <input
                type="text"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder={
                  isAr ? "مثال: تأخر شحن شدات ببجي" : "e.g. Delayed order issue"
                }
                className="w-full rounded-xl border border-white/10 bg-[#050507] px-3.5 py-2.5 text-xs text-white outline-none focus:border-emerald-500"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs text-zinc-400 block">
                {isAr ? "التفاصيل" : "Message"}
              </label>
              <textarea
                rows={4}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={
                  isAr
                    ? "اشرح تفاصيل المشكلة بوضوح..."
                    : "Describe your issue clearly..."
                }
                className="w-full rounded-xl border border-white/10 bg-[#050507] px-3.5 py-2.5 text-xs text-white outline-none focus:border-emerald-500"
              />
            </div>

            <motion.button
              type="submit"
              disabled={submitting}
              whileTap={{ scale: 0.97 }}
              className="w-full rounded-xl bg-white hover:bg-emerald-400 text-[#050507] py-3 text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
            >
              {submitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
              <span>{isAr ? "إرسال التذكرة" : "Submit Ticket"}</span>
            </motion.button>
          </form>

          {/* Tickets Thread List */}
          <div className="lg:col-span-7 space-y-3">
            {tickets.length === 0 ? (
              <div className="rounded-2xl border border-white/[0.08] bg-[#0B0B0F] p-10 text-center text-xs text-zinc-400">
                {isAr
                  ? "لا توجد تذاكر دعم مفتوحة حالياً."
                  : "No support tickets submitted yet."}
              </div>
            ) : (
              tickets.map((t) => {
                const thread = messagesByTicket[t.id] ?? [];
                return (
                  <div
                    key={t.id}
                    className="rounded-2xl border border-white/[0.09] bg-[#0B0B0F] p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span dir="ltr" className="font-mono text-[11px] text-zinc-400">
                            #{t.ticket_code}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium border ${
                              t.status === "answered"
                                ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                                : t.status === "closed"
                                ? "bg-zinc-800 text-zinc-400 border-zinc-700"
                                : "bg-white/[0.05] text-zinc-200 border-white/10"
                            }`}
                          >
                            {t.status === "answered" ? (
                              <CheckCircle2 className="w-3 h-3" />
                            ) : (
                              <Clock className="w-3 h-3" />
                            )}
                            <span>{t.status}</span>
                          </span>
                        </div>
                        <h3 className="text-sm font-bold text-white mt-1">
                          {t.subject}
                        </h3>
                      </div>
                    </div>

                    <div className="space-y-2 max-h-60 overflow-y-auto">
                      {thread.map((msg) => (
                        <div
                          key={msg.id}
                          className={`rounded-xl border p-3 text-xs ${
                            msg.sender_role === "admin"
                              ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-100"
                              : "border-white/[0.07] bg-[#050507] text-zinc-200"
                          }`}
                        >
                          <div className="flex items-center justify-between text-[10px] text-zinc-400 mb-1">
                            <span className="font-semibold">
                              {msg.sender_role === "admin"
                                ? isAr
                                  ? "إدارة أدرين"
                                  : "ADREN Support"
                                : isAr
                                ? "أنت"
                                : "You"}
                            </span>
                            <span dir="ltr">
                              {new Date(msg.created_at).toLocaleString("en-US")}
                            </span>
                          </div>
                          <p className="whitespace-pre-wrap leading-relaxed">
                            {msg.message}
                          </p>
                        </div>
                      ))}
                    </div>

                    {t.status !== "closed" && (
                      <div className="flex gap-2 pt-1">
                        <input
                          type="text"
                          value={replyDrafts[t.id] || ""}
                          onChange={(e) =>
                            setReplyDrafts((prev) => ({
                              ...prev,
                              [t.id]: e.target.value,
                            }))
                          }
                          placeholder={
                            isAr ? "اكتب رداً متابعة..." : "Write a follow-up reply..."
                          }
                          className="flex-1 rounded-xl border border-white/10 bg-[#050507] px-3 py-2 text-xs text-white outline-none focus:border-emerald-500"
                        />
                        <button
                          type="button"
                          disabled={sendingReplyId === t.id}
                          onClick={() => handleReply(t.id)}
                          className="rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#050507] px-3.5 py-2 text-xs font-bold transition-colors disabled:opacity-50"
                        >
                          {sendingReplyId === t.id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : isAr ? (
                            "إرسال"
                          ) : (
                            "Send"
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </StoreShell>
  );
}
