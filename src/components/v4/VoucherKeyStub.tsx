"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Check, Copy, Eye, EyeOff, KeyRound, Lock } from "lucide-react";
import type { Lang } from "@/types/store";
import { useStore } from "@/context/StoreContext";

interface VoucherKeyStubProps {
  code: string;
  lang: Lang;
  onCopy?: (code: string) => void;
  compact?: boolean;
  defaultRevealed?: boolean;
}

export function VoucherKeyStub({
  code,
  lang,
  onCopy,
  compact = false,
  defaultRevealed = false,
}: VoucherKeyStubProps) {
  const { showToast } = useStore();
  const [revealed, setRevealed] = useState(defaultRevealed);
  const [justRevealed, setJustRevealed] = useState(false);
  const [copied, setCopied] = useState(false);
  const isAr = lang === "ar";

  const handleRevealToggle = () => {
    if (!revealed) {
      setRevealed(true);
      setJustRevealed(true);
      setTimeout(() => setJustRevealed(false), 750);
    } else {
      setRevealed(false);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      // ignore clipboard restrictions
    }
    setCopied(true);
    if (onCopy) {
      onCopy(code);
    } else {
      showToast(isAr ? "تم نسخ الكود الرقمي" : "Voucher key copied");
    }
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div
      className={`relative overflow-hidden rounded-xl border transition-colors duration-200 ${
        revealed
          ? "border-emerald-500/30 bg-[#070B0A]"
          : "border-white/10 bg-[#08090D]"
      } ${compact ? "px-3 py-2" : "px-3.5 py-3"}`}
      style={{
        backgroundImage: revealed
          ? "linear-gradient(135deg, rgba(16,185,129,0.08) 0%, rgba(10,12,15,0.92) 55%, rgba(5,5,7,0.98) 100%)"
          : "linear-gradient(135deg, rgba(255,255,255,0.04) 0%, rgba(12,13,18,0.92) 55%, rgba(5,5,7,0.98) 100%)",
      }}
    >
      {/* Top 1px metallic rim */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 inset-x-0 h-[1px]"
        style={{
          background: revealed
            ? "linear-gradient(90deg, transparent 5%, rgba(16,185,129,0.65) 50%, transparent 95%)"
            : "linear-gradient(90deg, transparent 5%, rgba(255,255,255,0.18) 50%, transparent 95%)",
        }}
      />

      {/* Diagonal shimmer sweep triggered on reveal */}
      {justRevealed && (
        <div
          aria-hidden="true"
          className="v4-stub-reveal-sheen pointer-events-none absolute inset-y-0 w-1/3"
          style={{
            background:
              "linear-gradient(90deg, transparent 0%, rgba(16,185,129,0.22) 50%, transparent 100%)",
          }}
        />
      )}

      <div className="relative flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0 flex items-center gap-2">
          <div
            className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 border ${
              revealed
                ? "border-emerald-500/30 bg-emerald-500/15 text-emerald-400"
                : "border-white/10 bg-white/[0.04] text-zinc-400"
            }`}
          >
            {revealed ? (
              <KeyRound className="w-3.5 h-3.5" />
            ) : (
              <Lock className="w-3 h-3" />
            )}
          </div>

          <div className="min-w-0">
            <div className="text-[10px] text-zinc-400 leading-tight">
              {revealed
                ? isAr
                  ? "مفتاح رقمي جاهز"
                  : "Digital key unlocked"
                : isAr
                ? "مقفل لحماية الكود"
                : "Shielded digital key"}
            </div>
            {revealed ? (
              <motion.code
                key="revealed-key"
                initial={{ opacity: 0, y: 2 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2 }}
                dir="ltr"
                className={`block font-mono font-bold text-emerald-300 tracking-wider select-all [unicode-bidi:isolate] ${
                  compact ? "text-xs" : "text-xs sm:text-sm"
                }`}
              >
                {code}
              </motion.code>
            ) : (
              <div
                dir="ltr"
                className={`font-mono font-semibold text-zinc-500 tracking-[0.2em] select-none [unicode-bidi:isolate] ${
                  compact ? "text-[11px]" : "text-xs"
                }`}
              >
                ••••-••••-••••-••••
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <motion.button
            type="button"
            whileTap={{ scale: 0.94 }}
            onClick={handleRevealToggle}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors ${
              revealed
                ? "border-white/10 bg-white/[0.04] text-zinc-300 hover:bg-white/[0.08]"
                : "border-emerald-500/35 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25"
            }`}
          >
            {revealed ? (
              <>
                <EyeOff className="w-3 h-3" />
                <span>{isAr ? "إخفاء" : "Hide"}</span>
              </>
            ) : (
              <>
                <Eye className="w-3 h-3" />
                <span>{isAr ? "كشف الكود" : "Reveal Key"}</span>
              </>
            )}
          </motion.button>

          {revealed && (
            <motion.button
              type="button"
              whileTap={{ scale: 0.94 }}
              animate={copied ? { scale: [1, 1.07, 1] } : { scale: 1 }}
              transition={{ duration: 0.22 }}
              onClick={handleCopy}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                copied
                  ? "border-emerald-500/40 bg-emerald-500/20 text-emerald-300"
                  : "border-white/12 bg-white/[0.05] text-white hover:bg-white/[0.1]"
              }`}
            >
              {copied ? (
                <>
                  <Check className="w-3 h-3 text-emerald-400" />
                  <span>{isAr ? "تم النسخ" : "Copied"}</span>
                </>
              ) : (
                <>
                  <Copy className="w-3 h-3" />
                  <span>{isAr ? "نسخ" : "Copy"}</span>
                </>
              )}
            </motion.button>
          )}
        </div>
      </div>
    </div>
  );
}
