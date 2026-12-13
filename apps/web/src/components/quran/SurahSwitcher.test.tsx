import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { getSurahIndex } from "@qiraathub/quran-data/reader";
import { SurahSwitcher, clampAyah, filterSurahs } from "./SurahSwitcher";

const surahs = getSurahIndex().map((surah) => ({
  number: surah.number,
  name: surah.nameTransliteration,
  arabic: surah.nameArabic,
  ayahCount: surah.ayahCount,
}));
const juz = Array.from({ length: 30 }, (_, index) => ({ number: index + 1, surah: 1, ayah: 1, meta: "Al-Fatihah 1:1" }));

describe("SurahSwitcher", () => {
  const markup = renderToStaticMarkup(createElement(SurahSwitcher, { surahs, juz, currentSurah: 18, currentJuz: 15 }));

  it("has an opener and a labelled dialog with both tabs", () => {
    expect(markup).toContain('aria-haspopup="dialog"');
    expect(markup).toContain('aria-label="Browse surahs and juz"');
    expect(markup).toContain(">Surah<");
    expect(markup).toContain(">Juz<");
  });

  it("lists every surah as a link and marks the current one", () => {
    expect(markup.match(/href="\/surah\/\d+"/gu)).toHaveLength(114);
    expect(markup).toMatch(/aria-current="page"[^>]*href="\/surah\/18"|href="\/surah\/18"[^>]*aria-current="page"/u);
    expect(markup.match(/aria-current="page"/gu)).toHaveLength(1);
  });

  it("keeps the reader's Surahs chip as the default opener and has a search box", () => {
    expect(markup).toContain("qr-context__chip");
    expect(markup).toContain(">Surahs<");
    expect(markup).toContain('placeholder="Search Surah"');
  });

  it("supports a custom opener and no current surah (home page)", () => {
    const home = renderToStaticMarkup(
      createElement(SurahSwitcher, { surahs, juz, trigger: { label: "Surah List", className: "hx-quick__primary" } }),
    );
    expect(home).toContain(">Surah List<");
    expect(home).toContain("hx-quick__primary");
    expect(home).not.toContain('aria-current="page"');
    expect(home.match(/href="\/surah\/\d+"/gu)).toHaveLength(114);
  });
});

describe("SurahSwitcher tabs", () => {
  it("offers Surah, Verse and Juz, and adds Page only when page data is supplied", () => {
    const without = renderToStaticMarkup(createElement(SurahSwitcher, { surahs, juz }));
    expect(without).toContain(">Verse<");
    expect(without).not.toContain(">Page<");
    const pages = [{ number: 1, surah: 1, ayah: 1, meta: "Al-Fātiĥah 1:1" }];
    const withPages = renderToStaticMarkup(createElement(SurahSwitcher, { surahs, juz, pages }));
    expect(withPages).toContain(">Page<");
    expect(withPages.indexOf(">Verse<")).toBeLessThan(withPages.indexOf(">Juz<"));
    expect(withPages.indexOf(">Juz<")).toBeLessThan(withPages.indexOf(">Page<"));
  });
});

describe("clampAyah", () => {
  it("keeps a valid verse and clamps to 1..max", () => {
    expect(clampAyah("5", 7)).toBe(5);
    expect(clampAyah("99", 7)).toBe(7);
    expect(clampAyah("0", 7)).toBe(1);
    expect(clampAyah("-3", 7)).toBe(1);
  });

  it("falls back to 1 for empty or invalid input", () => {
    expect(clampAyah("", 7)).toBe(1);
    expect(clampAyah("abc", 7)).toBe(1);
  });
});

describe("filterSurahs", () => {
  it("returns everything for an empty query", () => {
    expect(filterSurahs(surahs, "  ")).toHaveLength(114);
  });

  it("matches transliterated names ignoring hyphens and apostrophes", () => {
    expect(filterSurahs(surahs, "fatiha").map((surah) => surah.number)).toContain(1);
    expect(filterSurahs(surahs, "imran").map((surah) => surah.number)).toContain(3);
  });

  it("matches a surah number exactly and Arabic names", () => {
    expect(filterSurahs(surahs, "36").map((surah) => surah.number)).toEqual([36]);
    const arabic = surahs[0]!.arabic;
    expect(filterSurahs(surahs, arabic).map((surah) => surah.number)).toContain(1);
  });

  it("returns nothing for an unknown query", () => {
    expect(filterSurahs(surahs, "zzzz")).toHaveLength(0);
  });
});
