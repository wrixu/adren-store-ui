import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import {
  IBM_Plex_Sans_Arabic,
  Plus_Jakarta_Sans,
  Unbounded,
} from "next/font/google";
import "./globals.css";
import { StoreProvider } from "@/context/StoreContext";
import { getAuthenticatedContext } from "@/lib/auth/guards";
import { getPublicStoreSettings } from "@/lib/data/storefront";
import type { Lang } from "@/types/store";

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
  title: {
    default: "متجر أدرين | ADREN STORE — شحن ألعاب وبطاقات رقمية فورية",
    template: "%s | ADREN STORE",
  },
  description:
    "متجر أدرين الرقمي المعتمد: شحن شدات وجواهر الألعاب بالمعرّف، بطاقات رقمية بضمان فوري، اشتراكات AI، ومحفظة دفع متكاملة بالدولار والليرة السورية.",
  openGraph: {
    title: "متجر أدرين | ADREN STORE",
    description:
      "شحن ID فوري، أكواد رقمية أصلية، واشتراكات AI بأمان وموثوقية عالية.",
    type: "website",
    locale: "ar_SY",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  themeColor: "#050507",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const cookieStore = await cookies();
  const initialLang: Lang =
    cookieStore.get("adren_lang")?.value === "en" ? "en" : "ar";

  const [settings, authCtx] = await Promise.all([
    getPublicStoreSettings(),
    getAuthenticatedContext(),
  ]);

  return (
    <html
      lang={initialLang}
      dir={initialLang === "ar" ? "rtl" : "ltr"}
      className={`${ibmArabic.variable} ${plusJakarta.variable} ${unbounded.variable} dark`}
    >
      <body className="min-h-dvh antialiased bg-[#050507] text-white selection:bg-emerald-500/25 selection:text-white">
        <StoreProvider
          initialSettings={settings}
          initialUser={authCtx.user}
          initialProfile={authCtx.profile}
          initialLang={initialLang}
        >
          {children}
        </StoreProvider>
      </body>
    </html>
  );
}
