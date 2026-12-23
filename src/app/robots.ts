import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = (
    process.env.NEXT_PUBLIC_SITE_URL || "https://adren-store-ui.vercel.app"
  ).replace(/\/+$/, "");

  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/faq", "/terms", "/refund-policy", "/leaderboard"],
        disallow: [
          "/admin",
          "/api/",
          "/account",
          "/wallet",
          "/orders",
          "/support",
          "/auth/",
        ],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
