import React from "react";
import { ThemeVersion } from "@/types/store";

interface AdrenLogoProps {
  variant?: ThemeVersion | "neutral";
  size?: number;
  className?: string;
}

/**
 * Razor-sharp geometric "A" mark for ADREN STORE.
 * Adapts cleanly to dark backgrounds across V1 (Emerald), V2 (Monochrome), and V3 (Obsidian/Crimson).
 */
export function AdrenLogo({
  variant = "neutral",
  size = 32,
  className = "",
}: AdrenLogoProps) {
  const accentColor =
    variant === "v1" || variant === "v4"
      ? "#10B981"
      : variant === "v3"
      ? "#E11D48"
      : "#FFFFFF";

  const frameFill =
    variant === "v4"
      ? "#0B0B0F"
      : variant === "v1"
      ? "#0F1722"
      : variant === "v3"
      ? "#14141A"
      : "#131316";

  const frameStroke =
    variant === "v4"
      ? "rgba(255,255,255,0.16)"
      : variant === "v1"
      ? "#1F2937"
      : variant === "v3"
      ? "#272732"
      : "rgba(255,255,255,0.14)";

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      shapeRendering="geometricPrecision"
      className={className}
      aria-label="ADREN STORE Logo"
    >
      <rect
        x="0.75"
        y="0.75"
        width="38.5"
        height="38.5"
        rx="10"
        fill={frameFill}
        stroke={frameStroke}
        strokeWidth="1.5"
      />
      {/* Left ascending leg */}
      <path
        d="M19.8 8L9.5 31H15.2L20 19.6L19.8 8Z"
        fill="#FFFFFF"
      />
      {/* Right descending leg */}
      <path
        d="M20.2 8L30.5 31H24.8L20 19.6L20.2 8Z"
        fill="#E4E4E7"
      />
      {/* Razor diagonal crossbar accent */}
      <path
        d="M14.2 26.5L23.5 22.8L25.4 27H14.2Z"
        fill={accentColor}
      />
    </svg>
  );
}
