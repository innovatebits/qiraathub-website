import { siteDomain } from "./site-identity";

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
