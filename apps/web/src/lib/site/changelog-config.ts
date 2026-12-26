/**
 * "What's new" entries, driven by version-controlled data.
 * The list ships EMPTY: nothing is published (and the page stays hidden) until real, confirmed release notes
 * are added. Only describe changes that actually shipped; add the newest entry first.
 */
export type ChangeKind = "added" | "improved" | "fixed";

export type ChangelogChange = { kind: ChangeKind; text: string };

export type ChangelogEntry = {
  /** Optional release label, for example "0.2.0". Dates are always required. */
  version?: string;
  /** ISO date (YYYY-MM-DD). */
  date: string;
  title: string;
  changes: readonly ChangelogChange[];
};

export const changelog: readonly ChangelogEntry[] = [];

export const hasChangelog = changelog.length > 0;

export const changeKindLabels: Record<ChangeKind, string> = {
  added: "Added",
  improved: "Improved",
  fixed: "Fixed",
};

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/u;

export function isValidEntry(entry: ChangelogEntry): boolean {
  if (!ISO_DATE.test(entry.date) || Number.isNaN(Date.parse(`${entry.date}T00:00:00Z`))) return false;
  if (entry.title.trim() === "" || entry.changes.length === 0) return false;
  return entry.changes.every((change) => change.text.trim() !== "" && change.kind in changeKindLabels);
}

/** Valid entries only, newest first. Invalid entries are dropped rather than rendered half-broken. */
export function sortedEntries(entries: readonly ChangelogEntry[] = changelog): ChangelogEntry[] {
  return entries.filter(isValidEntry).sort((a, b) => b.date.localeCompare(a.date));
}

export function formatEntryDate(date: string, locale = "en"): string {
  return new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`));
}
