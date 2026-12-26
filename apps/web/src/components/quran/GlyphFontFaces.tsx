import { glyphFontUrl } from "@/lib/reader/glyph-font";

/** `@font-face` rules for the QPC page fonts the given glyph words use. Renders nothing without pages. */
export function GlyphFontFaces({ pages }: Readonly<{ pages: readonly number[] }>) {
  if (pages.length === 0) return null;
  return (
    <style>
      {pages
        .map(
          (page) =>
            `@font-face{font-family:"qpc-p${page}";src:url(${JSON.stringify(glyphFontUrl(page))}) format("woff2");font-display:block}`,
        )
        .join("")}
    </style>
  );
}
