"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  CheckCircle2,
  Copy,
  Edit3,
  ExternalLink,
  Loader2,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Wallet,
  XCircle,
  Zap,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import {
  ADMIN_BTN_DANGER_CLS,
  ADMIN_BTN_PRIMARY_CLS,
  ADMIN_BTN_SECONDARY_CLS,
  ADMIN_CARD_CLS,
  ADMIN_INPUT_CLS,
  ADMIN_SUBCARD_CLS,
  AdminDrawer,
} from "@/components/admin/AdminUi";
import {
  adminAdjustUserBalanceAction,
  adminApproveDepositAction,
  adminRejectDepositAction,
  adminSyncSupplierOrderAction,
  adminUpdateOrderStatusAction,
  adminUpdatePaymentMethodAction,
  adminUpdateStoreSettingsAction,
} from "@/lib/actions/admin";
import { getReceiptSignedUrlAction } from "@/lib/actions/store";
import type {
  AdminDepositItem,
  AdminOrderItem,
  AdminUserItem,
} from "@/lib/data/admin";
import type { PaymentMethodRecord, StoreSettings } from "@/types/store";

const STATUS_BADGE_CLS: Record<string, string> = {
  pending: "border-[#334155] bg-[#182234] text-[#E5EDF7]",
  processing: "border-emerald-500/35 bg-emerald-500/12 text-emerald-300",
  completed: "border-emerald-500/40 bg-emerald-500/15 text-emerald-300",
  rejected: "border-rose-500/35 bg-rose-500/12 text-rose-300",
  approved: "border-emerald-500/40 bg-emerald-500/15 text-emerald-300",
};

