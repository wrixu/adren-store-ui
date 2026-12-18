"use client";

import React from "react";
import Link from "next/link";
import { HelpCircle, ShieldCheck } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { StoreShell } from "@/components/layout/StoreShell";

export function LegalContentClient({
  kind,
}: {
  kind: "faq" | "terms" | "refund";
}) {
  const { lang, settings } = useStore();
  const isAr = lang === "ar";

  return (
    <StoreShell>
      <div className="max-w-3xl mx-auto space-y-5">
        <div className="rounded-2xl border border-white/[0.09] bg-[#0B0B0F] p-5 sm:p-6 space-y-2">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
            {kind === "faq" ? (
              <HelpCircle className="w-4 h-4" />
            ) : (
              <ShieldCheck className="w-4 h-4" />
            )}
            <span>{isAr ? "مركز الموثوقية والسياسات" : "Trust & Policies"}</span>
          </div>
          <h1 className="text-xl font-bold text-white">
            {kind === "faq"
              ? isAr
                ? "الأسئلة الشائعة"
                : "Frequently Asked Questions"
              : kind === "terms"
              ? isAr
                ? "الشروط والأحكام"
                : "Terms of Service"
              : isAr
              ? "سياسة الاسترجاع والضمان"
              : "Refund & Warranty Policy"}
          </h1>
        </div>

        {kind === "faq" ? (
          <div className="space-y-3">
            {settings.faq_content.length === 0 ? (
              <div className="rounded-2xl border border-white/[0.08] bg-[#0B0B0F] p-6 text-xs text-zinc-400">
                {isAr
                  ? "لا توجد أسئلة مضافة حالياً."
                  : "No FAQ entries published yet."}
              </div>
            ) : (
              settings.faq_content.map((item, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl border border-white/[0.08] bg-[#0B0B0F] p-5 space-y-2"
                >
                  <h2 className="text-sm font-bold text-white">
                    {isAr ? item.q_ar : item.q_en}
                  </h2>
                  <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                    {isAr ? item.a_ar : item.a_en}
                  </p>
                </div>
              ))
            )}
          </div>
        ) : (
          <div className="rounded-2xl border border-white/[0.08] bg-[#0B0B0F] p-6 space-y-4">
            <p className="text-xs sm:text-sm text-zinc-300 whitespace-pre-wrap leading-relaxed">
              {kind === "terms"
                ? (isAr ? settings.terms_content_ar : settings.terms_content_en) ||
                  (isAr ? "لا توجد بنود مضافة بعد." : "No terms text yet.")
                : (isAr
                    ? settings.refund_policy_ar
                    : settings.refund_policy_en) ||
                  (isAr
                    ? "لا توجد سياسة استرجاع مضافة بعد."
                    : "No refund policy text yet.")}
            </p>
          </div>
        )}

        <div className="flex justify-end">
          <Link
            href="/support"
            className="rounded-xl border border-white/12 bg-white/[0.05] hover:bg-white/10 px-4 py-2 text-xs font-semibold text-white transition-colors"
          >
            {isAr ? "تواصل مع الدعم الفني" : "Contact Support"}
          </Link>
        </div>
      </div>
    </StoreShell>
  );
}
