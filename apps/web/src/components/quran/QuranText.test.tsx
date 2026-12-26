import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { glyphPagesOf } from "@/lib/reader/glyph-font";
import { GlyphFontFaces } from "./GlyphFontFaces";
import { QuranText } from "./QuranText";

describe("QuranText", () => {
  it("shows the Unicode text with the shared Arabic font class and default size", () => {
    const markup = renderToStaticMarkup(createElement(QuranText, { baseRem: 2, text: "بِسْمِ" }));
    expect(markup).toContain("بِسْمِ");
    expect(markup).toContain('class="arabic quran-text"');
    expect(markup).toContain('dir="rtl"');
    expect(markup).toContain("font-size:2rem");
    expect(markup).not.toContain("qpc-p");
  });

  it("draws glyph words from their page fonts and keeps the Unicode text for screen readers", () => {
    const markup = renderToStaticMarkup(
      createElement(QuranText, {
        baseRem: 2,
        text: "بِسْمِ",
        glyphWords: [{ glyph: "\uFB51", page: 1 }, { glyph: "\uFB52", page: 2 }],
      }),
    );
    expect(markup).toContain("quran-text--glyph");
    expect(markup).toContain("qpc-p1");
    expect(markup).toContain("qpc-p2");
    expect(markup).toContain('class="sr-only">بِسْمِ');
    expect(markup).toContain('aria-hidden="true"');
  });

  it("falls back to Unicode when the glyph list is empty", () => {
    const markup = renderToStaticMarkup(createElement(QuranText, { baseRem: 1, text: "x", glyphWords: [] }));
    expect(markup).not.toContain("quran-text--glyph");
  });
});

describe("GlyphFontFaces", () => {
  it("renders nothing without pages and one rule per page otherwise", () => {
    expect(renderToStaticMarkup(createElement(GlyphFontFaces, { pages: [] }))).toBe("");
    const markup = renderToStaticMarkup(createElement(GlyphFontFaces, { pages: [3, 4] }));
    expect(markup.match(/@font-face/gu)).toHaveLength(2);
  });

  it("collects distinct pages across lists", () => {
    expect(glyphPagesOf([[{ glyph: "a", page: 5 }], null, [{ glyph: "b", page: 2 }, { glyph: "c", page: 5 }]])).toEqual([2, 5]);
  });
});
