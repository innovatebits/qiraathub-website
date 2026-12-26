import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { getSurahIndex } from "@qiraathub/quran-data/reader";
import { matchSurahs } from "../../lib/reader/surah-search";
import { SearchSuggestions, SurahMatchList } from "./SearchSuggestions";

const surahs = getSurahIndex().map((surah) => ({
  number: surah.number,
  name: surah.nameTransliteration,
  arabic: surah.nameArabic,
}));

describe("SearchSuggestions", () => {
  const markup = renderToStaticMarkup(createElement(SearchSuggestions, { surahs }));

  it("lists the popular links, including a specific verse", () => {
    expect(markup).toContain("Popular");
    expect(markup).toContain('href="/surah/2#ayah-255"');
    expect(markup).toContain('href="/surah/18"');
  });

  it("lists all 114 surahs as links", () => {
    expect(markup.match(/href="\/surah\/\d+"/gu)!.length).toBeGreaterThanOrEqual(114);
    expect(markup).toContain('aria-label="Surahs"');
  });
});

describe("SurahMatchList", () => {
  it("renders nothing without matches", () => {
    expect(renderToStaticMarkup(createElement(SurahMatchList, { matches: [] }))).toBe("");
  });

  it("links a name match and a reference match", () => {
    const name = renderToStaticMarkup(createElement(SurahMatchList, { matches: matchSurahs("kahf", getSurahIndex()) }));
    expect(name).toContain('href="/surah/18"');
    expect(name).toContain("Go to");
    const ref = renderToStaticMarkup(createElement(SurahMatchList, { matches: matchSurahs("2:255", getSurahIndex()) }));
    expect(ref).toContain('href="/surah/2#ayah-255"');
  });
});
