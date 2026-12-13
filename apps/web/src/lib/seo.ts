import type { Metadata } from "next";
import { featureFlags, type FeatureFlag } from "./features";
import { footerNav, siteConfig, siteUrl, visibleLinks } from "./site-config";

/** Routes that hold personal data, auth flows or non-content endpoints. Never indexed, never in the sitemap. */
export const privateRoutes = ["/account", "/profile", "/my-quran", "/reading-history", "/learning-plans", "/bookmarks", "/settings", "/sign-in", "/reset-password", "/auth/", "/api/"] as const;

/** Metadata for pages that must stay out of search indexes. */
export const noIndex: Metadata["robots"] = { index: false, follow: false };

export const defaultOpenGraph: NonNullable<Metadata["openGraph"]> = {
  type: "website",
  siteName: siteConfig.name,
  locale: siteConfig.ogLocale,
  images: [{ url: siteConfig.ogImage.path, width: siteConfig.ogImage.width, height: siteConfig.ogImage.height, alt: siteConfig.name }],
};

export type SitemapEntry = { url: string; changeFrequency: "weekly" | "monthly" | "yearly"; priority: number };

/** Builds the sitemap from the enabled features so disabled routes are never advertised. */
export function buildSitemapEntries(
  surahCount: number,
  flags: Record<FeatureFlag, boolean> = featureFlags,
  origin: string = siteUrl,
): SitemapEntry[] {
  const entry = (path: string, changeFrequency: SitemapEntry["changeFrequency"], priority: number): SitemapEntry => ({
    url: `${origin}${path}`,
    changeFrequency,
    priority,
  });

  const entries: SitemapEntry[] = [entry("/", "monthly", 1), entry("/quran", "monthly", 0.9), entry("/juz", "monthly", 0.8)];
  for (let number = 1; number <= surahCount; number += 1) entries.push(entry(`/surah/${number}`, "yearly", 0.7));
  for (const link of visibleLinks(footerNav, flags)) entries.push(entry(link.href, "yearly", 0.3));
  return entries;
}
