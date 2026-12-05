import { buildContactEmail } from "./site-identity";

/**
 * Legal identity used by the legal pages. Values marked as placeholders MUST be replaced by the owner
 * and the text reviewed by a qualified person before launch. Nothing here is invented.
 */
export const legalConfig = {
  entityName: "Md Moeen Ajaz Khan (individual operator)",
  /** Technical support and bug reports. */
  supportEmail: buildContactEmail("support"),
  /** Privacy questions, data access and deletion requests. */
  privacyEmail: buildContactEmail("privacy"),
  /** General enquiries. */
  generalEmail: buildContactEmail("hello"),
  /** Careers, volunteering and internship applications. */
  careersEmail: buildContactEmail("careers"),
  jurisdiction: "India",
  /** ISO date of the last substantive change to any legal page. */
  lastUpdated: "2026-12-04",
} as const;

export function isPlaceholder(value: string): boolean {
  return value.startsWith("[") && value.endsWith("]");
}

export const legalNav = [
  { label: "Privacy", href: "/privacy" },
  { label: "Terms", href: "/terms" },
  { label: "Cookies", href: "/cookies" },
  { label: "Content disclaimer", href: "/disclaimer" },
] as const;
