"use client";

import React, { useCallback, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";

interface TactileMetallicCardProps {
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}

/**
 * Tactile metallic card wrapper with periodic diagonal shimmer sweep
 * and subtle 3D tilt + spotlight tracking on hover/touch.
 */
export function TactileMetallicCard({
  children,
  className = "",
  style,
}: TactileMetallicCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const prefersReduced = useReducedMotion();
  const [tilt, setTilt] = useState<{
    rx: number;
    ry: number;
    sx: number;
    sy: number;
    active: boolean;
  }>({ rx: 0, ry: 0, sx: 50, sy: 50, active: false });

  const updatePointer = useCallback(
    (clientX: number, clientY: number) => {
      if (prefersReduced || !cardRef.current) return;
      const rect = cardRef.current.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const px = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      const py = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
      const ry = (px - 0.5) * 7; // ±3.5 deg
      const rx = (0.5 - py) * 7;
      setTilt({
        rx,
        ry,
        sx: Math.round(px * 100),
        sy: Math.round(py * 100),
        active: true,
      });
    },
    [prefersReduced]
  );

  const resetTilt = useCallback(() => {
    setTilt((prev) => ({ ...prev, rx: 0, ry: 0, active: false }));
  }, []);

  return (
    <div
      ref={cardRef}
      onMouseMove={(e) => updatePointer(e.clientX, e.clientY)}
      onMouseLeave={resetTilt}
      onTouchMove={(e) => {
        if (e.touches[0]) {
          updatePointer(e.touches[0].clientX, e.touches[0].clientY);
        }
      }}
      onTouchEnd={resetTilt}
      style={{
        ...style,
        transform: prefersReduced
          ? undefined
          : `perspective(900px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
        transition: tilt.active
          ? "transform 80ms ease-out"
          : "transform 280ms cubic-bezier(0.22, 1, 0.36, 1)",
      }}
      className={`relative overflow-hidden ${className}`}
    >
      {/* Interactive pointer spotlight */}
      {!prefersReduced && (
        <div
          className="absolute inset-0 pointer-events-none transition-opacity duration-200"
          style={{
            opacity: tilt.active ? 1 : 0,
            background: `radial-gradient(240px circle at ${tilt.sx}% ${tilt.sy}%, rgba(16,185,129,0.14), transparent 72%)`,
          }}
        />
      )}

      {/* Periodic subtle metallic light-sheen sweep */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div
          className="adren-metallic-sheen absolute inset-y-0 w-1/3"
          style={{
            background:
              "linear-gradient(90deg, transparent, rgba(255,255,255,0.08), transparent)",
          }}
        />
      </div>

      <div className="relative z-10">{children}</div>
    </div>
  );
}
