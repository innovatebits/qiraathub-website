import { featureFlags, type FeatureFlag } from "./features";
import { hasInternships, hasOpenings } from "./careers-config";
import { hasChangelog } from "./changelog-config";
import { legalNav } from "./legal-config";

/**
 * Single source of truth for product identity and navigation.
 * Product identity is distinct from package/repository names and from the legal entity name.
 */
export const siteConfig = {
  name: "Qiraat Hub",
  shortName: "Qiraat Hub",
  tagline: "Read and learn",
  description: "A thoughtful space to read and learn the Quran.",
  shortDescription: "Read and learn the Quran.",
  defaultUrl: "https://qiraathub.app",
  locale: "en",
  ogImage: { path: "/og-image.png", width: 1200, height: 630 },
} as const;

/** Canonical site origin without a trailing slash. Falls back to the default for unset or invalid values. */
export function resolveSiteUrl(value: string | undefined): string {
  if (!value) return siteConfig.defaultUrl;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" && url.protocol !== "http:") return siteConfig.defaultUrl;
    return url.origin;
  } catch {
    return siteConfig.defaultUrl;
  }
}

export const siteUrl = resolveSiteUrl(process.env.NEXT_PUBLIC_APP_URL);

export type NavLink = {
  label: string;
  href: string;
  /** Link is shown when ANY listed flag is enabled. Omit for always-on core routes. */
  anyOf?: readonly FeatureFlag[];
  /** When false the link is hidden even if its flag is on, because there is no content to show yet. */
  hasContent?: boolean;
};

export const primaryNav: readonly NavLink[] = [
  { label: "Quran", href: "/quran" },
  { label: "Browse by Juz", href: "/juz" },
  { label: "Search", href: "/search", anyOf: ["search"] },
  { label: "Bookmarks", href: "/bookmarks", anyOf: ["bookmarks", "notes"] },
  { label: "Reading settings", href: "/settings", anyOf: ["readerPreferences"] },
  { label: "Account", href: "/account", anyOf: ["accountProfile", "bookmarks", "notes", "readingProgress"] },
];

/** Footer links. Legal pages are always shown; informational pages are hidden unless their page flag is on. */
export const footerNav: readonly NavLink[] = [
  ...legalNav,
  { label: "About", href: "/about", anyOf: ["pageAbout"] },
  { label: "FAQ", href: "/faq", anyOf: ["pageFaq"] },
  { label: "Contact", href: "/contact", anyOf: ["pageContact"] },
  { label: "Support us", href: "/sponsor", anyOf: ["pageSponsor"] },
  { label: "Careers", href: "/careers", anyOf: ["pageCareers"], hasContent: hasOpenings },
  { label: "Internships", href: "/internships", anyOf: ["pageInternships"], hasContent: hasInternships },
  { label: "What's new", href: "/changelog", anyOf: ["pageChangelog"], hasContent: hasChangelog },
];

export function visibleLinks(
  links: readonly NavLink[],
  flags: Record<FeatureFlag, boolean> = featureFlags,
): NavLink[] {
  return links.filter(
    (link) => (link.hasContent ?? true) && (!link.anyOf || link.anyOf.some((flag) => flags[flag])),
  );
}
