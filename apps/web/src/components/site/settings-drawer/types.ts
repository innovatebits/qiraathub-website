import type { GlyphWord } from "@/lib/reader/glyph-font";

export type DrawerTranslation = Readonly<{
  id: string;
  name: string;
  language: string;
}>;

export type DrawerFeatures = Readonly<{
  translations: boolean;
  transliteration: boolean;
  mushafLayout: boolean;
  wordByWord?: boolean;
}>;

/** Al-Fatihah, shown in the Preview box so a change is visible before the panel is closed. */
export type DrawerPreview = Readonly<{
  ayahs: readonly {
    number: number;
    arabic: string;
    translation: string | null;
    /** QPC glyph words, so the preview shows the same script as the reader. */
    glyphWords?: readonly GlyphWord[] | null;
  }[];
  words: readonly { arabic: string; gloss: string | null; glyph?: GlyphWord | null }[];
}>;

export type TabId = "arabic" | "translation" | "words" | "reading" | "theme";
