import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

/**
 * Development-only access to the QUL page/line layout and QPC V2 page fonts.
 *
 * QUL lists these resources' licence as unconfirmed (see docs/OPEN_SOURCE_REUSE_AUDIT.md), so they
 * live in the git-ignored `.staging/` folder and are never served in production builds. Every
 * function returns `null`/`false` when data is absent or `NODE_ENV` is `production`.
 */

export const MUSHAF_PAGE_COUNT = 604;

export type MushafWord = { id: number; surah: number; ayah: number; glyph: string; text: string };
export type MushafLine =
  | { kind: "surah_name"; centered: boolean; surah: number }
  | { kind: "basmallah"; centered: boolean }
  | { kind: "ayah"; centered: boolean; words: MushafWord[] };
export type MushafPage = { page: number; lines: MushafLine[] };

type RawLayout = {
  words: Array<{ id: number; surah: number; ayah: number; glyph: string; text: string }>;
  pages: Array<{
    page: number;
    lines: Array<{
      type: "surah_name" | "basmallah" | "ayah";
      centered: boolean;
      surah: number | null;
      firstWordId: number | null;
      lastWordId: number | null;
    }>;
  }>;
};

export function isValidMushafPage(value: number): boolean {
  return Number.isInteger(value) && value >= 1 && value <= MUSHAF_PAGE_COUNT;
}

/** Pure transform from the raw layout file to one renderable page. Exported for tests. */
export function buildMushafPage(layout: RawLayout, pageNumber: number): MushafPage | null {
  const page = layout.pages.find((candidate) => candidate.page === pageNumber);
  if (!page) return null;

  const lines: MushafLine[] = [];
  for (const line of page.lines) {
    if (line.type === "surah_name") {
      if (line.surah === null) return null;
      lines.push({ kind: "surah_name", centered: line.centered, surah: line.surah });
    } else if (line.type === "basmallah") {
      lines.push({ kind: "basmallah", centered: line.centered });
    } else {
      if (line.firstWordId === null || line.lastWordId === null) return null;
      // Word ids are contiguous and 1-based, so the slice is [first-1, last).
      const words = layout.words.slice(line.firstWordId - 1, line.lastWordId);
      if (words.length === 0 || words[0]?.id !== line.firstWordId || words.at(-1)?.id !== line.lastWordId) return null;
      lines.push({ kind: "ayah", centered: line.centered, words });
    }
  }
  return { page: pageNumber, lines };
}

/** First page on which a surah starts, from its `surah_name` line. */
export function findSurahStartPage(layout: RawLayout, surah: number): number | null {
  for (const page of layout.pages) {
    if (page.lines.some((line) => line.type === "surah_name" && line.surah === surah)) return page.page;
  }
  return null;
}

/** The surah:ayah at which each page begins, from its first ayah line. Pages without one are skipped. */
export function getPageStarts(layout: RawLayout): Array<{ page: number; surah: number; ayah: number }> {
  const starts: Array<{ page: number; surah: number; ayah: number }> = [];
  for (const page of layout.pages) {
    const line = page.lines.find((candidate) => candidate.type === "ayah" && candidate.firstWordId !== null);
    const word = line?.firstWordId ? layout.words[line.firstWordId - 1] : undefined;
    if (word && word.id === line?.firstWordId) starts.push({ page: page.page, surah: word.surah, ayah: word.ayah });
  }
  return starts;
}

function stagingRoot() {
  const candidates = [path.resolve(process.cwd(), "../../.staging"), path.resolve(process.cwd(), ".staging")];
  return candidates.find((candidate) => existsSync(candidate)) ?? null;
}

let cachedLayout: RawLayout | null | undefined;

export function loadDevLayout(): RawLayout | null {
  if (process.env.NODE_ENV === "production") return null;
  if (cachedLayout !== undefined) return cachedLayout;
  const root = stagingRoot();
  const file = root ? path.join(root, "generated", "glyph-layout.json") : null;
  try {
    cachedLayout = file && existsSync(file) ? (JSON.parse(readFileSync(file, "utf8")) as RawLayout) : null;
  } catch {
    cachedLayout = null;
  }
  return cachedLayout;
}

export function readDevFont(pageNumber: number): Buffer | null {
  if (process.env.NODE_ENV === "production" || !isValidMushafPage(pageNumber)) return null;
  const root = stagingRoot();
  if (!root) return null;
  const file = path.join(root, "qul", "qpc-v2-font", "extracted", `p${pageNumber}.woff2`);
  return existsSync(file) ? readFileSync(file) : null;
}
