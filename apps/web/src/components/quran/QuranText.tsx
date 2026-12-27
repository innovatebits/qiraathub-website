"use client";

import { arabicScaleFactor, useReaderDisplay } from "@/lib/reader/reader-display";
import type { GlyphWord } from "@/lib/reader/glyph-font";

type QuranTextProps = Readonly<{
  /** Unicode Uthmani text: the fallback, and the accessible text when glyphs are drawn. */
  text: string;
  /** QPC V2 glyph words for the same text; when present they are drawn instead, as in the surah reader. */
  glyphWords?: readonly GlyphWord[] | null | undefined;
  /** Font size in rem at the default Arabic size setting; the user's setting scales it. */
  baseRem: number;
  as?: "p" | "span" | "div";
  className?: string;
}>;

/**
 * The one way Quran text is shown outside the surah reader's own verse list: same script (glyphs when the
 * data is available, Unicode otherwise), same font stack and the same Arabic size setting. Pair it with
 * `GlyphFontFaces` for the pages its glyph words use.
 */
export function QuranText({ text, glyphWords, baseRem, as: Tag = "p", className }: QuranTextProps) {
  const display = useReaderDisplay();
  const glyphs = glyphWords && glyphWords.length > 0 ? glyphWords : null;
  const classes = ["arabic", "quran-text", glyphs ? "quran-text--glyph" : null, className].filter(Boolean).join(" ");
  return (
    <Tag
      className={classes}
      dir="rtl"
      lang="ar"
      style={{ fontSize: `${Number((baseRem * arabicScaleFactor(display.arabicScale)).toFixed(4))}rem` }}
    >
      {glyphs ? (
        <>
          <span className="sr-only">{text}</span>
          <span aria-hidden="true" className="quran-text__glyphs">
            {glyphs.map((word, index) => (
              <span key={index} style={{ fontFamily: `"qpc-p${word.page}"` }}>
                {index > 0 ? " " : ""}
                {word.glyph}
              </span>
            ))}
          </span>
        </>
      ) : (
        text
      )}
    </Tag>
  );
}
