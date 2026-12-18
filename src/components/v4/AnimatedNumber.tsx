"use client";

import React, { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { useStore } from "@/context/StoreContext";

interface AnimatedPriceProps {
  usd: number;
  className?: string;
  mode?: "full" | "value-only";
}

/**
 * Smoothly rolls/morphs numeric values on USD <-> SYP switch or balance changes.
 * Runs a lightweight 280ms rAF interpolation ONLY during value transitions.
 */
export function AnimatedPrice({
  usd,
  className = "",
  mode = "full",
}: AnimatedPriceProps) {
  const { currency, exchangeRate, lang } = useStore();
  const prefersReduced = useReducedMotion();

  const targetNumeric =
    currency === "USD" ? usd : Math.round(usd * exchangeRate);
  const [displayNum, setDisplayNum] = useState<number>(targetNumeric);
  const prevRef = useRef<number>(targetNumeric);

  useEffect(() => {
    const startVal = prevRef.current;
    const endVal = targetNumeric;

    if (prefersReduced || startVal === endVal) {
      prevRef.current = endVal;
      return;
    }

    let rafId = 0;
    const duration = 280;
    const startTime = performance.now();

    const step = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const current = startVal + (endVal - startVal) * eased;
      setDisplayNum(current);

      if (t < 1) {
        rafId = requestAnimationFrame(step);
      } else {
        prevRef.current = endVal;
        setDisplayNum(endVal);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [targetNumeric, prefersReduced]);

  const shownNum = prefersReduced ? targetNumeric : displayNum;
  const formatted =
    currency === "USD"
      ? shownNum.toFixed(2)
      : Math.round(shownNum).toLocaleString("en-US");

  if (mode === "value-only") {
    return (
      <span className={`tabular-nums ${className}`}>
        {currency === "USD" ? `$${formatted}` : formatted}
      </span>
    );
  }

  return (
    <span className={`tabular-nums ${className}`}>
      {currency === "USD"
        ? `$${formatted}`
        : `${formatted} ${lang === "ar" ? "ل.س" : "SYP"}`}
    </span>
  );
}
