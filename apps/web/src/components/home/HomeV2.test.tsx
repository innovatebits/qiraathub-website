import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { verseOfTheDay } from "../../lib/verse-of-the-day";

const date = new Date("2026-12-13T12:00:00Z");

async function render(env: Record<string, string> = {}) {
  for (const [key, value] of Object.entries(env)) vi.stubEnv(key, value);
  vi.resetModules();
  const { HomeV2 } = await import("./HomeV2");
  return renderToStaticMarkup(createElement(HomeV2, { date }));
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("HomeV2", () => {
  it("has one h1, a start-reading card for first-time visitors, and the tabbed index", async () => {
    const markup = await render();
    expect(markup.match(/<h1/gu)).toHaveLength(1);
    expect(markup).toContain("Start reading");
    expect(markup).toContain('href="/surah/1"');
    expect(markup).toContain('aria-label="Quran index"');
    expect(markup).toContain('href="/quran?view=revelation"');
  }, 15_000);

  it("shows the verse of the day for the given date, linked to its ayah", async () => {
    const markup = await render();
    const verse = verseOfTheDay(date);
    expect(markup).toContain("Verse of the day");
    expect(markup).toContain(`href="/surah/${verse.surah}#ayah-${verse.ayah}"`);
    expect(markup).toContain(`${verse.surah}:${verse.ayah}`);
  }, 15_000);

  it("links Ayatul Kursi to 2:255 and lists the popular surahs", async () => {
    const markup = await render();
    expect(markup).toContain('href="/surah/2#ayah-255"');
    for (const surah of [36, 67, 55, 56, 18, 73]) expect(markup).toContain(`href="/surah/${surah}"`);
  }, 15_000);

  it("has a Surah List button that opens the left pane, and a Popular shortcut", async () => {
    const markup = await render();
    expect(markup).toContain(">Surah List<");
    expect(markup).toContain('aria-haspopup="dialog"');
    expect(markup).toContain('aria-label="Browse surahs and juz"');
    expect(markup).toContain('href="#hx-popular"');
    expect(markup).toContain('id="hx-popular"');
  }, 15_000);

  it("shows the search form only when search is enabled", async () => {
    expect(await render({ NEXT_PUBLIC_TEST_FEATURES: "-search" })).not.toContain('role="search"');
    expect(await render({ NEXT_PUBLIC_TEST_FEATURES: "search" })).toContain('action="/search"');
  }, 30_000);
});
