import type { NextConfig } from "next";
import { buildSecurityHeaders } from "./src/lib/security-headers";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  allowedDevOrigins: ["127.0.0.1"],
  distDir: process.env.PLAYWRIGHT_NEXT_DIST_DIR ?? ".next",
  // Feature flags live in code (src/lib/features.ts). This test-only hook lets Playwright builds flip flags. It is
  // always inlined, and empty outside Playwright builds, so no deployment environment can change a flag.
  env: {
    NEXT_PUBLIC_TEST_FEATURES: process.env.PLAYWRIGHT_NEXT_DIST_DIR ? (process.env.NEXT_PUBLIC_TEST_FEATURES ?? "") : "",
  },
  transpilePackages: [
    "@qiraathub/database",
    "@qiraathub/quran-data",
    "@qiraathub/shared",
    "@qiraathub/ui",
  ],
  async headers() {
    const publicContent = [{ key: "X-Qiraathub-Cache", value: "public" }];
    const security = buildSecurityHeaders({
      supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL,
      isDevelopment: process.env.NODE_ENV !== "production",
      reportOnly: process.env.CSP_MODE === "report-only",
    });
    return [
      { source: "/:path*", headers: security },
      { source: "/quran/:path*", headers: publicContent },
      { source: "/surah/:surahId/:path*", headers: publicContent },
    ];
  },
};

export default nextConfig;
