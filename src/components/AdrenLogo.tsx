import React from "react";

interface AdrenLogoProps {
  variant?: "v4" | "v1" | "v2" | "v3" | "neutral";
  size?: number;
  className?: string;
}

/**
 * Razor-sharp geometric "A" mark for ADREN STORE.
 */
export function AdrenLogo({
  variant = "v4",
  size = 32,
  className = "",
}: AdrenLogoProps) {
  const accentColor = variant === "v3" ? "#E11D48" : variant === "neutral" ? "#FFFFFF" : "#10B981";
  const frameFill = variant === "v1" ? "#0F1722" : variant === "v3" ? "#14141A" : "#0B0B0F";
  const frameStroke =
    variant === "v1"
      ? "#1F2937"
      : variant === "v3"
      ? "#272732"
      : "rgba(255,255,255,0.16)";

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
      <path d="M19.8 8L9.5 31H15.2L20 19.6L19.8 8Z" fill="#FFFFFF" />
      <path d="M20.2 8L30.5 31H24.8L20 19.6L20.2 8Z" fill="#E4E4E7" />
      <path d="M14.2 26.5L23.5 22.8L25.4 27H14.2Z" fill={accentColor} />
    </svg>
  );
}
