"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Loader2,
  Package,
  RefreshCw,
  Search,
  XCircle,
} from "lucide-react";
import { UI_COPY } from "@/data/translations";
import { useStore } from "@/context/StoreContext";
import { StoreShell } from "@/components/layout/StoreShell";
import { V4BrandEmblem } from "@/components/v4/V4BrandArtwork";
import { VoucherKeyStub } from "@/components/v4/VoucherKeyStub";
import type { OrderRecord, OrderStatus } from "@/types/store";

export function OrdersClient({ orders }: { orders: OrderRecord[] }) {
  const { lang, formatPrice, showToast } = useStore();
  const isAr = lang === "ar";
  const copy = UI_COPY[lang];

  const [filter, setFilter] = useState<"all" | OrderStatus>("all");
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return orders.filter((o) => {
      if (filter !== "all" && o.status !== filter) return false;
      if (!q) return true;
      return (
        o.order_number.toLowerCase().includes(q) ||
        o.product_name_ar.toLowerCase().includes(q) ||
        o.product_name_en.toLowerCase().includes(q)
      );
    });
  }, [orders, filter, query]);

  const statusMeta = (status: OrderStatus) => {
    if (status === "completed") {
      return {
        label: copy.completedOrders,
        icon: CheckCircle2,
        pillClass: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
      };
    }
    if (status === "rejected") {
      return {
        label: copy.rejectedOrders,
        icon: XCircle,
        pillClass: "bg-rose-500/10 text-rose-400 border-rose-500/25",
      };
    }
    if (status === "processing") {
      return {
        label: copy.processingOrders,
        icon: Loader2,
        pillClass: "bg-white/[0.06] text-zinc-200 border-white/15",
      };
    }
    return {
      label: copy.pendingOrders,
      icon: Clock,
      pillClass: "bg-white/[0.05] text-zinc-300 border-white/10",
    };
  };

  return (
    <StoreShell>
      <div className="space-y-4">
        <div className="rounded-2xl border border-white/[0.09] bg-[#0B0B0F] p-4 sm:p-5 flex flex-col gap-3">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h1 className="text-base sm:text-lg font-bold">{copy.ordersTab}</h1>
              <p className="text-xs text-zinc-400 mt-0.5">
                {isAr
                  ? "سجل طلباتك المؤكدة، حالات الشحن، وخزنة الأكواد الرقمية الخاصة بك"
                  : "Live order tracking, fulfillment notes, and shielded key reveal"}
              </p>
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-zinc-500 absolute top-1/2 -translate-y-1/2 start-3" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={isAr ? "ابحث برقم الطلب أو المنتج..." : "Search #ADR or product..."}
                className="w-full rounded-xl border border-white/[0.09] bg-[#050507] ps-9 pe-3 py-2 text-xs text-white outline-none focus:border-emerald-500/60"
              />
            </div>
          </div>

          <div className="flex items-center gap-1 rounded-xl border border-white/[0.08] bg-[#050507] p-1 overflow-x-auto no-scrollbar relative">
            {(
              [
                { id: "all", label: copy.allOrders },
                { id: "pending", label: copy.pendingOrders },
                { id: "processing", label: copy.processingOrders },
                { id: "completed", label: copy.completedOrders },
                { id: "rejected", label: copy.rejectedOrders },
              ] as const
            ).map((tab) => {
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`relative px-3 py-1.5 rounded-lg text-xs transition-colors z-10 whitespace-nowrap ${
                    active
                      ? "text-[#050507] font-bold"
                      : "text-zinc-400 hover:text-zinc-100"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="adren-orders-filter-pill"
                      transition={{
                        type: "spring",
                        stiffness: 460,
                        damping: 34,
                      }}
                      className="absolute inset-0 rounded-lg bg-white -z-10"
                    />
                  )}
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-white/[0.08] bg-[#0B0B0F] p-10 text-center space-y-3">
            <Package className="w-8 h-8 text-zinc-500 mx-auto" />
            <p className="text-sm font-semibold">
              {isAr ? "لا توجد طلبات مطابقة" : "No matching orders"}
            </p>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-full bg-white text-black px-4 py-2 text-xs font-bold hover:bg-emerald-400 transition-colors"
            >
              <span>{isAr ? "تصفح المنتجات" : "Browse Store"}</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((order) => {
              const meta = statusMeta(order.status);
              const StatusIcon = meta.icon;
              const targetSummary = Object.entries(order.target_inputs || {})
                .map(([k, v]) => `${k}: ${v}`)
                .join(" · ");

              return (
                <div
                  key={order.id}
                  className="rounded-2xl border border-white/[0.09] bg-[#0B0B0F] p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="w-11 h-11 rounded-xl border border-white/[0.08] bg-[#050507] flex items-center justify-center shrink-0">
                        <V4BrandEmblem
                          productSlug={order.product_slug || ""}
                          imageUrl={order.product_image}
                          size={22}
                        />
                      </div>

                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-nowrap whitespace-nowrap">
                          <Link
                            href={`/orders/${order.id}`}
                            dir="ltr"
                            className="font-mono text-[11px] text-zinc-300 hover:text-emerald-400 inline-block shrink-0 underline-offset-2 hover:underline"
                          >
                            #{order.order_number}
                          </Link>
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium border shrink-0 ${meta.pillClass}`}
                          >
                            <StatusIcon className="w-3 h-3 shrink-0" />
                            {meta.label}
                          </span>
                        </div>
                        <h3 className="text-xs sm:text-sm font-semibold line-clamp-2 leading-snug mt-0.5 text-white">
                          {isAr ? order.product_name_ar : order.product_name_en}
                        </h3>
                        <p className="text-[11px] text-zinc-400">
                          {isAr ? order.package_label_ar : order.package_label_en}
                        </p>
                      </div>
                    </div>

                    <div className="text-end shrink-0">
                      <span className="block text-sm font-bold tabular-nums text-white">
                        {formatPrice(order.total_price_usd)}
                      </span>
                      <span className="text-[10px] text-zinc-500 tabular-nums">
                        {new Date(order.created_at).toLocaleDateString(
                          isAr ? "ar-SY" : "en-US"
                        )}
                      </span>
                    </div>
                  </div>

                  {targetSummary && (
                    <div className="rounded-xl border border-white/[0.08] bg-[#050507] px-3.5 py-2 text-xs text-zinc-300">
                      <span dir="ltr" className="font-mono [unicode-bidi:isolate]">
                        {targetSummary}
                      </span>
                    </div>
                  )}

                  {order.delivery_note && order.status === "completed" && (
                    <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 px-3.5 py-2 text-xs text-emerald-300">
                      {isAr ? "ملاحظة التسليم:" : "Delivery Note:"}{" "}
                      {order.delivery_note}
                    </div>
                  )}

                  {order.status === "rejected" && (
                    <div className="rounded-xl border border-rose-500/25 bg-rose-500/10 px-3.5 py-2.5 flex items-start gap-2 text-xs text-rose-300">
                      <RefreshCw className="w-3.5 h-3.5 shrink-0 mt-0.5 text-emerald-400" />
                      <div>
                        <p className="font-semibold text-white">
                          {isAr
                            ? "تم رفض الطلب وإعادة المبلغ للمحفظة تلقائياً"
                            : "Order rejected — Full wallet refund issued"}
                        </p>
                        {order.rejection_reason && (
                          <p className="text-rose-200 mt-0.5">
                            {isAr ? "السبب:" : "Reason:"} {order.rejection_reason}
                          </p>
                        )}
                      </div>
                    </div>
                  )}

                  {order.codes && order.codes.length > 0 && (
                    <div className="space-y-2">
                      {order.codes.map((c) => (
                        <VoucherKeyStub
                          key={c.id}
                          code={c.code}
                          lang={lang}
                          compact
                          onCopy={() =>
                            showToast(
                              isAr
                                ? "تم نسخ الكود الرقمي"
                                : "Digital key copied"
                            )
                          }
                        />
                      ))}
                    </div>
                  )}

                  <div className="flex items-center justify-end pt-1">
                    <Link
                      href={`/orders/${order.id}`}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-zinc-400 hover:text-emerald-400 transition-colors"
                    >
                      <span>{isAr ? "تفاصيل الطلب" : "Order Details"}</span>
                      <ArrowUpRight className="w-3 h-3" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </StoreShell>
  );
}
