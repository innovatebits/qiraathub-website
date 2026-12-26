import { describe, expect, it } from "vitest";
import data from "../../data/glyph-words.json";
import { decodeSurahGlyphs, getAyahGlyphs, glyphFontUrl, glyphPages, type GlyphWordData } from "./glyph-data";

const sample: GlyphWordData = {
  "1": { "1": { g: "a b", p: [1, 1] }, "2": { g: "c", p: [2] } },
  "2": { "1": { g: "d e", p: [2] } },
};

describe("glyph data", () => {
  it("decodes a surah's words by ayah and tags each with its page", () => {
    const glyphs = decodeSurahGlyphs(sample, 1)!;
    expect(glyphs[1]).toEqual([{ glyph: "a", page: 1 }, { glyph: "b", page: 1 }]);
    expect(glyphs[2]).toEqual([{ glyph: "c", page: 2 }]);
    expect(glyphPages(glyphs)).toEqual([1, 2]);
  });

  it("returns null for an unknown surah or when glyph and page counts disagree", () => {
    expect(decodeSurahGlyphs(sample, 3)).toBeNull();
    expect(decodeSurahGlyphs(sample, 2)).toBeNull();
  });

  it("builds font URLs from the CDN base when given, otherwise the app's static files", () => {
    expect(glyphFontUrl(5, "https://cdn.example.org/qpc/")).toBe("https://cdn.example.org/qpc/p5.woff2");
    expect(glyphFontUrl(5, undefined)).toBe("/fonts/qpc-v2/p5.woff2");
  });
});

describe("shipped glyph dataset", () => {
  it("covers all 114 surahs and 6,236 ayahs with a page for every word", () => {
    const surahs = Object.keys(data);
    expect(surahs).toHaveLength(114);
    let ayahs = 0;
    for (const surah of surahs) {
      const decoded = decodeSurahGlyphs(data as GlyphWordData, Number(surah));
      expect(decoded, `surah ${surah}`).not.toBeNull();
      ayahs += Object.keys(decoded!).length;
    }
    expect(ayahs).toBe(6236);
  });

  it("serves the first ayah of Al-Fatihah on page 1 and every verse the glyph script is on", () => {
    const words = getAyahGlyphs(1, 1)!;
    expect(words).toHaveLength(5);
    expect(words.every((word) => word.page === 1)).toBe(true);
  });
});
