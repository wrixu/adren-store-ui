"use client";

import React, { useEffect } from "react";
import { X } from "lucide-react";

export const ADMIN_CARD_CLS =
  "rounded-2xl border border-[#243044] bg-[#111827]";

export const ADMIN_SUBCARD_CLS =
  "rounded-xl border border-[#243044] bg-[#182234]";

export const ADMIN_INPUT_CLS =
  "w-full rounded-xl border border-[#243044] bg-[#182234] px-3.5 py-2.5 text-[13px] text-[#E5EDF7] placeholder:text-[#64748B] outline-none focus:border-emerald-500/70 transition-colors";

export const ADMIN_BTN_PRIMARY_CLS =
  "rounded-xl bg-emerald-500 hover:bg-emerald-600 text-[#052E16] font-bold text-[13px] px-4 py-2.5 inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed";

export const ADMIN_BTN_SECONDARY_CLS =
  "rounded-xl border border-[#334155] bg-[#1E293B] hover:bg-[#273549] text-[#E5EDF7] font-semibold text-[13px] px-3.5 py-2 inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50";

export const ADMIN_BTN_DANGER_CLS =
  "rounded-xl border border-rose-500/35 bg-rose-500/12 hover:bg-rose-500/20 text-rose-200 font-semibold text-[13px] px-3.5 py-2 inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50";

export function AdminDrawer({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
  maxWidthClass = "max-w-xl",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  maxWidthClass?: string;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/70"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full ${maxWidthClass} h-full bg-[#111827] border-s border-[#243044] text-[#E5EDF7] shadow-2xl flex flex-col overflow-hidden`}
      >
        <div className="px-5 py-4 border-b border-[#243044] bg-[#131B29] flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <h2 className="text-[15px] font-bold text-[#E5EDF7] truncate">
              {title}
            </h2>
            {subtitle && (
              <p className="text-[13px] text-[#94A3B8] truncate mt-0.5">
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-9 h-9 rounded-xl border border-[#243044] bg-[#182234] hover:bg-[#1E293B] text-[#94A3B8] hover:text-[#E5EDF7] inline-flex items-center justify-center shrink-0 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5">
          {children}
        </div>

        {footer && (
          <div className="px-5 py-3.5 border-t border-[#243044] bg-[#131B29] shrink-0">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

export function AdminModal({
  open,
  onClose,
  title,
  subtitle,
  children,
  maxWidthClass = "max-w-lg",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  maxWidthClass?: string;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/75"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full ${maxWidthClass} max-h-[88vh] rounded-2xl border border-[#243044] bg-[#111827] text-[#E5EDF7] shadow-2xl flex flex-col overflow-hidden`}
      >
        <div className="px-5 py-4 border-b border-[#243044] bg-[#131B29] flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <h3 className="text-[15px] font-bold text-[#E5EDF7] truncate">
              {title}
            </h3>
            {subtitle && (
              <p className="text-[13px] text-[#94A3B8] truncate mt-0.5">
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-9 h-9 rounded-xl border border-[#243044] bg-[#182234] hover:bg-[#1E293B] text-[#94A3B8] hover:text-[#E5EDF7] inline-flex items-center justify-center shrink-0 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-5">{children}</div>
      </div>
    </div>
  );
}
