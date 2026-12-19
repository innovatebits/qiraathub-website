import "@/lib/zod-config";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { AnnouncementBanner } from "@/components/site/AnnouncementBanner";
import { Analytics } from "@/components/analytics/Analytics";
import { PwaRegistrar } from "@/components/PwaRegistrar";
import { ReaderPreferencesProvider } from "@/components/quran/ReaderPreferences";
import { BackToTop } from "@/components/site/BackToTop";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SiteHeader } from "@/components/site/SiteHeader";
import { analyticsToken } from "@/lib/analytics-env";
import { announcement, getActiveAnnouncement } from "@/lib/announcement-config";
import { featureFlags } from "@/lib/features";
import { THEME_INIT_SCRIPT } from "@/lib/theme";
import { defaultOpenGraph } from "@/lib/seo";
import { siteConfig, siteUrl } from "@/lib/site-config";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: `${siteConfig.name} — ${siteConfig.tagline}`,
    template: `%s · ${siteConfig.name}`,
  },
  description: siteConfig.description,
  applicationName: siteConfig.name,
  alternates: { canonical: "./" },
  openGraph: { ...defaultOpenGraph, title: siteConfig.name, description: siteConfig.description },
  twitter: { card: "summary_large_image", title: siteConfig.name, description: siteConfig.description, images: [siteConfig.ogImage.path] },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: siteConfig.name,
  },
};

export const viewport: Viewport = {
  themeColor: "#123d32",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  const activeAnnouncement = featureFlags.announcementBanner ? getActiveAnnouncement(announcement) : null;
  return (
    <html data-ui={featureFlags.readerV2 ? "quran" : undefined} lang={siteConfig.locale} suppressHydrationWarning>
      {featureFlags.readerV2 ? (
        <head>
          <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        </head>
      ) : null}
      <body>
        <ReaderPreferencesProvider>
          <PwaRegistrar offlineRequested={featureFlags.offline} />
          {analyticsToken ? <Analytics token={analyticsToken} /> : null}
          {/*
            A full-width bar, placed in the flow, not an overlay: an absolutely positioned skip link
            covers the brand link, which fails WCAG 2.2 target size (2.5.8) as a partly obscured target.
            The bar is 44px tall while focused.
          */}
          <a
            className="sr-only focus:not-sr-only focus:static focus:block focus:w-full focus:bg-[var(--surface)] focus:px-4 focus:py-3 focus:text-sm focus:font-semibold focus:text-[var(--brand)] focus:underline"
            href="#main-content"
          >
            Skip to content
          </a>
          {activeAnnouncement ? <AnnouncementBanner announcement={activeAnnouncement} /> : null}
          <SiteHeader />
          {children}
          <SiteFooter variant={featureFlags.readerV2 ? "quran" : "default"} />
          <BackToTop />
        </ReaderPreferencesProvider>
      </body>
    </html>
  );
}
