import { z } from "zod";
import { QuranSourceSchema, type QuranSource } from "./index";

export const GLYPH_EXPECTED_WORD_COUNT = 83668;
export const GLYPH_EXPECTED_VERSE_COUNT = 6236;
export const GLYPH_EXPECTED_PAGE_COUNT = 604;
export const GLYPH_MAX_LINES_PER_PAGE = 15;

export const GlyphWordSchema = z
  .object({
    id: z.number().int().positive(),
    surah: z.number().int().min(1).max(114),
    ayah: z.number().int().min(1),
    position: z.number().int().min(1),
    glyph: z.string().min(1),
    text: z.string().min(1),
  })
  .strict();
export type GlyphWord = z.infer<typeof GlyphWordSchema>;

export const GlyphLineSchema = z
  .object({
    line: z.number().int().min(1),
    type: z.enum(["ayah", "basmallah", "surah_name"]),
    centered: z.boolean(),
    surah: z.number().int().min(1).max(114).nullable(),
    firstWordId: z.number().int().positive().nullable(),
    lastWordId: z.number().int().positive().nullable(),
  })
  .strict();
export type GlyphLine = z.infer<typeof GlyphLineSchema>;

export const GlyphLayoutSchema = z
  .object({
    glyphSource: QuranSourceSchema,
    layoutSource: QuranSourceSchema,
    textSource: QuranSourceSchema,
    words: z.array(GlyphWordSchema),
    pages: z.array(z.object({ page: z.number().int().min(1), lines: z.array(GlyphLineSchema) }).strict()),
  })
  .strict();
export type GlyphLayout = z.infer<typeof GlyphLayoutSchema>;

export type GlyphLayoutRow = {
  page_number: number;
  line_number: number;
  line_type: string;
  is_centered: number;
  first_word_id: number | string;
  last_word_id: number | string;
  surah_number: number | string;
};

type SourceWord = { id: number; surah: string; ayah: string; word: string; location: string; text: string };

export type GlyphExpectations = {
  words: number;
  verses: number;
  pages: number;
  linesPerPage: number;
};

export const FULL_GLYPH_EXPECTATIONS: GlyphExpectations = {
  words: GLYPH_EXPECTED_WORD_COUNT,
  verses: GLYPH_EXPECTED_VERSE_COUNT,
  pages: GLYPH_EXPECTED_PAGE_COUNT,
  linesPerPage: GLYPH_MAX_LINES_PER_PAGE,
};

function toNumberOrNull(value: number | string): number | null {
  if (value === "" || value === null || value === undefined) return null;
  const parsed = Number(value);
  if (!Number.isInteger(parsed)) throw new Error(`Invalid numeric layout value: ${String(value)}`);
  return parsed;
}

function readWords(input: unknown, label: string): Map<string, SourceWord> {
  if (typeof input !== "object" || input === null || Array.isArray(input)) {
    throw new Error(`${label} must be an object keyed by word location.`);
  }
  const map = new Map<string, SourceWord>();
  for (const [key, raw] of Object.entries(input)) {
    const word = raw as SourceWord;
    if (!word || word.location !== key || typeof word.text !== "string" || !Number.isInteger(word.id)) {
      throw new Error(`Invalid ${label} word ${key}`);
    }
    map.set(key, word);
  }
  return map;
}

/**
 * Joins the QPC V2 glyph words, the Hafs Unicode words and the page/line layout into one
 * validated structure. Glyph text is preserved byte for byte; nothing is normalised.
 */
export function buildGlyphLayout(
  glyphInput: unknown,
  hafsInput: unknown,
  layoutRows: GlyphLayoutRow[],
  sources: { glyph: QuranSource; layout: QuranSource; text: QuranSource },
  expectations: GlyphExpectations = FULL_GLYPH_EXPECTATIONS,
): GlyphLayout {
  const glyphWords = readWords(glyphInput, "QPC V2 glyph");
  const hafsWords = readWords(hafsInput, "Hafs");

  if (glyphWords.size !== expectations.words) {
    throw new Error(`Expected ${expectations.words} glyph words, found ${glyphWords.size}.`);
  }
  if (hafsWords.size !== glyphWords.size) {
    throw new Error("Glyph and Hafs word counts differ.");
  }

  const words: GlyphWord[] = [];
  for (const [key, glyph] of glyphWords) {
    const hafs = hafsWords.get(key);
    if (!hafs || hafs.id !== glyph.id) throw new Error(`Hafs word ${key} is missing or has a different id.`);
    words.push({
      id: glyph.id,
      surah: Number(glyph.surah),
      ayah: Number(glyph.ayah),
      position: Number(glyph.word),
      glyph: glyph.text,
      text: hafs.text,
    });
  }
  words.sort((a, b) => a.id - b.id);
  words.forEach((word, index) => {
    if (word.id !== index + 1) throw new Error(`Glyph word ids are not contiguous at ${word.id}.`);
  });

  const verseKeys = new Set(words.map((word) => `${word.surah}:${word.ayah}`));
  if (verseKeys.size !== expectations.verses) {
    throw new Error(`Expected ${expectations.verses} verses, found ${verseKeys.size}.`);
  }

  const pages = new Map<number, GlyphLine[]>();
  for (const row of layoutRows) {
    const type = row.line_type;
    if (type !== "ayah" && type !== "basmallah" && type !== "surah_name") {
      throw new Error(`Unknown layout line type "${type}" on page ${row.page_number}.`);
    }
    const line = GlyphLineSchema.parse({
      line: row.line_number,
      type,
      centered: row.is_centered === 1,
      surah: toNumberOrNull(row.surah_number),
      firstWordId: toNumberOrNull(row.first_word_id),
      lastWordId: toNumberOrNull(row.last_word_id),
    });
    const lines = pages.get(row.page_number) ?? [];
    lines.push(line);
    pages.set(row.page_number, lines);
  }

  if (pages.size !== expectations.pages) {
    throw new Error(`Expected ${expectations.pages} pages, found ${pages.size}.`);
  }

  const covered = new Set<number>();
  const orderedPages = [...pages.entries()]
    .sort(([a], [b]) => a - b)
    .map(([page, lines]) => {
      lines.sort((a, b) => a.line - b.line);
      if (lines.length > expectations.linesPerPage) {
        throw new Error(`Page ${page} has ${lines.length} lines, expected at most ${expectations.linesPerPage}.`);
      }
      lines.forEach((line, index) => {
        if (line.line !== index + 1) throw new Error(`Page ${page} line numbers are not contiguous at ${line.line}.`);
      });
      for (const line of lines) {
        if (line.firstWordId === null || line.lastWordId === null) continue;
        if (line.firstWordId > line.lastWordId) throw new Error(`Page ${page} line ${line.line} range is reversed.`);
        for (let id = line.firstWordId; id <= line.lastWordId; id += 1) {
          if (covered.has(id)) throw new Error(`Word ${id} appears on more than one line.`);
          covered.add(id);
        }
      }
      return { page, lines };
    });

  orderedPages.forEach((entry, index) => {
    if (entry.page !== index + 1) throw new Error(`Layout pages are not contiguous at ${entry.page}.`);
  });
  if (covered.size !== words.length) {
    throw new Error(`Layout places ${covered.size} words; expected ${words.length}.`);
  }

  return GlyphLayoutSchema.parse({
    glyphSource: sources.glyph,
    layoutSource: sources.layout,
    textSource: sources.text,
    words,
    pages: orderedPages,
  });
}
