import { buildContactEmail, siteConfig, siteDomain } from "./site-identity";

/**
 * Support/sponsor configuration. Version-controlled, no payment handling in the app (ADR-006).
 * Empty by default: nothing is shown until the owner supplies real, verified values.
 */
export type SupportLink = {
  label: string;
  /** Absolute https URL of a third-party page where people can support the project. */
  href: string;
  description?: string;
};

export type Supporter = { name: string };

/** Add verified donation or sponsorship pages here. The app never processes payments itself. */
export const donationLinks: readonly SupportLink[] = [];

/** Add supporters only with their explicit permission. */
export const supporters: readonly Supporter[] = [];

/** What running the service involves. No amounts are published until the owner confirms real figures. */
export const costItems = [
  {
    item: "Domain name",
    note: `Annual registration of ${siteDomain}, paid by the project. Not covered by any free tier.`,
  },
  {
    item: "Hosting and delivery",
    note: "Cloudflare Workers on the free plan at launch, upgraded only if usage limits require it.",
  },
  {
    item: "Accounts and database",
    note: "Supabase on the free plan at launch, upgraded only if usage limits require it.",
  },
  {
    item: "Content rights and review",
    note: "Licensing and qualified review of Quran resources. Costs, if any, are not yet known.",
  },
] as const;

/** Public address for sponsorship and in-kind technology offers. */
export const sponsorEmail = buildContactEmail("support");

/**
 * Services the project runs on today, and which could be donated in kind (or replaced by an equivalent).
 * Names describe what is in use now; no amounts or provider endorsements are published here.
 */
export const serviceNeeds = [
  {
    title: "Hosting and global delivery",
    inUse: "Cloudflare Workers, with static Quran data served from the edge.",
    ask: "Hosting, CDN or edge-compute credits, or a sponsored plan with higher limits.",
  },
  {
    title: "Email delivery",
    inUse: "Sign-in, confirmation and password-recovery emails, plus the contact form.",
    ask: "A transactional email (SMTP/API) plan with a good sending reputation, and mailbox hosting for the project address.",
  },
  {
    title: "Accounts and database",
    inUse: "Supabase Auth and PostgreSQL for optional accounts, bookmarks and notes.",
    ask: "A managed Postgres/auth plan with daily backups and point-in-time recovery, so the free tier's pause and backup limits stop being a risk.",
  },
  {
    title: "Domain, DNS and security",
    inUse: `The ${siteDomain} domain, DNS, and bot protection on forms.`,
    ask: "Domain and DNS renewals, DDoS and bot protection, and secrets management.",
  },
  {
    title: "Audio and media delivery",
    inUse: "Recitation audio is streamed from a third-party public CDN.",
    ask: "Bandwidth or storage so recitations can be served reliably and without depending on one outside host.",
  },
  {
    title: "Monitoring, backups and CI",
    inUse: "Backups and health checks are handled manually by the maintainer today.",
    ask: "Uptime monitoring, error tracking, backup storage and CI minutes.",
  },
] as const;

/** Commitments that apply to every sponsor. Written as policy, not as claims about any specific sponsor. */
export const sponsorPrinciples = [
  `${siteConfig.name} stays free for every reader. No paywall, no ads, no tiers.`,
  "Sponsors never influence Quran text, translations, scholarship or what is shown to readers.",
  "Sponsors are named only with their written permission, and only as a thank-you. No placement or promotion.",
  "No reader data is shared with sponsors. Sponsored services must meet the privacy terms in our Privacy Policy.",
] as const;

/** Only absolute https links with a label are shown. Anything else is dropped rather than rendered. */
export function isSafeSupportLink(link: SupportLink): boolean {
  if (!link.label.trim()) return false;
  try {
    const url = new URL(link.href);
    return url.protocol === "https:" && url.username === "" && url.password === "";
  } catch {
    return false;
  }
}

export function getSupportLinks(links: readonly SupportLink[] = donationLinks): SupportLink[] {
  return links.filter(isSafeSupportLink);
}

export function getSupporters(list: readonly Supporter[] = supporters): Supporter[] {
  return list.filter((supporter) => supporter.name.trim() !== "");
}
