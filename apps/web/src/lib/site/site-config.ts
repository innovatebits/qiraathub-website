import { featureFlags, type FeatureFlag } from "../features/features";
import { hasInternships, hasOpenings } from "./careers-config";
import { hasChangelog } from "./changelog-config";
import { legalNav } from "./legal-config";
import {
  buildContactEmail,
  resolveSiteUrl,
  siteConfig,
  siteDomain,
  siteUrl,
  systemEmail,
  systemSenderName,
} from "./site-identity";

export { buildContactEmail, resolveSiteUrl, siteConfig, siteDomain, siteUrl, systemEmail, systemSenderName };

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
  { label: "Juz", href: "/juz" },
  { label: "Search", href: "/search", anyOf: ["search"] },
  { label: "Bookmarks", href: "/bookmarks", anyOf: ["bookmarks", "notes"] },
  { label: "Reading settings", href: "/settings", anyOf: ["readerPreferences"] },
  { label: "Account", href: "/account", anyOf: ["accountProfile", "bookmarks", "notes", "readingProgress"] },
];

/** Signed-in account menu (header popover and nav drawer). */
export const accountNav: readonly NavLink[] = [
  { label: "Profile", href: "/profile", anyOf: ["accountHub", "accountProfile"] },
  { label: "My Quran", href: "/my-quran", anyOf: ["accountHub", "bookmarks", "notes"] },
  { label: "Reading History", href: "/reading-history", anyOf: ["readingHistory"] },
  { label: "My Learning Plans", href: "/learning-plans", anyOf: ["learningPlans"] },
];

/** Footer links. Legal pages are always shown; informational pages are hidden unless their page flag is on. */
export const footerNav: readonly NavLink[] = [
  ...legalNav,
  { label: "About", href: "/about", anyOf: ["pageAbout"] },
  { label: "Sources & Attributions", href: "/about/sources-and-attributions", anyOf: ["pageAbout"] },
  { label: "FAQ", href: "/faq", anyOf: ["pageFaq"] },
  { label: "Help", href: "/help", anyOf: ["pageHelp"] },
  { label: "Contact", href: "/contact", anyOf: ["pageContact"] },
  { label: "Feedback", href: "/feedback", anyOf: ["pageContact"] },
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
