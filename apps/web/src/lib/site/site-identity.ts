/**
 * Authoritative source of truth for public product identity and canonical domain.
 * Product identity is distinct from package/repository names and from the legal entity name.
 */
export const siteConfig = {
  name: "Qiraat Hub",
  shortName: "Qiraat Hub",
  compactName: "Qiraat Hub",
  tagline: "Read and learn the Quran",
  description: "A thoughtful space to read and learn the Quran.",
  shortDescription: "Read and learn the Quran.",
  defaultUrl: "https://qiraathub.app",
  appId: "/",
  locale: "en",
  ogLocale: "en_US",
  ogImage: { path: "/og-image.png", width: 1200, height: 630 },
} as const;

/** Canonical public hostname derived from siteConfig.defaultUrl. */
export const siteDomain = new URL(siteConfig.defaultUrl).hostname;

/** Local part of the address system-generated mail (auth emails etc.) is sent from. */
export const systemSenderLocalPart = "no-reply";

/** Build a purpose-specific public contact address on the canonical domain. */
export function buildContactEmail(localPart: string, domain: string = siteDomain): string {
  const normalizedLocalPart = localPart.trim();
  if (!normalizedLocalPart || normalizedLocalPart.includes("@")) {
    throw new Error(`Invalid contact email local part: "${localPart}"`);
  }
  return `${normalizedLocalPart}@${domain}`;
}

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

/** "From" address for system-generated mail, e.g. no-reply@<canonical domain>. */
export const systemEmail = buildContactEmail(systemSenderLocalPart);

/** Display name shown beside the system sender address. */
export const systemSenderName = siteConfig.name;
