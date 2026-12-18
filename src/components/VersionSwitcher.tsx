"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Layers, ChevronUp, ChevronDown, LayoutGrid } from "lucide-react";
import { useStore } from "@/context/StoreContext";

const VERSIONS = [
  {
    href: "/v1",
    code: "V1",
    labelAr: "الخزنة الزمردية",
    labelEn: "Emerald Vault",
    dotClass: "bg-emerald-500",
  },
  {
    href: "/v2",
    code: "V2",
    labelAr: "أونيكس أحادي",
    labelEn: "Monochrome Onyx",
    dotClass: "bg-white",
  },
  {
    href: "/v3",
    code: "V3",
    labelAr: "السبج والقرمزي",
    labelEn: "Obsidian Crimson",
    dotClass: "bg-rose-600",
  },
  {
    href: "/v4",
    code: "V4",
    labelAr: "أوبسيديان الداكن",
    labelEn: "Obsidian Noir",
    dotClass: "bg-white",
  },
];

export function VersionSwitcher() {
  const pathname = usePathname();
  const { lang } = useStore();
  const [expanded, setExpanded] = useState(false);

  const active = VERSIONS.find((v) => pathname.startsWith(v.href));
  const isHome = pathname === "/";

  if (isHome) {
    return null;
  }

  return (
    <div
      className="fixed bottom-[74px] start-3 md:bottom-5 md:start-auto md:end-5 z-40 flex flex-col items-start md:items-end gap-2"
      dir={lang === "ar" ? "rtl" : "ltr"}
    >
      {expanded && (
        <div className="w-56 rounded-2xl border border-white/10 bg-[#0E1015]/95 backdrop-blur-xl p-1.5 shadow-2xl">
          <div className="flex items-center justify-between px-2.5 py-1.5 border-b border-white/[0.06] mb-1">
            <span className="text-[11px] font-medium text-zinc-400">
              {lang === "ar" ? "مقارنة التصاميم" : "Switch Concept"}
            </span>
            <Link
              href="/"
              onClick={() => setExpanded(false)}
              className="inline-flex items-center gap-1 text-[11px] text-zinc-300 hover:text-white transition-colors"
            >
              <LayoutGrid className="w-3 h-3" />
              <span>{lang === "ar" ? "الرئيسية" : "Index"}</span>
            </Link>
          </div>
          <div className="flex flex-col gap-1">
            {VERSIONS.map((item) => {
              const isCurrent = pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setExpanded(false)}
                  className={`flex items-center justify-between rounded-xl px-2.5 py-2 text-xs transition-colors ${
                    isCurrent
                      ? "bg-white/10 text-white font-semibold"
                      : "text-zinc-400 hover:bg-white/[0.05] hover:text-zinc-100"
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <span className={`h-2 w-2 rounded-full ${item.dotClass}`} />
                    <span>{lang === "ar" ? item.labelAr : item.labelEn}</span>
                  </span>
                  <span className="font-mono text-[11px] text-zinc-400">
                    {item.code}
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        aria-label="Toggle design version switcher"
        className="flex items-center gap-1.5 rounded-full border border-white/12 bg-[#0F1420]/90 px-2.5 py-1.5 text-[11px] font-medium text-zinc-100 shadow-lg opacity-90 hover:opacity-100 transition-all hover:border-white/25 hover:bg-[#171A22] active:scale-95"
      >
        <Layers className="w-3.5 h-3.5 text-zinc-400" />
        <span className="flex items-center gap-1.5">
          {active && (
            <span className={`h-1.5 w-1.5 rounded-full ${active.dotClass}`} />
          )}
          <span className="font-mono font-semibold">{active?.code ?? "UI"}</span>
        </span>
        <span className="hidden sm:inline text-zinc-400 text-[11px]">
          · {lang === "ar" ? active?.labelAr : active?.labelEn}
        </span>
        {expanded ? (
          <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
        ) : (
          <ChevronUp className="w-3.5 h-3.5 text-zinc-400" />
        )}
      </button>
    </div>
  );
}
