import { describe, expect, it } from "vitest";
import { changelog, formatEntryDate, hasChangelog, isValidEntry, sortedEntries, type ChangelogEntry } from "./changelog-config";

const entry = (overrides: Partial<ChangelogEntry> = {}): ChangelogEntry => ({
  date: "2026-12-01",
  title: "Example release",
  changes: [{ kind: "added", text: "Something new" }],
  ...overrides,
});

describe("changelog config", () => {
  it("ships empty so nothing unconfirmed is published", () => {
    expect(changelog).toEqual([]);
    expect(hasChangelog).toBe(false);
  });

  it("validates entries", () => {
    expect(isValidEntry(entry())).toBe(true);
    expect(isValidEntry(entry({ date: "01/12/2026" }))).toBe(false);
    expect(isValidEntry(entry({ date: "2026-13-45" }))).toBe(false);
    expect(isValidEntry(entry({ title: "  " }))).toBe(false);
    expect(isValidEntry(entry({ changes: [] }))).toBe(false);
    expect(isValidEntry(entry({ changes: [{ kind: "added", text: " " }] }))).toBe(false);
    expect(isValidEntry(entry({ changes: [{ kind: "removed" as never, text: "x" }] }))).toBe(false);
  });

  it("sorts newest first and drops invalid entries", () => {
    const sorted = sortedEntries([
      entry({ date: "2026-01-05", title: "Older" }),
      entry({ date: "bad", title: "Broken" }),
      entry({ date: "2026-03-10", title: "Newer" }),
    ]);
    expect(sorted.map((item) => item.title)).toEqual(["Newer", "Older"]);
  });

  it("formats dates in UTC so the day never shifts", () => {
    expect(formatEntryDate("2026-12-01")).toBe("December 1, 2026");
  });
});
