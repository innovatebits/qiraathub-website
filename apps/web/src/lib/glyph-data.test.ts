import { describe, expect, it } from "vitest";
import type { RawLayout } from "./dev-mushaf";
import { buildSurahGlyphs, glyphFontUrl, glyphPages } from "./glyph-data";

const layout: RawLayout = {
  words: [
    { id: 1, surah: 1, ayah: 1, glyph: "a", text: "a" },
    { id: 2, surah: 1, ayah: 1, glyph: "b", text: "b" },
    { id: 3, surah: 1, ayah: 2, glyph: "c", text: "c" },
    { id: 4, surah: 2, ayah: 1, glyph: "d", text: "d" },
  ],
  pages: [
    { page: 1, lines: [{ type: "surah_name", centered: true, surah: 1, firstWordId: null, lastWordId: null }, { type: "ayah", centered: false, surah: null, firstWordId: 1, lastWordId: 2 }] },
    { page: 2, lines: [{ type: "ayah", centered: false, surah: null, firstWordId: 3, lastWordId: 4 }] },
  ],
};

describe("glyph data", () => {
  it("groups a surah's words by ayah and tags each with its page", () => {
    const glyphs = buildSurahGlyphs(layout, 1)!;
    expect(glyphs[1]).toEqual([{ glyph: "a", page: 1 }, { glyph: "b", page: 1 }]);
    expect(glyphs[2]).toEqual([{ glyph: "c", page: 2 }]);
    expect(glyphPages(glyphs)).toEqual([1, 2]);
  });

  it("returns null for an unknown surah or when a word has no page", () => {
    expect(buildSurahGlyphs(layout, 3)).toBeNull();
    const broken: RawLayout = { ...layout, pages: layout.pages.slice(0, 1) };
    expect(buildSurahGlyphs(broken, 2)).toBeNull();
  });

  it("builds font URLs from the CDN base when given, otherwise the dev route", () => {
    expect(glyphFontUrl(5, "https://cdn.example.org/qpc/")).toBe("https://cdn.example.org/qpc/p5.woff2");
    expect(glyphFontUrl(5, undefined)).toBe("/api/dev/qpc-font/5");
  });
});
