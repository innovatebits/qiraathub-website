import { featureFlags } from "../features/features";
import glyphWordData from "../../data/glyph-words.json";
import { glyphFontUrl, glyphPagesOf, type GlyphWord } from "./glyph-font";

export { glyphFontUrl, glyphPagesOf };
export type { GlyphWord };
export type SurahGlyphs = Readonly<Record<number, readonly GlyphWord[]>>;

/** Compact stored form: per surah and ayah, the glyphs joined by spaces and the page of each word. */
export type GlyphWordData = Readonly<Record<string, Readonly<Record<string, Readonly<{ g: string; p: readonly number[] }>>>>>;

/**
 * Glyph words of every ayah in a surah from the compact dataset, or null when the surah is absent or an
 * ayah's glyph and page counts disagree (the reader then falls back to Unicode text instead of a broken verse).
 */
export function decodeSurahGlyphs(data: GlyphWordData, surah: number): SurahGlyphs | null {
  const ayahs = data[String(surah)];
  if (!ayahs) return null;
  const result: Record<number, GlyphWord[]> = {};
  for (const [ayah, value] of Object.entries(ayahs)) {
    const glyphs = value.g.split(" ");
    if (glyphs.length !== value.p.length) return null;
    result[Number(ayah)] = glyphs.map((glyph, index) => ({ glyph, page: value.p[index]! }));
  }
  return Object.keys(result).length > 0 ? result : null;
}

const surahCache = new Map<number, SurahGlyphs | null>();

/**
 * Glyph script for a surah, or null when `glyphScript` is off. The data ships with the app
 * (`src/data/glyph-words.json`, built by `scripts/generate-glyph-words.ts`) and the page fonts are static
 * files under `public/fonts/qpc-v2/`, so development and production render the same script.
 */
export function getSurahGlyphs(surah: number): SurahGlyphs | null {
  if (!featureFlags.glyphScript) return null;
  const cached = surahCache.get(surah);
  if (cached !== undefined) return cached;
  const built = decodeSurahGlyphs(glyphWordData as GlyphWordData, surah);
  surahCache.set(surah, built);
  return built;
}

/** Glyph words of one ayah, or null when the glyph script is unavailable (callers then show Unicode text). */
export function getAyahGlyphs(surah: number, ayah: number): readonly GlyphWord[] | null {
  return getSurahGlyphs(surah)?.[ayah] ?? null;
}

/** Pages whose font the surah needs, ascending. */
export function glyphPages(glyphs: SurahGlyphs): number[] {
  const pages = new Set<number>();
  for (const words of Object.values(glyphs)) for (const word of words) pages.add(word.page);
  return [...pages].sort((a, b) => a - b);
}
