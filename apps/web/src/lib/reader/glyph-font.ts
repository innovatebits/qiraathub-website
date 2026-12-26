/** One word of the QPC V2 glyph script: a private-use character drawn from that page's own font. */
export type GlyphWord = Readonly<{ glyph: string; page: number }>;

/** Where a page's font is served from: a CDN base when configured, otherwise the app's own static files. */
export function glyphFontUrl(page: number, base = process.env.NEXT_PUBLIC_QPC_FONT_BASE): string {
  return base ? `${base.replace(/\/+$/u, "")}/p${page}.woff2` : `/fonts/qpc-v2/p${page}.woff2`;
}

/** Distinct pages used by a list of glyph-word lists, ascending. */
export function glyphPagesOf(lists: readonly (readonly GlyphWord[] | null | undefined)[]): number[] {
  const pages = new Set<number>();
  for (const list of lists) for (const word of list ?? []) pages.add(word.page);
  return [...pages].sort((a, b) => a - b);
}
