"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  BarChart3,
  Boxes,
  KeyRound,
  ReceiptText,
  Settings,
  ShieldCheck,
  Users,
  Wallet,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { StoreShell } from "@/components/layout/StoreShell";
import { AdminCatalogTab, AdminVaultTab } from "@/components/admin/AdminCatalogVaultTabs";
import { AdminFinanceTab, AdminOrdersTab } from "@/components/admin/AdminOpsFinanceTabs";
import { SupplierHealthBanner } from "@/components/admin/SupplierHealthBanner";
import {
  AdminSettingsTab,
  AdminUsersSupportTab,
} from "@/components/admin/AdminUsersSettingsTabs";
import type { getAdminDashboardData } from "@/lib/data/admin";

type AdminDashboardPayload = Awaited<ReturnType<typeof getAdminDashboardData>>;

type AdminTabId =
  | "overview"
  | "orders"
  | "finance"
  | "catalog"
  | "vault"
  | "users"
  | "settings";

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

  const tabs = [
    { id: "overview" as const, label: isAr ? "نظرة عامة" : "Overview", icon: BarChart3 },
    {
      id: "orders" as const,
      label: `${isAr ? "الطلبات" : "Orders"} (${data.analytics.pendingOrdersCount})`,
      icon: ReceiptText,
    },
    {
      id: "finance" as const,
      label: `${isAr ? "المالية والإيداعات" : "Finance"} (${data.analytics.pendingDepositsCount})`,
      icon: Wallet,
    },
    { id: "catalog" as const, label: isAr ? "الكتالوج" : "Catalog", icon: Boxes },
    { id: "vault" as const, label: isAr ? "خزنة الأكواد" : "Code Vault", icon: KeyRound },
    {
      id: "users" as const,
      label: `${isAr ? "العملاء والدعم" : "Users & Support"} (${data.analytics.openTicketsCount})`,
      icon: Users,
    },
    { id: "settings" as const, label: isAr ? "الإعدادات" : "Settings", icon: Settings },
  ];

  const kpis = [
    {
      label: isAr ? "إيداعات اليوم" : "Today Deposits",
      value: `$${data.analytics.todaysDepositsUsd.toFixed(2)}`,
      accent: "text-emerald-400",
    },
    {
      label: isAr ? "إجمالي المبيعات" : "Total Revenue",
      value: `$${data.analytics.totalRevenueUsd.toFixed(2)}`,
      accent: "text-white",
    },
    {
      label: isAr ? "صافي الربح" : "Net Profit",
      value: `$${data.analytics.netProfitUsd.toFixed(2)}`,
      accent: "text-emerald-400",
    },
    {
      label: isAr ? "طلبات بانتظار التنفيذ" : "Pending Orders",
      value: String(data.analytics.pendingOrdersCount),
      accent: "text-white",
    },
    {
      label: isAr ? "إيداعات بانتظار المراجعة" : "Pending Deposits",
      value: String(data.analytics.pendingDepositsCount),
      accent: "text-white",
    },
    {
      label: isAr ? "إجمالي المستخدمين" : "Registered Users",
      value: String(data.analytics.totalUsersCount),
      accent: "text-zinc-200",
    },
  ];

  return (
    <StoreShell>
      <div className="space-y-5">
        <div className="rounded-2xl border border-emerald-500/25 bg-[#0B0B0F] p-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-mono text-emerald-400">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>ADMIN CONSOLE · AAL2 VERIFIED</span>
            </div>
            <h1 className="text-lg sm:text-xl font-bold text-white mt-0.5">
              {isAr ? "لوحة تحكم متجر أدرين" : "ADREN Command Center"}
            </h1>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {tabs.map((t) => {
              const Icon = t.icon;
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`relative rounded-xl border px-3 py-2 text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                    active
                      ? "border-transparent text-[#050507] font-bold"
                      : "border-white/[0.08] bg-[#050507] text-zinc-300 hover:border-white/25"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="admin-active-tab-pill"
                      transition={{ type: "spring", stiffness: 460, damping: 34 }}
                      className="absolute inset-0 rounded-xl bg-white -z-0"
                    />
                  )}
                  <Icon className="w-3.5 h-3.5 relative z-10" />
                  <span className="relative z-10">{t.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {tab === "overview" && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {kpis.map((kpi) => (
                <div
                  key={kpi.label}
                  className="rounded-2xl border border-white/[0.08] bg-[#0B0B0F] p-4"
                >
                  <span className="block text-[11px] text-zinc-400">
                    {kpi.label}
                  </span>
                  <span
                    dir="ltr"
                    className={`font-display text-lg sm:text-xl font-bold tabular-nums mt-1 block ${kpi.accent}`}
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

            {data.analytics.lowStockAlerts.length > 0 && (
              <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-5 space-y-3">
                <div className="flex items-center gap-2 text-sm font-bold text-rose-200">
                  <AlertTriangle className="w-4 h-4 text-rose-400" />
                  <span>
                    {isAr
                      ? `تنبيهات انخفاض المخزون (${data.analytics.lowStockAlerts.length})`
                      : `Low Stock Alerts (${data.analytics.lowStockAlerts.length})`}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {data.analytics.lowStockAlerts.map((item, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl border border-rose-500/20 bg-[#050507] px-3 py-2 flex items-center justify-between text-xs"
                    >
                      <span className="text-zinc-200 truncate">
                        {isAr ? item.productNameAr : item.productNameEn} ({item.packageLabel})
                      </span>
                      <span className="font-mono font-bold text-rose-400 tabular-nums shrink-0">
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
            webhookSecretConfigured={
              data.envReadiness.bulkEpinWebhookSecretConfigured
            }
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
      </div>
    </StoreShell>
  );
}
