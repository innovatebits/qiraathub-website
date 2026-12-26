"use client";

import { QuranText } from "@/components/quran/QuranText";
import { GlyphFontFaces } from "@/components/quran/GlyphFontFaces";
import { glyphPagesOf } from "@/lib/reader/glyph-font";
import {
  arabicSizeRem,
  DEFAULT_DISPLAY,
  translationSizeRem,
  useReaderDisplay,
  wordSizeRem,
} from "@/lib/reader/reader-display";
import type { DrawerPreview, TabId } from "./types";

/** The live Preview box at the top of each tab; it follows the settings below it. */
export function PreviewBox({
  tab,
  preview,
  translationTexts,
  showTranslation,
}: Readonly<{
  tab: TabId;
  preview: DrawerPreview;
  translationTexts: Record<string, string> | null;
  showTranslation: boolean;
}>) {
  const display = useReaderDisplay();
  const first = preview.ayahs[0];
  if (!first) return null;
  const translationOf = (ayah: DrawerPreview["ayahs"][number]) =>
    translationTexts ? (translationTexts[String(ayah.number)] ?? null) : ayah.translation;
  const translationStyle = {
    fontSize: `${translationSizeRem(display.translationScale)}rem`,
    textAlign: display.translationLayout === "justified" ? ("justify" as const) : undefined,
  };

  return (
    <div aria-label="Preview" className="settings-drawer__preview" role="group">
      <p className="settings-drawer__preview-title">Preview:</p>
      <GlyphFontFaces
        pages={glyphPagesOf([
          first.glyphWords,
          ...preview.words.map((word) => (word.glyph ? [word.glyph] : null)),
        ])}
      />
      {tab === "words" ? (
        <p className="settings-drawer__preview-words" dir="rtl" lang="ar">
          {preview.words.map((word, index) => (
            <span className="settings-drawer__word" key={index}>
              {display.wordHover.includes("translation") && index === 2 && word.gloss ? (
                <span className="settings-drawer__tooltip" dir="ltr" role="tooltip">
                  {word.gloss}
                </span>
              ) : null}
              <QuranText
                as="span"
                baseRem={arabicSizeRem(DEFAULT_DISPLAY.arabicScale)}
                className="settings-drawer__word-text"
                glyphWords={word.glyph ? [word.glyph] : null}
                text={word.arabic}
              />
              {display.wordBelow.includes("translation") && word.gloss ? (
                <span
                  className="settings-drawer__word-below"
                  dir="ltr"
                  style={{ fontSize: `${wordSizeRem(display.wordScale)}rem` }}
                >
                  {word.gloss}
                </span>
              ) : null}
            </span>
          ))}
        </p>
      ) : (
        <QuranText
          baseRem={arabicSizeRem(DEFAULT_DISPLAY.arabicScale)}
          className="settings-drawer__preview-arabic"
          glyphWords={first.glyphWords}
          text={first.arabic}
        />
      )}
      {showTranslation && tab === "translation"
        ? preview.ayahs.map((ayah) => {
            const text = translationOf(ayah);
            return text ? (
              <p
                className="settings-drawer__preview-translation"
                key={ayah.number}
                style={translationStyle}
              >
                {ayah.number}. {text}
              </p>
            ) : null;
          })
        : null}
      {showTranslation && tab !== "translation" && translationOf(first) ? (
        <p className="settings-drawer__preview-translation" style={translationStyle}>
          {translationOf(first)}
        </p>
      ) : null}
    </div>
  );
}
