import { legalConfig, isPlaceholder } from "./legal-config";

/**
 * Careers, volunteering and internships, driven by version-controlled data.
 * Both lists ship EMPTY: nothing is published (and the pages stay hidden) until the owner supplies real,
 * confirmed opportunities. Do not add stipend, hiring or programme claims that have not been confirmed.
 */
export type OpeningType = "full-time" | "part-time" | "contract" | "volunteer";

export type Opening = {
  id: string;
  title: string;
  type: OpeningType;
  location: string;
  summary: string;
  responsibilities?: readonly string[];
  requirements?: readonly string[];
  /** Optional absolute https application page. Otherwise email or the contact form is used. */
  applyUrl?: string;
};

export type InternshipProgramme = {
  summary: string;
  areas: readonly string[];
  duration: string;
  eligibility: readonly string[];
  /** Only state compensation if the owner has confirmed it. */
  compensation?: string;
  applyUrl?: string;
};

export const openings: readonly Opening[] = [];

/** Set to a real programme to publish the Internships page. `null` means no programme is offered. */
export const internshipProgramme: InternshipProgramme | null = null;

export const openingTypeLabels: Record<OpeningType, string> = {
  "full-time": "Full-time",
  "part-time": "Part-time",
  contract: "Contract",
  volunteer: "Volunteer",
};

export type ApplyMethod = { kind: "url" | "email" | "contact"; href: string; label: string };

function isHttpsUrl(value: string | undefined): value is string {
  if (!value) return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.username === "" && url.password === "";
  } catch {
    return false;
  }
}

/**
 * Chooses how to apply: an explicit https page, else the support email (if configured), else the contact form
 * (if that page is enabled). Returns undefined when no safe route exists, so no dead "Apply" button is shown.
 */
export function getApplyMethod(
  applyUrl: string | undefined,
  options: { contactEnabled: boolean; supportEmail?: string | undefined } = { contactEnabled: false, supportEmail: legalConfig.supportEmail },
): ApplyMethod | undefined {
  if (isHttpsUrl(applyUrl)) return { kind: "url", href: applyUrl, label: "Apply" };
  const email = options.supportEmail;
  if (email && !isPlaceholder(email)) return { kind: "email", href: `mailto:${email}`, label: `Apply by email (${email})` };
  if (options.contactEnabled) return { kind: "contact", href: "/contact", label: "Apply through the contact form" };
  return undefined;
}

export const hasOpenings = openings.length > 0;
export const hasInternships = internshipProgramme !== null;