export function AdminOrdersTab({ orders }: { orders: AdminOrderItem[] }) {
  const router = useRouter();
  const { lang, showToast } = useStore();
  const isAr = lang === "ar";

  const [filter, setFilter] = useState<string>("pending");
  const [search, setSearch] = useState("");
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [syncingId, setSyncingId] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const filterOptions = [
    { id: "pending", labelAr: "بانتظار التنفيذ", labelEn: "Pending" },
    { id: "processing", labelAr: "قيد المعالجة", labelEn: "Processing" },
    { id: "completed", labelAr: "مكتمل", labelEn: "Completed" },
    { id: "rejected", labelAr: "مرفوض", labelEn: "Rejected" },
    { id: "all", labelAr: "الكل", labelEn: "All" },
  ];

  const countByStatus = useMemo(() => {
    const map = new Map<string, number>();
    for (const o of orders) {
      map.set(o.status, (map.get(o.status) ?? 0) + 1);
    }
    return map;
  }, [orders]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      if (filter !== "all" && o.status !== filter) return false;
      if (!q) return true;
      const targetsText = Object.values(o.target_inputs || {})
        .join(" ")
        .toLowerCase();
      return (
        o.order_number.toLowerCase().includes(q) ||
        o.user_email.toLowerCase().includes(q) ||
        o.product_name_ar.toLowerCase().includes(q) ||
        o.product_name_en.toLowerCase().includes(q) ||
        targetsText.includes(q)
      );
    });
  }, [orders, filter, search]);

  const activeOrder = useMemo(
    () => orders.find((o) => o.id === selectedOrderId) || null,
    [orders, selectedOrderId]
  );

  const copyText = async (key: string, val: string) => {
    try {
      await navigator.clipboard.writeText(val);
    } catch {
      // ignore
    }
    setCopiedKey(key);
    showToast(isAr ? "تم النسخ" : "Copied");
    setTimeout(() => setCopiedKey(null), 1500);
  };

  const handleSyncSupplier = async (orderId: string) => {
    setSyncingId(orderId);
    try {
      const res = await adminSyncSupplierOrderAction(orderId, lang);
      if (!res.ok) {
        showToast(res.error, "error");
        return;
      }
      router.refresh();
      showToast(
        isAr
          ? `تمت مزامنة حالة المورد (${res.supplierStatus || res.status})`
          : `Supplier synced (${res.supplierStatus || res.status})`
      );
    } finally {
      setSyncingId(null);
    }
  };

  const handleTransition = async (
    orderId: string,
    status: "processing" | "completed" | "rejected"
  ) => {
    setBusyId(orderId);
    try {
      const res = await adminUpdateOrderStatusAction(
        orderId,
        status,
        notes[orderId] || "",
        lang
      );
      if (!res.ok) {
        showToast(res.error, "error");
        return;
      }
      setSelectedOrderId(null);
      router.refresh();
      showToast(
        status === "rejected"
          ? isAr
            ? "تم رفض الطلب ورد المبلغ تلقائياً للمحفظة"
            : "Order rejected and refunded"
          : isAr
            ? "تم تحديث حالة الطلب"
            : "Order updated"
      );
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
      {/* Toolbar: Search + Status Pills */}
      <div className={`${ADMIN_CARD_CLS} p-4 space-y-3`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 text-[#64748B] absolute top-1/2 -translate-y-1/2 start-3.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                isAr
                  ? "بحث برقم الطلب أو البريد أو معرّف اللاعب..."
                  : "Search order #, email, or Player ID..."
              }
              className={`${ADMIN_INPUT_CLS} ps-10`}
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {filterOptions.map((st) => {
              const count =
                st.id === "all"
                  ? orders.length
                  : (countByStatus.get(st.id) ?? 0);
              const active = filter === st.id;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setFilter(st.id)}
                  className={`rounded-full border px-3 py-1.5 text-[12px] font-medium transition-colors ${
                    active
                      ? "border-emerald-500/45 bg-emerald-500/15 text-emerald-300 font-semibold"
                      : "border-[#243044] bg-[#182234] text-[#94A3B8] hover:text-[#E5EDF7]"
                  }`}
                >
                  {isAr ? st.labelAr : st.labelEn} ({count})
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Desktop Table */}
      <div className={`${ADMIN_CARD_CLS} overflow-hidden`}>
        {visible.length === 0 ? (
          <div className="p-10 text-center text-[13px] text-[#94A3B8]">
            {isAr ? "لا توجد طلبات في هذه الحالة." : "No orders match this status."}
          </div>
        ) : (
          <>
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-[13px]">
                <thead>
                  <tr className="border-b border-[#243044] bg-[#131B29] text-[#94A3B8]">
                    <th className="py-3 px-4 text-start font-semibold">
                      {isAr ? "الطلب والعميل" : "Order & Buyer"}
                    </th>
                    <th className="py-3 px-4 text-start font-semibold">
                      {isAr ? "المنتج والباقة" : "Product"}
                    </th>
                    <th className="py-3 px-4 text-start font-semibold">
                      {isAr ? "بيانات الشحن" : "Target ID"}
                    </th>
                    <th className="py-3 px-4 text-start font-semibold">
                      {isAr ? "القيمة / الربح" : "Total / Net"}
                    </th>
                    <th className="py-3 px-4 text-start font-semibold">
                      {isAr ? "الحالة" : "Status"}
                    </th>
                    <th className="py-3 px-4 text-end font-semibold">
                      {isAr ? "إجراء" : "Action"}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#243044]/70">
                  {visible.map((order) => {
                    const targetEntries = Object.entries(order.target_inputs || {});
                    return (
                      <tr
                        key={order.id}
                        className="hover:bg-[#182234]/50 transition-colors"
                      >
                        <td className="py-3 px-4 align-top">
                          <button
                            type="button"
                            onClick={() =>
                              void copyText(
                                `ref-${order.id}`,
                                order.order_number
                              )
                            }
                            dir="ltr"
                            className="font-mono text-[12px] font-bold text-[#E5EDF7] hover:text-emerald-300 inline-flex items-center gap-1"
                          >
                            <span>#{order.order_number}</span>
                            {copiedKey === `ref-${order.id}` ? (
                              <Check className="w-3 h-3 text-emerald-400" />
                            ) : (
                              <Copy className="w-3 h-3 text-[#64748B]" />
                            )}
                          </button>
                          <p
                            dir="ltr"
                            className="text-[12px] text-[#94A3B8] truncate max-w-[190px]"
                          >
                            {order.user_email}
                          </p>
                        </td>

                        <td className="py-3 px-4 align-top">
                          <p className="font-semibold text-[#E5EDF7]">
                            {isAr ? order.product_name_ar : order.product_name_en}
                          </p>
                          <p className="text-[12px] text-emerald-400">
                            {isAr ? order.package_label_ar : order.package_label_en}
                          </p>
                        </td>

                        <td className="py-3 px-4 align-top">
                          {targetEntries.length === 0 ? (
                            <span className="text-[12px] text-[#64748B]">—</span>
                          ) : (
                            <div className="flex flex-wrap gap-1.5">
                              {targetEntries.map(([k, v]) => (
                                <button
                                  key={k}
                                  type="button"
                                  onClick={() =>
                                    void copyText(`${order.id}-${k}`, v)
                                  }
                                  className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 px-2.5 py-1 text-[11px] font-mono text-emerald-200 inline-flex items-center gap-1.5"
                                >
                                  <span dir="ltr">
                                    {k}: {v}
                                  </span>
                                  {copiedKey === `${order.id}-${k}` ? (
                                    <Check className="w-3 h-3" />
                                  ) : (
                                    <Copy className="w-3 h-3" />
                                  )}
                                </button>
                              ))}
                            </div>
                          )}
                        </td>

                        <td dir="ltr" className="py-3 px-4 align-top font-mono tabular-nums">
                          <span className="font-bold text-[#E5EDF7] block">
                            ${order.total_price_usd.toFixed(2)}
                          </span>
                          <span className="text-[11px] text-emerald-400">
                            +${(order.total_price_usd - order.total_cost_usd).toFixed(2)}
                          </span>
                        </td>

                        <td className="py-3 px-4 align-top">
                          <span
                            className={`inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                              STATUS_BADGE_CLS[order.status] ||
                              "border-[#243044] text-[#94A3B8]"
                            }`}
                          >
                            {order.status}
                          </span>
                          {order.supplier_provider && (
                            <span
                              dir="ltr"
                              className="block mt-1 font-mono text-[11px] text-[#94A3B8]"
                            >
                              {order.supplier_provider}
                              {order.supplier_status ? ` · ${order.supplier_status}` : ""}
                            </span>
                          )}
                        </td>

                        <td className="py-3 px-4 text-end align-top">
                          <button
                            type="button"
                            onClick={() => setSelectedOrderId(order.id)}
                            className={ADMIN_BTN_SECONDARY_CLS}
                          >
                            {isAr ? "تفاصيل / إجراء" : "Manage"}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="md:hidden divide-y divide-[#243044]">
              {visible.map((order) => {
                const targetEntries = Object.entries(order.target_inputs || {});
                return (
                  <div key={order.id} className="p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span
                            dir="ltr"
                            className="font-mono text-[13px] font-bold text-[#E5EDF7]"
                          >
                            #{order.order_number}
                          </span>
                          <span
                            className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                              STATUS_BADGE_CLS[order.status] ||
                              "border-[#243044] text-[#94A3B8]"
                            }`}
                          >
                            {order.status}
                          </span>
                        </div>
                        <p className="text-[13px] font-semibold text-[#E5EDF7] mt-1">
                          {isAr ? order.product_name_ar : order.product_name_en} —{" "}
                          <span className="text-emerald-400">
                            {isAr ? order.package_label_ar : order.package_label_en}
                          </span>
                        </p>
                      </div>
                      <span
                        dir="ltr"
                        className="font-mono text-[13px] font-bold text-[#E5EDF7] tabular-nums shrink-0"
                      >
                        ${order.total_price_usd.toFixed(2)}
                      </span>
                    </div>

                    {targetEntries.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {targetEntries.map(([k, v]) => (
                          <button
                            key={k}
                            type="button"
                            onClick={() => void copyText(`${order.id}-${k}`, v)}
                            className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-mono text-emerald-200 inline-flex items-center gap-1.5"
                          >
                            <span>
                              {k}: {v}
                            </span>
                            <Copy className="w-3 h-3" />
                          </button>
                        ))}
                      </div>
                    )}

                    <div className="flex items-center justify-between pt-1">
                      <span dir="ltr" className="text-[11px] text-[#94A3B8] truncate">
                        {order.user_email}
                      </span>
                      <button
                        type="button"
                        onClick={() => setSelectedOrderId(order.id)}
                        className={ADMIN_BTN_SECONDARY_CLS}
                      >
                        {isAr ? "إدارة الطلب" : "Open"}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* Slide-Over Order Details & Fulfillment Drawer */}
      <AdminDrawer
        open={Boolean(activeOrder)}
        onClose={() => setSelectedOrderId(null)}
        title={
          activeOrder
            ? `${isAr ? "طلب" : "Order"} #${activeOrder.order_number}`
            : ""
        }
        subtitle={activeOrder?.user_email}
      >
        {activeOrder && (
          <div className="space-y-5">
            <div className={`${ADMIN_SUBCARD_CLS} p-4 space-y-2.5`}>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[13px] font-bold text-[#E5EDF7]">
                  {isAr ? activeOrder.product_name_ar : activeOrder.product_name_en}
                </span>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                    STATUS_BADGE_CLS[activeOrder.status] ||
                    "border-[#243044] text-[#94A3B8]"
                  }`}
                >
                  {activeOrder.status}
                </span>
              </div>
              <p className="text-[13px] text-emerald-400 font-medium">
                {isAr ? activeOrder.package_label_ar : activeOrder.package_label_en}
              </p>
              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#243044] text-[12px] font-mono tabular-nums">
                <div>
                  <span className="block text-[#94A3B8] font-sans">
                    {isAr ? "سعر البيع" : "Price"}
                  </span>
                  <strong dir="ltr" className="text-[#E5EDF7]">
                    ${activeOrder.total_price_usd.toFixed(2)}
                  </strong>
                </div>
                <div>
                  <span className="block text-[#94A3B8] font-sans">
                    {isAr ? "التكلفة" : "Cost"}
                  </span>
                  <strong dir="ltr" className="text-[#94A3B8]">
                    ${activeOrder.total_cost_usd.toFixed(4)}
                  </strong>
                </div>
                <div>
                  <span className="block text-[#94A3B8] font-sans">
                    {isAr ? "الصافي" : "Net"}
                  </span>
                  <strong dir="ltr" className="text-emerald-400">
                    $
                    {(
                      activeOrder.total_price_usd - activeOrder.total_cost_usd
                    ).toFixed(2)}
                  </strong>
                </div>
              </div>
            </div>

            {/* Target Inputs Copy Box */}
            {Object.keys(activeOrder.target_inputs || {}).length > 0 && (
              <div className={`${ADMIN_SUBCARD_CLS} p-4 space-y-2.5`}>
                <h4 className="text-[13px] font-bold text-[#E5EDF7]">
                  {isAr ? "بيانات الشحن المدخلة" : "Target Inputs"}
                </h4>
                <div className="space-y-2">
                  {Object.entries(activeOrder.target_inputs || {}).map(([k, v]) => (
                    <div
                      key={k}
                      className="flex items-center justify-between gap-2 rounded-xl border border-[#243044] bg-[#111827] px-3 py-2"
                    >
                      <span className="text-[12px] text-[#94A3B8]">{k}</span>
                      <button
                        type="button"
                        onClick={() =>
                          void copyText(`drawer-${activeOrder.id}-${k}`, v)
                        }
                        dir="ltr"
                        className="font-mono text-[13px] font-semibold text-emerald-300 inline-flex items-center gap-1.5"
                      >
                        <span>{v}</span>
                        {copiedKey === `drawer-${activeOrder.id}-${k}` ? (
                          <Check className="w-3.5 h-3.5" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Supplier Tracking Box */}
            {activeOrder.supplier_provider && (
              <div className={`${ADMIN_SUBCARD_CLS} p-4 space-y-3`}>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[13px] font-bold text-[#E5EDF7] inline-flex items-center gap-1.5">
                    <Zap className="w-4 h-4 text-emerald-400" />
                    <span>{activeOrder.supplier_provider}</span>
                  </span>
                  <span
                    dir="ltr"
                    className="font-mono text-[12px] text-[#94A3B8]"
                  >
                    {activeOrder.supplier_status || "queued"}
                  </span>
                </div>
                {activeOrder.supplier_order_id && (
                  <p dir="ltr" className="font-mono text-[12px] text-[#94A3B8]">
                    Supplier ID: {activeOrder.supplier_order_id}
                  </p>
                )}
                {activeOrder.supplier_order_id &&
                  (activeOrder.status === "pending" ||
                    activeOrder.status === "processing") && (
                    <button
                      type="button"
                      disabled={syncingId === activeOrder.id}
                      onClick={() => void handleSyncSupplier(activeOrder.id)}
                      className={`${ADMIN_BTN_SECONDARY_CLS} w-full`}
                    >
                      <RefreshCw
                        className={`w-4 h-4 text-emerald-400 ${
                          syncingId === activeOrder.id ? "animate-spin" : ""
                        }`}
                      />
                      <span>
                        {isAr ? "تحديث حالة المورد (Sync Status)" : "Sync Supplier Status"}
                      </span>
                    </button>
                  )}
              </div>
            )}

            {/* Action Panel */}
            {(activeOrder.status === "pending" ||
              activeOrder.status === "processing") && (
              <div className={`${ADMIN_SUBCARD_CLS} p-4 space-y-3`}>
                <label className="text-[12px] font-medium text-[#94A3B8] block">
                  {isAr
                    ? "ملاحظة التسليم أو سبب الرفض (إلزامي عند الرفض)"
                    : "Delivery note or rejection reason (required to reject)"}
                </label>
                <textarea
                  rows={3}
                  value={notes[activeOrder.id] || ""}
                  onChange={(e) =>
                    setNotes((prev) => ({
                      ...prev,
                      [activeOrder.id]: e.target.value,
                    }))
                  }
                  placeholder={
                    isAr ? "أدخل الملاحظة هنا..." : "Enter note or reason..."
                  }
                  className={ADMIN_INPUT_CLS}
                />

                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    disabled={busyId === activeOrder.id}
                    onClick={() =>
                      void handleTransition(activeOrder.id, "completed")
                    }
                    className={`${ADMIN_BTN_PRIMARY_CLS} flex-1`}
                  >
                    {busyId === activeOrder.id ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4" />
                    )}
                    <span>{isAr ? "إتمام الطلب" : "Complete"}</span>
                  </button>

                  {activeOrder.status === "pending" && (
                    <button
                      type="button"
                      disabled={busyId === activeOrder.id}
                      onClick={() =>
                        void handleTransition(activeOrder.id, "processing")
                      }
                      className={ADMIN_BTN_SECONDARY_CLS}
                    >
                      {isAr ? "قيد التنفيذ" : "Processing"}
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={busyId === activeOrder.id}
                    onClick={() =>
                      void handleTransition(activeOrder.id, "rejected")
                    }
                    className={`${ADMIN_BTN_DANGER_CLS} w-full`}
                  >
                    <XCircle className="w-4 h-4" />
                    <span>
                      {isAr ? "رفض + استرداد 100% للمحفظة" : "Reject & 100% Refund"}
                    </span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </AdminDrawer>
    </div>
  );
}

export function AdminFinanceTab({
  deposits,
  paymentMethods,
  settings,
  users,
  oxapayConfigured,
}: {
  deposits: AdminDepositItem[];
  paymentMethods: PaymentMethodRecord[];
  settings: StoreSettings;
  users: AdminUserItem[];
  oxapayConfigured: boolean;
}) {
  const router = useRouter();
  const { lang, showToast } = useStore();
  const isAr = lang === "ar";

  const [subTab, setSubTab] = useState<"deposits" | "channels" | "rates">(
    "deposits"
  );
  const [depositFilter, setDepositFilter] = useState<"pending" | "all">("pending");
  const [depNotes, setDepNotes] = useState<Record<string, string>>({});
  const [busyDepId, setBusyDepId] = useState<string | null>(null);

  const [editingMethodId, setEditingMethodId] = useState<string | null>(null);
  const [methodEdits, setMethodEdits] = useState<
    Record<string, PaymentMethodRecord>
  >(() => Object.fromEntries(paymentMethods.map((m) => [m.id, { ...m }])));
  const [savingMethodId, setSavingMethodId] = useState<string | null>(null);

  const [rateInput, setRateInput] = useState(String(settings.usd_to_syp_rate));
  const [savingRate, setSavingRate] = useState(false);

  const [adjUserId, setAdjUserId] = useState(users[0]?.id || "");
  const [adjAmount, setAdjAmount] = useState("");
  const [adjReason, setAdjReason] = useState("");
  const [savingAdj, setSavingAdj] = useState(false);

  const pendingDepositsCount = deposits.filter(
    (d) => d.status === "pending"
  ).length;
  const visibleDeposits = deposits.filter((d) =>
    depositFilter === "pending" ? d.status === "pending" : true
  );
  const visibleMethods = paymentMethods.filter(
    (pm) => pm.id !== "usdt" || pm.is_enabled
  );
  const activeChannel = editingMethodId
    ? methodEdits[editingMethodId] ||
      paymentMethods.find((m) => m.id === editingMethodId) ||
      null
    : null;

  const handlePreviewReceipt = async (path: string) => {
    const res = await getReceiptSignedUrlAction(path);
    if (!res.ok) {
      showToast(res.error, "error");
      return;
    }
    window.open(res.url, "_blank", "noopener,noreferrer");
  };

  const handleDepositAction = async (id: string, approve: boolean) => {
    setBusyDepId(id);
    try {
      const note = depNotes[id] || "";
      const res = approve
        ? await adminApproveDepositAction(id, note, lang)
        : await adminRejectDepositAction(id, note, lang);
      if (!res.ok) {
        showToast(res.error, "error");
        return;
      }
      router.refresh();
      showToast(
        approve
          ? isAr
            ? "تم اعتماد الإيداع وإضافة الرصيد"
            : "Deposit approved and wallet credited"
          : isAr
            ? "تم رفض الإيداع"
            : "Deposit rejected"
      );
    } finally {
      setBusyDepId(null);
    }
  };

  const handleSaveMethod = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeChannel) return;
    setSavingMethodId(activeChannel.id);
    try {
      const res = await adminUpdatePaymentMethodAction(
        {
          id: activeChannel.id,
          accountAddress: activeChannel.account_address,
          accountLabelAr: activeChannel.account_label_ar,
          accountLabelEn: activeChannel.account_label_en,
          instructionsAr: activeChannel.instructions_ar,
          instructionsEn: activeChannel.instructions_en,
          feePercent: activeChannel.fee_percent,
          bonusPercent: activeChannel.bonus_percent,
          minDepositUsd: activeChannel.min_deposit_usd,
          maxDepositUsd: activeChannel.max_deposit_usd,
          isEnabled: activeChannel.is_enabled,
        },
        lang
      );
      if (!res.ok) {
        showToast(res.error, "error");
        return;
      }
      setEditingMethodId(null);
      router.refresh();
      showToast(isAr ? "تم حفظ إعدادات البوابة" : "Payment channel saved");
    } finally {
      setSavingMethodId(null);
    }
  };

  const handleSaveExchangeRate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingRate(true);
    try {
      const res = await adminUpdateStoreSettingsAction(
        {
          usdToSypRate: Number(rateInput),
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
          faqContent: settings.faq_content,
        },
        lang
      );
      if (!res.ok) {
        showToast(res.error, "error");
        return;
      }
      router.refresh();
      showToast(isAr ? "تم تحديث سعر الصرف فوراً" : "Exchange rate updated");
    } finally {
      setSavingRate(false);
    }
  };

  const handleManualAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingAdj(true);
    try {
      const res = await adminAdjustUserBalanceAction(
        adjUserId,
        Number(adjAmount),
        adjReason,
        lang
      );
      if (!res.ok) {
        showToast(res.error, "error");
        return;
      }
      setAdjAmount("");
      setAdjReason("");
      router.refresh();
      showToast(isAr ? "تم تعديل الرصيد وتسجيل القيد المحاسبي" : "Balance adjusted");
    } finally {
      setSavingAdj(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Sub-Tabs Navigation */}
      <div className={`${ADMIN_CARD_CLS} p-2 flex flex-wrap gap-1.5`}>
        <button
          type="button"
          onClick={() => setSubTab("deposits")}
          className={`rounded-xl px-4 py-2 text-[13px] font-semibold transition-colors ${
            subTab === "deposits"
              ? "bg-emerald-500/15 border border-emerald-500/35 text-emerald-300"
              : "text-[#94A3B8] hover:text-[#E5EDF7] hover:bg-[#182234]"
          }`}
        >
          {isAr
            ? `طلبات الإيداع (${pendingDepositsCount} معلّقة)`
            : `Deposits (${pendingDepositsCount} pending)`}
        </button>
        <button
          type="button"
          onClick={() => setSubTab("channels")}
          className={`rounded-xl px-4 py-2 text-[13px] font-semibold transition-colors ${
            subTab === "channels"
              ? "bg-emerald-500/15 border border-emerald-500/35 text-emerald-300"
              : "text-[#94A3B8] hover:text-[#E5EDF7] hover:bg-[#182234]"
          }`}
        >
          {isAr
            ? `بوابات الإيداع (${visibleMethods.length})`
            : `Payment Channels (${visibleMethods.length})`}
        </button>
        <button
          type="button"
          onClick={() => setSubTab("rates")}
          className={`rounded-xl px-4 py-2 text-[13px] font-semibold transition-colors ${
            subTab === "rates"
              ? "bg-emerald-500/15 border border-emerald-500/35 text-emerald-300"
              : "text-[#94A3B8] hover:text-[#E5EDF7] hover:bg-[#182234]"
          }`}
        >
          {isAr ? "سعر الصرف وتعديل رصيد" : "Exchange Rate & Balance"}
        </button>
      </div>

      {/* Sub-Tab 1: Deposits Queue */}
      {subTab === "deposits" && (
        <div className={`${ADMIN_CARD_CLS} p-4 sm:p-5 space-y-4`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-[14px] font-bold text-[#E5EDF7]">
              {isAr ? "مراجعة طلبات الإيداع" : "Deposit Review Queue"}
            </h3>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => setDepositFilter("pending")}
                className={`rounded-full border px-3 py-1 text-[12px] font-medium ${
                  depositFilter === "pending"
                    ? "border-emerald-500/45 bg-emerald-500/15 text-emerald-300"
                    : "border-[#243044] bg-[#182234] text-[#94A3B8]"
                }`}
              >
                {isAr ? `المعلقة (${pendingDepositsCount})` : `Pending (${pendingDepositsCount})`}
              </button>
              <button
                type="button"
                onClick={() => setDepositFilter("all")}
                className={`rounded-full border px-3 py-1 text-[12px] font-medium ${
                  depositFilter === "all"
                    ? "border-emerald-500/45 bg-emerald-500/15 text-emerald-300"
                    : "border-[#243044] bg-[#182234] text-[#94A3B8]"
                }`}
              >
                {isAr ? `السجل الكامل (${deposits.length})` : `All (${deposits.length})`}
              </button>
            </div>
          </div>

          {visibleDeposits.length === 0 ? (
            <p className="py-10 text-center text-[13px] text-[#94A3B8]">
              {isAr ? "لا توجد إيداعات ضمن هذا الفلتر حالياً." : "No deposits match this filter."}
            </p>
          ) : (
            <div className="space-y-3">
              {visibleDeposits.map((dep) => (
                <div
                  key={dep.id}
                  className={`${ADMIN_SUBCARD_CLS} p-4 space-y-3`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          dir="ltr"
                          className="font-mono text-[13px] font-bold text-[#E5EDF7]"
                        >
                          #{dep.deposit_code}
                        </span>
                        <span dir="ltr" className="text-[12px] text-[#94A3B8]">
                          {dep.user_email}
                        </span>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                            STATUS_BADGE_CLS[dep.status] ||
                            "border-[#243044] text-[#94A3B8]"
                          }`}
                        >
                          {dep.status}
                        </span>
                        <span className="rounded-full border border-[#334155] bg-[#111827] px-2.5 py-0.5 text-[11px] text-[#94A3B8]">
                          {dep.verification_source === "txid_trc20" ||
                          dep.verification_source === "txid_bep20"
                            ? isAr
                              ? "تلقائي 24/7"
                              : "Auto TXID"
                            : dep.verification_source === "oxapay_webhook"
                              ? "OxaPay 24/7"
                              : isAr
                                ? "يدوي"
                                : "Manual"}
                        </span>
                      </div>
                      <p className="text-[13px] text-[#E5EDF7]">
                        {dep.payment_method.toUpperCase()} ·{" "}
                        <code dir="ltr" className="font-mono text-emerald-300">
                          {dep.transaction_ref}
                        </code>
                      </p>
                      {dep.user_note && (
                        <p className="text-[12px] text-[#94A3B8]">{dep.user_note}</p>
                      )}
                    </div>

                    <div className="text-end tabular-nums">
                      <span
                        dir="ltr"
                        className="block text-[15px] font-bold text-emerald-400 font-mono"
                      >
                        +${dep.net_credit_usd.toFixed(2)}
                      </span>
                      <span dir="ltr" className="text-[11px] text-[#94A3B8]">
                        Sent: ${dep.amount_usd.toFixed(2)}
                      </span>
                      {dep.receipt_path && (
                        <button
                          type="button"
                          onClick={() => void handlePreviewReceipt(dep.receipt_path)}
                          className="mt-1.5 inline-flex items-center gap-1 text-[12px] text-emerald-300 hover:underline"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>{isAr ? "معاينة الإيصال" : "Preview Receipt"}</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {dep.status === "pending" && (
                    <div className="flex flex-col sm:flex-row gap-2 pt-3 border-t border-[#243044]">
                      <input
                        type="text"
                        value={depNotes[dep.id] || ""}
                        onChange={(e) =>
                          setDepNotes((prev) => ({
                            ...prev,
                            [dep.id]: e.target.value,
                          }))
                        }
                        placeholder={
                          isAr
                            ? "ملاحظة (أو سبب الرفض الإلزامي عند الرفض)"
                            : "Note or rejection reason"
                        }
                        className={ADMIN_INPUT_CLS}
                      />
                      <div className="flex gap-2 shrink-0">
                        <button
                          type="button"
                          disabled={busyDepId === dep.id}
                          onClick={() => void handleDepositAction(dep.id, true)}
                          className={ADMIN_BTN_PRIMARY_CLS}
                        >
                          {isAr ? "اعتماد وشحن" : "Approve"}
                        </button>
                        <button
                          type="button"
                          disabled={busyDepId === dep.id}
                          onClick={() => void handleDepositAction(dep.id, false)}
                          className={ADMIN_BTN_DANGER_CLS}
                        >
                          {isAr ? "رفض" : "Reject"}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Sub-Tab 2: Payment Channels (Clean Cards + Slide-Over Drawer) */}
      {subTab === "channels" && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {visibleMethods.map((m) => {
            const isAuto = m.mode === "auto";
            return (
              <div
                key={m.id}
                className={`${ADMIN_CARD_CLS} p-4 flex flex-col justify-between gap-4`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1">
                      <h4 className="text-[14px] font-bold text-[#E5EDF7]">
                        {isAr ? m.name_ar : m.name_en}
                      </h4>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                            isAuto
                              ? "border-emerald-500/35 bg-emerald-500/12 text-emerald-300"
                              : "border-[#243044] bg-[#182234] text-[#94A3B8]"
                          }`}
                        >
                          {isAuto && <Zap className="w-3 h-3" />}
                          <span>
                            {isAuto
                              ? isAr
                                ? "آلي 24/7"
                                : "Auto 24/7"
                              : isAr
                                ? "يدوي"
                                : "Manual"}
                          </span>
                        </span>
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                            m.is_enabled
                              ? "border-emerald-500/35 bg-emerald-500/12 text-emerald-300"
                              : "border-[#243044] bg-[#182234] text-[#64748B]"
                          }`}
                        >
                          {m.is_enabled
                            ? isAr
                              ? "مفعّل"
                              : "Enabled"
                            : isAr
                              ? "معطّل"
                              : "Disabled"}
                        </span>
                      </div>
                    </div>
                  </div>

                  {m.id === "oxapay" ? (
                    <div
                      className={`rounded-xl border px-3 py-2 text-[12px] flex items-center gap-2 ${
                        oxapayConfigured
                          ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                          : "border-rose-500/30 bg-rose-500/10 text-rose-200"
                      }`}
                    >
                      {oxapayConfigured ? (
                        <ShieldCheck className="w-4 h-4 shrink-0" />
                      ) : (
                        <ShieldAlert className="w-4 h-4 shrink-0" />
                      )}
                      <span>
                        {oxapayConfigured
                          ? isAr
                            ? "مفتاح OxaPay مهياً وجاهز"
                            : "OxaPay key configured"
                          : isAr
                            ? "مفتاح OxaPay غير مضاف بعد"
                            : "OxaPay API key missing"}
                      </span>
                    </div>
                  ) : (
                    <p
                      dir="ltr"
                      className="rounded-xl border border-[#243044] bg-[#182234] px-3 py-2 font-mono text-[12px] text-[#94A3B8] truncate"
                    >
                      {m.account_address || (isAr ? "لم يُحدد عنوان بعد" : "No address set")}
                    </p>
                  )}

                  <div className="grid grid-cols-2 gap-2 text-[12px] text-[#94A3B8] font-mono tabular-nums">
                    <span dir="ltr">Fee: {m.fee_percent}%</span>
                    <span dir="ltr">Bonus: {m.bonus_percent}%</span>
                    <span dir="ltr">Min: ${m.min_deposit_usd}</span>
                    <span dir="ltr">Max: ${m.max_deposit_usd}</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setEditingMethodId(m.id)}
                  className={`${ADMIN_BTN_SECONDARY_CLS} w-full`}
                >
                  <Edit3 className="w-3.5 h-3.5 text-emerald-400" />
                  <span>{isAr ? "تعديل إعدادات البوابة" : "Edit Channel"}</span>
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Sub-Tab 3: Exchange Rate & Balance Adjustment */}
      {subTab === "rates" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <form
            onSubmit={handleSaveExchangeRate}
            className={`${ADMIN_CARD_CLS} p-5 space-y-4`}
          >
            <h3 className="text-[14px] font-bold text-[#E5EDF7] flex items-center gap-2">
              <RefreshCw className="w-4 h-4 text-emerald-400" />
              <span>{isAr ? "سعر صرف الدولار (USD → SYP)" : "Live Exchange Rate"}</span>
            </h3>
            <div className="flex gap-2.5">
              <input
                type="number"
                step="1"
                min="1"
                dir="ltr"
                required
                value={rateInput}
                onChange={(e) => setRateInput(e.target.value)}
                className={`${ADMIN_INPUT_CLS} font-mono`}
              />
              <button
                type="submit"
                disabled={savingRate}
                className={ADMIN_BTN_PRIMARY_CLS}
              >
                {savingRate ? "..." : isAr ? "حفظ" : "Save"}
              </button>
            </div>
          </form>

          <form
            onSubmit={handleManualAdjust}
            className={`${ADMIN_CARD_CLS} p-5 space-y-4`}
          >
            <h3 className="text-[14px] font-bold text-[#E5EDF7] flex items-center gap-2">
              <Wallet className="w-4 h-4 text-emerald-400" />
              <span>{isAr ? "تعديل رصيد عميل يدوياً (بسبب موثق)" : "Manual Balance Adjustment"}</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <select
                value={adjUserId}
                onChange={(e) => setAdjUserId(e.target.value)}
                className={`${ADMIN_INPUT_CLS} sm:col-span-2`}
              >
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.email} (${u.balance_usd.toFixed(2)})
                  </option>
                ))}
              </select>
              <input
                type="number"
                step="0.01"
                required
                dir="ltr"
                value={adjAmount}
                onChange={(e) => setAdjAmount(e.target.value)}
                placeholder="+10 or -5"
                className={`${ADMIN_INPUT_CLS} font-mono`}
              />
            </div>
            <div className="flex gap-2.5">
              <input
                type="text"
                required
                value={adjReason}
                onChange={(e) => setAdjReason(e.target.value)}
                placeholder={isAr ? "السبب الإلزامي للتعديل..." : "Mandatory audit reason..."}
                className={ADMIN_INPUT_CLS}
              />
              <button
                type="submit"
                disabled={savingAdj}
                className={ADMIN_BTN_PRIMARY_CLS}
              >
                {savingAdj ? "..." : isAr ? "تنفيذ" : "Apply"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Payment Channel Edit Drawer */}
      <AdminDrawer
        open={Boolean(activeChannel)}
        onClose={() => setEditingMethodId(null)}
        title={
          activeChannel
            ? isAr
              ? `تعديل بوابة: ${activeChannel.name_ar}`
              : `Edit Channel: ${activeChannel.name_en}`
            : ""
        }
        footer={
          <div className="flex justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setEditingMethodId(null)}
              className={ADMIN_BTN_SECONDARY_CLS}
            >
              {isAr ? "إلغاء" : "Cancel"}
            </button>
            <button
              type="submit"
              form="admin-payment-channel-form"
              disabled={!activeChannel || savingMethodId === activeChannel.id}
              className={ADMIN_BTN_PRIMARY_CLS}
            >
              {savingMethodId === activeChannel?.id && (
                <Loader2 className="w-4 h-4 animate-spin" />
              )}
              <span>{isAr ? "حفظ البوابة" : "Save Channel"}</span>
            </button>
          </div>
        }
      >
        {activeChannel && (
          <form
            id="admin-payment-channel-form"
            onSubmit={handleSaveMethod}
            className="space-y-4"
          >
            <div className={`${ADMIN_SUBCARD_CLS} p-4 space-y-4`}>
              <label className="inline-flex items-center gap-2 text-[13px] font-semibold text-[#E5EDF7] cursor-pointer">
                <input
                  type="checkbox"
                  checked={activeChannel.is_enabled}
                  onChange={(e) =>
                    setMethodEdits((prev) => ({
                      ...prev,
                      [activeChannel.id]: {
                        ...activeChannel,
                        is_enabled: e.target.checked,
                      },
                    }))
                  }
                  className="accent-emerald-500 w-4 h-4"
                />
                <span>
                  {isAr ? "تفعيل هذه البوابة للعملاء" : "Enable payment channel"}
                </span>
              </label>

              {activeChannel.id !== "oxapay" && (
                <div className="space-y-1.5">
                  <label className="text-[12px] text-[#94A3B8] block">
                    {isAr ? "عنوان المحفظة / رقم الاستلام" : "Wallet / Account Address"}
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    value={activeChannel.account_address}
                    onChange={(e) =>
                      setMethodEdits((prev) => ({
                        ...prev,
                        [activeChannel.id]: {
                          ...activeChannel,
                          account_address: e.target.value,
                        },
                      }))
                    }
                    className={`${ADMIN_INPUT_CLS} font-mono`}
                  />
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[12px] text-[#94A3B8] block">Fee %</label>
                  <input
                    type="number"
                    step="0.1"
                    dir="ltr"
                    value={activeChannel.fee_percent}
                    onChange={(e) =>
                      setMethodEdits((prev) => ({
                        ...prev,
                        [activeChannel.id]: {
                          ...activeChannel,
                          fee_percent: Number(e.target.value),
                        },
                      }))
                    }
                    className={`${ADMIN_INPUT_CLS} font-mono`}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[12px] text-[#94A3B8] block">Bonus %</label>
                  <input
                    type="number"
                    step="0.1"
                    dir="ltr"
                    value={activeChannel.bonus_percent}
                    onChange={(e) =>
                      setMethodEdits((prev) => ({
                        ...prev,
                        [activeChannel.id]: {
                          ...activeChannel,
                          bonus_percent: Number(e.target.value),
                        },
                      }))
                    }
                    className={`${ADMIN_INPUT_CLS} font-mono`}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[12px] text-[#94A3B8] block">Min ($)</label>
                  <input
                    type="number"
                    dir="ltr"
                    value={activeChannel.min_deposit_usd}
                    onChange={(e) =>
                      setMethodEdits((prev) => ({
                        ...prev,
                        [activeChannel.id]: {
                          ...activeChannel,
                          min_deposit_usd: Number(e.target.value),
                        },
                      }))
                    }
                    className={`${ADMIN_INPUT_CLS} font-mono`}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[12px] text-[#94A3B8] block">Max ($)</label>
                  <input
                    type="number"
                    dir="ltr"
                    value={activeChannel.max_deposit_usd}
                    onChange={(e) =>
                      setMethodEdits((prev) => ({
                        ...prev,
                        [activeChannel.id]: {
                          ...activeChannel,
                          max_deposit_usd: Number(e.target.value),
                        },
                      }))
                    }
                    className={`${ADMIN_INPUT_CLS} font-mono`}
                  />
                </div>
              </div>
            </div>
          </form>
        )}
      </AdminDrawer>
    </div>
  );
}
