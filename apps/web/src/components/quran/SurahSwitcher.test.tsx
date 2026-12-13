import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { getSurahIndex } from "@qiraathub/quran-data/reader";
import { SurahSwitcher } from "./SurahSwitcher";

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
});
