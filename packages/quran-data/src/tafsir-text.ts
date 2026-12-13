import { z } from "zod";
import { QuranSourceSchema, SURAH_AYAH_COUNTS } from "./index";

/** Converts the HTML QUL ships in tafsir text to plain text with blank lines between blocks. The reader renders it as text, never as HTML. */
export function htmlToPlainText(html: string): string {
  const named: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
  return html
    .replace(/<\s*(script|style)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/giu, "")
    .replace(/<\s*br\s*\/?>/giu, "\n")
    .replace(/<\s*\/\s*(p|div|h[1-6]|li|ol|ul|blockquote)\s*>/giu, "\n\n")
    .replace(/<[^>]*>/gu, "")
    .replace(/&(#x[\da-f]+|#\d+|[a-z]+);/giu, (whole, entity: string) => {
      if (entity.startsWith("#x") || entity.startsWith("#X")) return safeCodePoint(Number.parseInt(entity.slice(2), 16), whole);
      if (entity.startsWith("#")) return safeCodePoint(Number.parseInt(entity.slice(1), 10), whole);
      return named[entity.toLowerCase()] ?? whole;
    })
    .replace(/[ \t ]+\n/gu, "\n")
    .replace(/\n{3,}/gu, "\n\n")
    .trim();
}

function safeCodePoint(value: number, fallback: string) {
  return Number.isInteger(value) && value > 0 && value <= 0x10ffff ? String.fromCodePoint(value) : fallback;
}

export type TafsirRow = { key: string; groupKey?: string; text?: string };

/**
 * Per-surah tafsir: ayah number to its text, or to the number of an earlier ayah in the same surah whose
 * text covers it (QUL groups neighbouring ayahs under one commentary).
 */
export type SurahTafsir = Record<string, string | number>;

/** Builds `{ surah: SurahTafsir }` from rows, resolving groups and rejecting unknown or cross-surah references. */
export function buildTafsirBySurah(rows: readonly TafsirRow[]): Record<number, SurahTafsir> {
  const result: Record<number, SurahTafsir> = {};
  const seen = new Set<string>();
  const crossSurah: Array<{ surah: number; ayah: number; target: string }> = [];
  for (const row of rows) {
    const [surah, ayah] = row.key.split(":").map(Number) as [number, number];
    const count = SURAH_AYAH_COUNTS[surah - 1];
    if (count === undefined || !Number.isInteger(ayah) || ayah < 1 || ayah > count) throw new Error(`Unknown verse ${row.key}`);
    if (seen.has(row.key)) throw new Error(`Duplicate verse ${row.key}`);
    seen.add(row.key);
    const text = row.text ? htmlToPlainText(row.text) : "";
    const target = row.groupKey && row.groupKey !== row.key ? row.groupKey : null;
    const entry = (result[surah] ??= {});
    if (text) entry[String(ayah)] = text;
    else if (target) {
      const [groupSurah, groupAyah] = target.split(":").map(Number) as [number, number];
      if (!Number.isInteger(groupSurah) || !Number.isInteger(groupAyah)) throw new Error(`Bad tafsir group ${row.key} -> ${target}`);
      // A group that crosses a surah boundary (8:75 and 9:1) cannot point inside one file, so its text is copied.
      if (groupSurah !== surah) crossSurah.push({ surah, ayah, target });
      else entry[String(ayah)] = groupAyah;
    }
  }
  for (const { surah, ayah, target } of crossSurah) {
    const [groupSurah, groupAyah] = target.split(":").map(Number) as [number, number];
    const text = result[groupSurah]?.[String(groupAyah)];
    if (typeof text !== "string") throw new Error(`Tafsir ${surah}:${ayah} points at ${target}, which has no text`);
    result[surah]![String(ayah)] = text;
  }
  for (const [surah, entries] of Object.entries(result)) {
    for (const [ayah, value] of Object.entries(entries)) {
      if (typeof value === "number" && typeof entries[String(value)] !== "string") {
        throw new Error(`Tafsir ${surah}:${ayah} points at ${surah}:${value}, which has no text`);
      }
    }
  }
  return result;
}

/** Reads QUL JSON (`{"1:1":{"text":...}}`, aliases as `"1:7":"1:6"`) into rows. */
export function rowsFromQulJson(input: unknown): TafsirRow[] {
  if (!input || typeof input !== "object") throw new Error("Tafsir file must be an object keyed by verse.");
  return Object.entries(input as Record<string, unknown>).map(([key, value]) => {
    if (typeof value === "string") return { key, groupKey: value };
    const entry = value as { text?: unknown; ayah_keys?: unknown };
    if (typeof entry?.text !== "string") throw new Error(`Tafsir ${key} has no text.`);
    return { key, text: entry.text };
  });
}

export const TafsirLibrarySchema = z
  .object({
    sources: z.array(
      z.object({ id: z.string().regex(/^[a-z0-9-]+$/u), name: z.string().min(1), source: QuranSourceSchema }).strict(),
    ),
  })
  .strict()
  .superRefine((library, context) => {
    if (new Set(library.sources.map((source) => source.id)).size !== library.sources.length) {
      context.addIssue({ code: z.ZodIssueCode.custom, message: "Duplicate tafsir id", path: ["sources"] });
    }
  });
export type TafsirLibrary = z.infer<typeof TafsirLibrarySchema>;

/** Resolves one ayah in a per-surah file, following a group reference once. */
export function resolveTafsir(surah: SurahTafsir, ayah: number): string | undefined {
  const value = surah[String(ayah)];
  if (typeof value === "number") {
    const target = surah[String(value)];
    return typeof target === "string" ? target : undefined;
  }
  return value;
}
