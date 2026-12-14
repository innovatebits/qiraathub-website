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

/** Twitter card metadata that mirrors a page's title and description, so shared links do not fall back to the site-wide card. */
export function twitterFor(title: string, description: string): NonNullable<Metadata["twitter"]> {
  return { card: "summary_large_image", title, description, images: [siteConfig.ogImage.path] };
}

/** Serialises JSON-LD for a script tag. `<` is escaped so page data can never close the tag early. */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</gu, "\\u003c");
}

/** schema.org BreadcrumbList; item URLs are made absolute against the site origin. */
export function breadcrumbJsonLd(items: { name: string; path: string }[], origin: string = siteUrl) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({ "@type": "ListItem", position: index + 1, name: item.name, item: `${origin}${item.path}` })),
  };
}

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
  // Info pages only exist with the v2 reader. Verse pages are left out: they render on demand, not at build time.
  if (flags.readerV2) for (let number = 1; number <= surahCount; number += 1) entries.push(entry(`/surah/${number}/info`, "yearly", 0.4));
  for (const link of visibleLinks(footerNav, flags)) entries.push(entry(link.href, "yearly", 0.3));
  return entries;
}
