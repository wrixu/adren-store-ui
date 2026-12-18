"use client";

import React, { useState } from "react";
import { AlertTriangle, ArrowLeft, ReceiptText, Users, Wallet } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { AdminShell, type AdminTabId } from "@/components/admin/AdminShell";
import { ADMIN_CARD_CLS, ADMIN_SUBCARD_CLS } from "@/components/admin/AdminUi";
import {
  AdminCatalogTab,
  AdminVaultTab,
} from "@/components/admin/AdminCatalogVaultTabs";
import {
  AdminFinanceTab,
  AdminOrdersTab,
} from "@/components/admin/AdminOpsFinanceTabs";
import {
  AdminSettingsTab,
  AdminUsersSupportTab,
} from "@/components/admin/AdminUsersSettingsTabs";
import { SupplierHealthBanner } from "@/components/admin/SupplierHealthBanner";
import type { getAdminDashboardData } from "@/lib/data/admin";

type AdminDashboardPayload = Awaited<ReturnType<typeof getAdminDashboardData>>;

export function AdminDashboardClient({
  data,
  initialTab = "overview",
  currentUserId,
}: {
  data: AdminDashboardPayload;
  initialTab?: AdminTabId;
  currentUserId: string;
}) {
  const { lang } = useStore();
  const isAr = lang === "ar";

  const [tab, setTab] = useState<AdminTabId>(initialTab);

  const handleSelectTab = (nextTab: AdminTabId) => {
    setTab(nextTab);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      if (nextTab === "overview") {
        url.searchParams.delete("tab");
      } else {
        url.searchParams.set("tab", nextTab);
      }
      window.history.replaceState(null, "", url.toString());
    }
  };

  const adminEmail =
    data.emailById[currentUserId] ||
    data.users.find((u) => u.id === currentUserId)?.email ||
    "admin@adren.store";

  const kpis = [
    {
      label: isAr ? "إيداعات اليوم" : "Today Deposits",
      value: `$${data.analytics.todaysDepositsUsd.toFixed(2)}`,
      accent: "text-emerald-400",
    },
    {
      label: isAr ? "إجمالي المبيعات" : "Total Revenue",
      value: `$${data.analytics.totalRevenueUsd.toFixed(2)}`,
      accent: "text-[#E5EDF7]",
    },
    {
      label: isAr ? "صافي الربح" : "Net Profit",
      value: `$${data.analytics.netProfitUsd.toFixed(2)}`,
      accent: "text-emerald-400",
    },
    {
      label: isAr ? "طلبات بانتظار التنفيذ" : "Pending Orders",
      value: String(data.analytics.pendingOrdersCount),
      accent: "text-[#E5EDF7]",
    },
    {
      label: isAr ? "إيداعات بانتظار المراجعة" : "Pending Deposits",
      value: String(data.analytics.pendingDepositsCount),
      accent: "text-[#E5EDF7]",
    },
    {
      label: isAr ? "إجمالي المستخدمين" : "Registered Users",
      value: String(data.analytics.totalUsersCount),
      accent: "text-[#94A3B8]",
    },
  ];

  return (
    <AdminShell
      activeTab={tab}
      onSelectTab={handleSelectTab}
      pendingOrdersCount={data.analytics.pendingOrdersCount}
      pendingDepositsCount={data.analytics.pendingDepositsCount}
      openTicketsCount={data.analytics.openTicketsCount}
      adminEmail={adminEmail}
    >
      {tab === "overview" && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3">
            {kpis.map((kpi) => (
              <div key={kpi.label} className={`${ADMIN_CARD_CLS} p-4`}>
                <span className="block text-[12px] text-[#94A3B8]">
                  {kpi.label}
                </span>
                <span
                  dir="ltr"
                  className={`font-display text-lg sm:text-xl font-bold tabular-nums mt-1.5 block ${kpi.accent}`}
                >
                  {kpi.value}
                </span>
              </div>
            ))}
          </div>

          <SupplierHealthBanner
            initialHealth={data.supplierHealth.bulkepin}
            webhookSecretConfigured={
              data.envReadiness.bulkEpinWebhookSecretConfigured
            }
            lang={lang}
          />

          {/* Quick Daily Queues Summary */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            <button
              type="button"
              onClick={() => handleSelectTab("orders")}
              className={`${ADMIN_CARD_CLS} p-4 text-start hover:border-[#334155] transition-colors flex items-center justify-between gap-3`}
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/12 border border-emerald-500/30 text-emerald-400 flex items-center justify-center">
                  <ReceiptText className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-[13px] font-bold text-[#E5EDF7]">
                    {isAr ? "طابور الطلبات" : "Orders Queue"}
                  </p>
                  <p className="text-[12px] text-[#94A3B8]">
                    {data.analytics.pendingOrdersCount}{" "}
                    {isAr ? "بانتظار المعالجة" : "pending review"}
                  </p>
                </div>
              </div>
              <ArrowLeft className="w-4 h-4 text-[#64748B] ltr:rotate-180" />
            </button>

            <button
              type="button"
              onClick={() => handleSelectTab("finance")}
              className={`${ADMIN_CARD_CLS} p-4 text-start hover:border-[#334155] transition-colors flex items-center justify-between gap-3`}
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/12 border border-emerald-500/30 text-emerald-400 flex items-center justify-center">
                  <Wallet className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-[13px] font-bold text-[#E5EDF7]">
                    {isAr ? "الإيداعات المعلقة" : "Pending Deposits"}
                  </p>
                  <p className="text-[12px] text-[#94A3B8]">
                    {data.analytics.pendingDepositsCount}{" "}
                    {isAr ? "بانتظار الاعتماد" : "awaiting approval"}
                  </p>
                </div>
              </div>
              <ArrowLeft className="w-4 h-4 text-[#64748B] ltr:rotate-180" />
            </button>

            <button
              type="button"
              onClick={() => handleSelectTab("users")}
              className={`${ADMIN_CARD_CLS} p-4 text-start hover:border-[#334155] transition-colors flex items-center justify-between gap-3`}
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/12 border border-emerald-500/30 text-emerald-400 flex items-center justify-center">
                  <Users className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-[13px] font-bold text-[#E5EDF7]">
                    {isAr ? "تذاكر الدعم" : "Support Tickets"}
                  </p>
                  <p className="text-[12px] text-[#94A3B8]">
                    {data.analytics.openTicketsCount}{" "}
                    {isAr ? "تذكرة مفتوحة" : "open tickets"}
                  </p>
                </div>
              </div>
              <ArrowLeft className="w-4 h-4 text-[#64748B] ltr:rotate-180" />
            </button>
          </div>

          {data.analytics.lowStockAlerts.length > 0 && (
            <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-5 space-y-3">
              <div className="flex items-center gap-2 text-[14px] font-bold text-rose-200">
                <AlertTriangle className="w-4 h-4 text-rose-400" />
                <span>
                  {isAr
                    ? `تنبيهات انخفاض المخزون (${data.analytics.lowStockAlerts.length})`
                    : `Low Stock Alerts (${data.analytics.lowStockAlerts.length})`}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {data.analytics.lowStockAlerts.map((item, idx) => (
                  <div
                    key={idx}
                    className={`${ADMIN_SUBCARD_CLS} px-3.5 py-2.5 flex items-center justify-between text-[12px]`}
                  >
                    <span className="text-[#E5EDF7] truncate">
                      {isAr ? item.productNameAr : item.productNameEn} (
                      {item.packageLabel})
                    </span>
                    <span
                      dir="ltr"
                      className="font-mono font-bold text-rose-400 tabular-nums shrink-0"
                    >
                      {item.stock}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {tab === "orders" && <AdminOrdersTab orders={data.orders} />}

      {tab === "finance" && (
        <AdminFinanceTab
          deposits={data.deposits}
          paymentMethods={data.paymentMethods}
          settings={data.settings}
          users={data.users}
          oxapayConfigured={data.envReadiness.oxapayConfigured}
        />
      )}

      {tab === "catalog" && (
        <AdminCatalogTab
          categories={data.categories}
          products={data.products}
          supplierHealth={data.supplierHealth.bulkepin}
        />
      )}

      {tab === "vault" && (
        <AdminVaultTab
          products={data.products}
          digitalCodes={data.digitalCodes}
        />
      )}

      {tab === "users" && (
        <AdminUsersSupportTab
          users={data.users}
          currentUserId={currentUserId}
          auditLogs={data.auditLogs}
          tickets={data.tickets}
          messagesByTicket={data.messagesByTicket}
          emailById={data.emailById}
        />
      )}

      {tab === "settings" && <AdminSettingsTab settings={data.settings} />}
    </AdminShell>
  );
}
