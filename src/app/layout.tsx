import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans_Arabic, Plus_Jakarta_Sans, Unbounded } from "next/font/google";
import "./globals.css";
import { StoreProvider } from "@/context/StoreContext";
import { VersionSwitcher } from "@/components/VersionSwitcher";

const ibmArabic = IBM_Plex_Sans_Arabic({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-ibm-arabic",
  display: "swap",
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

const unbounded = Unbounded({
  subsets: ["latin"],
  weight: ["500", "700"],
  variable: "--font-unbounded",
  display: "swap",
});

export const metadata: Metadata = {
  title: "متجر أدرين | ADREN STORE — Digital Gaming & Voucher Prototype",
  description:
    "Interactive UI/UX design prototypes for ADREN STORE: instant game top-ups, digital gift cards, AI subscriptions, and wallet commerce.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  themeColor: "#09090B",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="ar"
      dir="rtl"
      className={`${ibmArabic.variable} ${plusJakarta.variable} ${unbounded.variable} dark`}
    >
      <body className="min-h-dvh antialiased selection:bg-emerald-500/25 selection:text-white">
        <StoreProvider>
          {children}
          <VersionSwitcher />
        </StoreProvider>
      </body>
    </html>
  );
}
