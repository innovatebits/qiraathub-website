"use client";

import type { SurahGlyphs } from "@/lib/reader/glyph-data";

/** The ayah's Arabic: glyph words or Unicode text, with each word's gloss when word-by-word is on. */
export function ArabicText({
  ayah,
  glyphWords,
  glosses,
  wordByWord,
  wordsBelow,
  wordsHover,
}: Readonly<{
  ayah: { number: number; textUthmani: string };
  glyphWords: SurahGlyphs[number] | undefined;
  glosses: readonly (string | null)[] | undefined;
  wordByWord: boolean;
  wordsBelow: boolean;
  wordsHover: boolean;
}>): React.ReactNode {
  const inline = wordByWord && (wordsBelow || wordsHover);
  const unicodeWords = ayah.textUthmani.split(/\s+/u).filter(Boolean);
  const count = glyphWords ? glyphWords.length : unicodeWords.length;
  // Glosses are matched by position, so they are used only when both lists have the same length.
  if (inline && glosses && glosses.length === count) {
    return (
      <>
        <span className="sr-only">{ayah.textUthmani}</span>
        <span aria-hidden="true" className="qr-words">
          {Array.from({ length: count }, (_, index) => {
            const gloss = glosses[index] ?? null;
            return (
              <span
                className="qr-word"
                data-gloss={wordsHover && gloss ? gloss : undefined}
                key={index}
                style={glyphWords ? { fontFamily: `"qpc-p${glyphWords[index]!.page}"` } : undefined}
                tabIndex={wordsHover && gloss ? 0 : undefined}
              >
                {glyphWords ? glyphWords[index]!.glyph : unicodeWords[index]}
                {wordsBelow && gloss ? (
                  <span className="qr-word__below" dir="ltr">
                    {gloss}
                  </span>
                ) : null}
              </span>
            );
          })}
        </span>
      </>
    );
  }
  if (glyphWords) {
    return (
      <>
        <span className="sr-only">{ayah.textUthmani}</span>
        <span aria-hidden="true" className="qr-glyphs">
          {glyphWords.map((word, index) => (
            // The space is a line-break opportunity; each word's glyph comes from its own page font.
            <span key={index} style={{ fontFamily: `"qpc-p${word.page}"` }}>
              {index > 0 ? " " : ""}
              {word.glyph}
            </span>
          ))}
        </span>
      </>
    );
  }
  return ayah.textUthmani;
}
