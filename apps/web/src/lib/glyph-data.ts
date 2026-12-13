import { featureFlags } from "./features";
import { loadDevLayout, type RawLayout } from "./dev-mushaf";

/** One word of the QPC V2 glyph script: a private-use character drawn from that page's own font. */
export type GlyphWord = Readonly<{ glyph: string; page: number }>;
export type SurahGlyphs = Readonly<Record<number, readonly GlyphWord[]>>;

const pageOfWordCache = new WeakMap<RawLayout, Uint16Array>();

/** Page number of every word, indexed by word id (ids are 1-based and contiguous). */
function pageOfWord(layout: RawLayout): Uint16Array {
  const cached = pageOfWordCache.get(layout);
  if (cached) return cached;
  const pages = new Uint16Array(layout.words.length + 1);
  for (const page of layout.pages) {
    for (const line of page.lines) {
      if (line.type !== "ayah" || line.firstWordId === null || line.lastWordId === null) continue;
      for (let id = line.firstWordId; id <= line.lastWordId; id += 1) pages[id] = page.page;
    }
  }
  pageOfWordCache.set(layout, pages);
  return pages;
}

/**
 * Glyph words of every ayah in a surah, each tagged with its page, from a QUL page/line layout. The
 * ayah-end marker is one of the words. Returns null when a word has no page, so the reader falls back to
 * Unicode text instead of showing a broken verse.
 */
export function buildSurahGlyphs(layout: RawLayout, surah: number): SurahGlyphs | null {
  const pages = pageOfWord(layout);
  const result: Record<number, GlyphWord[]> = {};
  for (const word of layout.words) {
    if (word.surah !== surah) continue;
    const page = pages[word.id];
    if (!page) return null;
    (result[word.ayah] ??= []).push({ glyph: word.glyph, page });
  }
  return Object.keys(result).length > 0 ? result : null;
}

/**
 * Glyph script for a surah, or null when `glyphScript` is off or the data is missing. The QUL layout and
 * fonts are rights-unconfirmed and git-ignored, so this only finds data in development; production builds
 * always fall back to the Unicode text until the licence is recorded and a delivery plan exists.
 */
export function getSurahGlyphs(surah: number): SurahGlyphs | null {
  if (!featureFlags.glyphScript) return null;
  const layout = loadDevLayout();
  return layout ? buildSurahGlyphs(layout, surah) : null;
}

/** Pages whose font the surah needs, ascending. */
export function glyphPages(glyphs: SurahGlyphs): number[] {
  const pages = new Set<number>();
  for (const words of Object.values(glyphs)) for (const word of words) pages.add(word.page);
  return [...pages].sort((a, b) => a - b);
}

/** Where a page's font is served from: a CDN base when configured, otherwise the development route. */
export function glyphFontUrl(page: number, base = process.env.NEXT_PUBLIC_QPC_FONT_BASE): string {
  return base ? `${base.replace(/\/+$/u, "")}/p${page}.woff2` : `/api/dev/qpc-font/${page}`;
}
