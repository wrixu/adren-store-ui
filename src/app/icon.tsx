import { ImageResponse } from "next/og";

export const size = { width: 512, height: 512 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#050507",
          borderRadius: 112,
          border: "8px solid #1E242D",
        }}
      >
        <svg width="340" height="340" viewBox="0 0 40 40" fill="none">
          <path d="M19.8 8L9.5 31H15.2L20 19.6L19.8 8Z" fill="#FFFFFF" />
          <path d="M20.2 8L30.5 31H24.8L20 19.6L20.2 8Z" fill="#E4E4E7" />
          <path d="M14.2 26.5L23.5 22.8L25.4 27H14.2Z" fill="#10B981" />
        </svg>
      </div>
    ),
    { ...size }
  );
}
