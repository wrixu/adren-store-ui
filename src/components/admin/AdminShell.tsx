"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  BarChart3,
  Boxes,
  Globe,
  KeyRound,
  Menu,
  ReceiptText,
  Settings,
  ShieldCheck,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { AdrenLogo } from "@/components/AdrenLogo";

export type AdminTabId =
  | "overview"
  | "orders"
  | "finance"
  | "catalog"
  | "vault"
  | "users"
  | "settings";

interface NavGroup {
  groupLabelAr: string;
  groupLabelEn: string;
  items: Array<{
    id: AdminTabId;
    labelAr: string;
    labelEn: string;
    icon: React.ComponentType<{ className?: string }>;
    badgeCount?: number;
  }>;
}

export function AdminShell({
  activeTab,
  onSelectTab,
  pendingOrdersCount,
  pendingDepositsCount,
  openTicketsCount,
  adminEmail,
  children,
}: {
  activeTab: AdminTabId;
  onSelectTab: (tab: AdminTabId) => void;
  pendingOrdersCount: number;
  pendingDepositsCount: number;
  openTicketsCount: number;
  adminEmail: string;
  children: React.ReactNode;
}) {
  const { lang, toggleLang } = useStore();
  const isAr = lang === "ar";
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navGroups: NavGroup[] = [
    {
      groupLabelAr: "العمليات اليومية",
      groupLabelEn: "Daily Operations",
      items: [
        {
          id: "overview",
          labelAr: "نظرة عامة",
          labelEn: "Overview",
          icon: BarChart3,
        },
        {
          id: "orders",
          labelAr: "الطلبات",
          labelEn: "Orders",
          icon: ReceiptText,
          badgeCount: pendingOrdersCount,
        },
        {
          id: "finance",
          labelAr: "المالية والإيداعات",
          labelEn: "Finance & Deposits",
          icon: Wallet,
          badgeCount: pendingDepositsCount,
        },
        {
          id: "users",
          labelAr: "العملاء والدعم",
          labelEn: "Users & Support",
          icon: Users,
          badgeCount: openTicketsCount,
        },
      ],
    },
    {
      groupLabelAr: "المتجر والمخزون",
      groupLabelEn: "Store & Inventory",
      items: [
        {
          id: "catalog",
          labelAr: "الكتالوج والباقات",
          labelEn: "Catalog & Packages",
          icon: Boxes,
        },
        {
          id: "vault",
          labelAr: "خزنة الأكواد",
          labelEn: "Code Vault",
          icon: KeyRound,
        },
      ],
    },
    {
      groupLabelAr: "النظام",
      groupLabelEn: "System",
      items: [
        {
          id: "settings",
          labelAr: "الإعدادات",
          labelEn: "Settings",
          icon: Settings,
        },
      ],
    },
  ];

  const allItems = navGroups.flatMap((g) => g.items);
  const currentMeta = allItems.find((i) => i.id === activeTab) || allItems[0];

  const handleNavClick = (tabId: AdminTabId) => {
    onSelectTab(tabId);
    setMobileMenuOpen(false);
  };

  const renderSidebarBody = () => (
    <div className="flex flex-col h-full">
      {/* Brand Header */}
      <div className="px-4 py-4 border-b border-[#243044] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl border border-emerald-500/30 bg-[#182234] flex items-center justify-center shrink-0">
            <AdrenLogo className="w-5 h-5 text-emerald-400" />
          </div>
          <div className="min-w-0">
            <span className="block text-[13px] font-bold text-[#E5EDF7] truncate">
              {isAr ? "إدارة أدرين" : "ADREN Admin"}
            </span>
            <span className="block text-[11px] font-mono text-emerald-400 truncate">
              OPS CONSOLE
            </span>
          </div>
        </div>
        {mobileMenuOpen && (
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden w-8 h-8 rounded-lg border border-[#243044] bg-[#182234] text-[#94A3B8] inline-flex items-center justify-center"
            aria-label="Close navigation"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Navigation Groups */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {navGroups.map((group) => (
          <div key={group.groupLabelEn} className="space-y-1.5">
            <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
              {isAr ? group.groupLabelAr : group.groupLabelEn}
            </p>
            <div className="space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavClick(item.id)}
                    className={`w-full rounded-xl px-3 py-2.5 text-[13px] font-medium flex items-center justify-between gap-2 transition-colors ${
                      active
                        ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/35 font-semibold"
                        : "text-[#94A3B8] hover:text-[#E5EDF7] hover:bg-[#182234] border border-transparent"
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          active ? "text-emerald-400" : "text-[#64748B]"
                        }`}
                      />
                      <span className="truncate">
                        {isAr ? item.labelAr : item.labelEn}
                      </span>
                    </span>
                    {item.badgeCount !== undefined && item.badgeCount > 0 && (
                      <span
                        dir="ltr"
                        className={`rounded-full px-2 py-0.5 text-[11px] font-mono font-bold tabular-nums shrink-0 ${
                          active
                            ? "bg-emerald-500 text-[#052E16]"
                            : "bg-[#182234] border border-[#243044] text-emerald-400"
                        }`}
                      >
                        {item.badgeCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Sidebar Footer */}
      <div className="p-3 border-t border-[#243044] bg-[#131B29] space-y-2.5">
        <div className="rounded-xl border border-[#243044] bg-[#182234] px-3 py-2.5 space-y-1">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/12 px-2 py-0.5 text-[11px] font-semibold text-emerald-300">
              <ShieldCheck className="w-3 h-3" />
              <span>2FA ✓</span>
            </span>
            <Link
              href="/admin/security"
              className="text-[11px] text-[#94A3B8] hover:text-[#E5EDF7] underline"
            >
              {isAr ? "الأمان" : "Security"}
            </Link>
          </div>
          <p
            dir="ltr"
            className="text-[12px] font-mono text-[#E5EDF7] truncate"
            title={adminEmail}
          >
            {adminEmail}
          </p>
        </div>

        <Link
          href="/"
          className="w-full rounded-xl border border-[#334155] bg-[#1E293B] hover:bg-[#273549] px-3 py-2 text-[13px] font-semibold text-[#E5EDF7] flex items-center justify-between transition-colors"
        >
          <span>{isAr ? "العودة للمتجر" : "Back to Store"}</span>
          <ArrowUpRight className="w-4 h-4 text-emerald-400" />
        </Link>
      </div>
    </div>
  );

  return (
    <div className="min-h-dvh bg-[#0B0F17] text-[#E5EDF7] flex">
      {/* Desktop Sticky Right-Hand RTL Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-e border-[#243044] bg-[#111827] sticky top-0 h-dvh">
        {renderSidebarBody()}
      </aside>

      {/* Mobile Collapsible Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex bg-black/75"
          onClick={() => setMobileMenuOpen(false)}
        >
          <aside
            onClick={(e) => e.stopPropagation()}
            className="w-72 max-w-[85vw] h-full bg-[#111827] border-e border-[#243044] shadow-2xl"
          >
            {renderSidebarBody()}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 border-b border-[#243044] bg-[#111827] px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden w-9 h-9 rounded-xl border border-[#243044] bg-[#182234] hover:bg-[#1E293B] text-[#E5EDF7] inline-flex items-center justify-center shrink-0"
              aria-label={isAr ? "القائمة" : "Open menu"}
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="min-w-0 flex items-center gap-2">
              <currentMeta.icon className="w-4 h-4 text-emerald-400 shrink-0 hidden sm:block" />
              <h1 className="text-[15px] sm:text-base font-bold text-[#E5EDF7] truncate">
                {isAr ? currentMeta.labelAr : currentMeta.labelEn}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleLang}
              className="rounded-xl border border-[#334155] bg-[#1E293B] hover:bg-[#273549] px-3 py-1.5 text-[12px] font-semibold text-[#E5EDF7] inline-flex items-center gap-1.5 transition-colors"
            >
              <Globe className="w-3.5 h-3.5 text-emerald-400" />
              <span>{isAr ? "EN" : "العربية"}</span>
            </button>
            <Link
              href="/"
              className="lg:hidden rounded-xl border border-[#334155] bg-[#1E293B] hover:bg-[#273549] px-2.5 py-1.5 text-[12px] font-semibold text-[#E5EDF7] inline-flex items-center gap-1"
            >
              <span>{isAr ? "المتجر" : "Store"}</span>
              <ArrowUpRight className="w-3.5 h-3.5 text-emerald-400" />
            </Link>
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-6 py-5 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
