import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({ flagOn: true, entries: [] as unknown[] }));

vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
}));
vi.mock("../../lib/features/features", () => ({ isFeatureEnabled: () => state.flagOn }));
vi.mock("../../lib/site/changelog-config", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../../lib/site/changelog-config")>();
  return { ...actual, sortedEntries: () => state.entries };
});

beforeEach(() => {
  state.flagOn = true;
  state.entries = [];
});

describe("ChangelogPage", () => {
  it("is a 404 when the flag is off", async () => {
    const { default: ChangelogPage } = await import("./page");
    state.flagOn = false;
    state.entries = [{ date: "2026-12-01", title: "x", changes: [{ kind: "added", text: "y" }] }];
    expect(() => renderToStaticMarkup(createElement(ChangelogPage))).toThrow("NEXT_NOT_FOUND");
  });

  it("is a 404 when there are no entries", async () => {
    const { default: ChangelogPage } = await import("./page");
    expect(() => renderToStaticMarkup(createElement(ChangelogPage))).toThrow("NEXT_NOT_FOUND");
  });

  it("renders entries with dates and change labels", async () => {
    const { default: ChangelogPage } = await import("./page");
    state.entries = [
      { version: "0.2.0", date: "2026-12-01", title: "Reader polish", changes: [{ kind: "improved", text: "Faster page loads" }] },
    ];
    const markup = renderToStaticMarkup(createElement(ChangelogPage));
    expect(markup).toContain("Reader polish");
    expect(markup).toContain("Version 0.2.0");
    expect(markup).toContain('dateTime="2026-12-01"');
    expect(markup).toContain("Improved");
    expect(markup).toContain("Faster page loads");
  });
});
