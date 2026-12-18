"use client";

import React, { useState } from "react";
import { Loader2, RefreshCw, ShieldCheck, Wallet, Zap } from "lucide-react";
import { adminGetBulkEpinHealthAction } from "@/lib/actions/admin";
import type { BulkEpinHealthInfo } from "@/lib/data/admin";
import { useStore } from "@/context/StoreContext";
import type { Lang } from "@/types/store";

export function SupplierHealthPill({
  initialHealth,
  lang,
}: {
  initialHealth: BulkEpinHealthInfo;
  lang: Lang;
}) {
  const isAr = lang === "ar";
  const { showToast } = useStore();
  const [health, setHealth] = useState(initialHealth);
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      const res = await adminGetBulkEpinHealthAction(lang);
      if (!res.ok) {
        setHealth((prev) => ({ ...prev, ok: false, error: res.error }));
        showToast(res.error, "error");
        return;
      }
      setHealth({
        configured: true,
        ok: true,
        balanceUsd: res.balanceUsd,
        currency: res.currency,
        webhookConfigured: res.webhookConfigured,
        webhookEnabled: res.webhookEnabled,
      });
      showToast(
        isAr
          ? `تم تحديث رصيد Bulk Epin: $${res.balanceUsd.toFixed(2)}`
          : `Bulk Epin balance: $${res.balanceUsd.toFixed(2)}`
      );
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <div className="inline-flex items-center gap-2 rounded-xl border border-[#243044] bg-[#182234] px-3 py-2 text-[13px] shrink-0">
      <span
        className={`w-2 h-2 rounded-full shrink-0 ${
          health.ok ? "bg-emerald-400" : "bg-rose-400"
        }`}
      />
      <span className="text-[#94A3B8] font-medium">Bulk Epin:</span>
      <span
        dir="ltr"
        className="font-mono font-bold text-[#E5EDF7] tabular-nums"
      >
        {health.balanceUsd !== null ? `$${health.balanceUsd.toFixed(2)}` : "—"}
      </span>
      <button
        type="button"
        onClick={() => void handleRefresh()}
        disabled={refreshing || !health.configured}
        title={isAr ? "تحديث رصيد المورد" : "Refresh supplier balance"}
        className="w-6 h-6 rounded-lg bg-[#1E293B] hover:bg-[#273549] text-emerald-400 inline-flex items-center justify-center transition-colors disabled:opacity-50"
      >
        <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
      </button>
    </div>
  );
}

export function SupplierHealthBanner({
  initialHealth,
  webhookSecretConfigured,
  lang,
}: {
  initialHealth: BulkEpinHealthInfo;
  webhookSecretConfigured: boolean;
  lang: Lang;
}) {
  const isAr = lang === "ar";
  const { showToast } = useStore();
  const [health, setHealth] = useState(initialHealth);
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      const res = await adminGetBulkEpinHealthAction(lang);
      if (!res.ok) {
        setHealth((prev) => ({ ...prev, ok: false, error: res.error }));
        showToast(res.error, "error");
        return;
      }
      setHealth({
        configured: true,
        ok: true,
        balanceUsd: res.balanceUsd,
        currency: res.currency,
        webhookConfigured: res.webhookConfigured,
        webhookEnabled: res.webhookEnabled,
      });
      showToast(
        isAr
          ? `تم تحديث رصيد Bulk Epin: $${res.balanceUsd.toFixed(2)}`
          : `Bulk Epin balance refreshed: $${res.balanceUsd.toFixed(2)}`
      );
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <div className="rounded-2xl border border-[#243044] bg-[#111827] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <div
          className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${
            health.ok
              ? "border-emerald-500/30 bg-emerald-500/12 text-emerald-400"
              : "border-rose-500/30 bg-rose-500/12 text-rose-400"
          }`}
        >
          <Zap className="w-4 h-4" />
        </div>
        <div className="space-y-0.5">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="text-[14px] font-bold text-[#E5EDF7]">
              {isAr ? "مورد التفعيل الآلي — Bulk Epin API" : "Auto Fulfillment — Bulk Epin API"}
            </h3>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                health.ok
                  ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                  : "bg-rose-500/15 text-rose-300 border border-rose-500/30"
              }`}
            >
              {health.ok
                ? isAr
                  ? "متصل 24/7"
                  : "Connected"
                : !health.configured
                  ? isAr
                    ? "مفتاح API غير مضبوط"
                    : "API Key Missing"
                  : isAr
                    ? "تعذر الاتصال"
                    : "Connection Error"}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-[12px] text-[#94A3B8]">
            <span className="inline-flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              {isAr ? "حماية الأرباح التلقائية مفعّلة" : "Margin Guard Active"}
            </span>
            <span
              className={
                webhookSecretConfigured && health.webhookEnabled
                  ? "text-emerald-400"
                  : "text-[#94A3B8]"
              }
            >
              {webhookSecretConfigured && health.webhookEnabled
                ? isAr
                  ? "• Webhook فوري مفعّل"
                  : "• Webhook Active"
                : isAr
                  ? "• المزامنة المباشرة جاهزة"
                  : "• Direct Sync Ready"}
            </span>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2.5 shrink-0">
        <div className="rounded-xl border border-[#243044] bg-[#182234] px-3.5 py-2 flex items-center gap-2">
          <Wallet className="w-4 h-4 text-emerald-400" />
          <div>
            <span className="block text-[10px] text-[#94A3B8] leading-none">
              {isAr ? "رصيد Bulk Epin" : "Supplier Balance"}
            </span>
            <span
              dir="ltr"
              className="font-mono text-[14px] font-bold text-[#E5EDF7] tabular-nums"
            >
              {health.balanceUsd !== null ? `$${health.balanceUsd.toFixed(2)}` : "—"}
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void handleRefresh()}
          disabled={refreshing || !health.configured}
          className="rounded-xl border border-[#334155] bg-[#1E293B] hover:bg-[#273549] px-3.5 py-2.5 text-[13px] font-semibold text-[#E5EDF7] inline-flex items-center gap-1.5 transition-colors disabled:opacity-50"
        >
          {refreshing ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <RefreshCw className="w-4 h-4 text-emerald-400" />
          )}
          <span>{isAr ? "تحديث" : "Refresh"}</span>
        </button>
      </div>
    </div>
  );
}
