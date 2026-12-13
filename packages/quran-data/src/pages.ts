import { z } from "zod";
import pagesJson from "./data/page-starts.json";
import { EXPECTED_SURAH_COUNT, QuranRightsReviewSchema, SURAH_AYAH_COUNTS } from "./index";

/** Number of pages in the 15-line Madani Mushaf layout this index is derived from. */
export const MUSHAF_PAGE_COUNT = 604;

export const QuranPageStartSchema = z
  .object({
    page: z.number().int().min(1).max(MUSHAF_PAGE_COUNT),
    surah: z.number().int().min(1).max(EXPECTED_SURAH_COUNT),
    ayah: z.number().int().positive(),
  })
  .strict();
export type QuranPageStart = z.infer<typeof QuranPageStartSchema>;

const QuranPageProvenanceSchema = z
  .object({
    sourceName: z.string().min(1),
    sourceUrl: z.string().url(),
    edition: z.string().min(1),
    derivation: z.string().min(1),
    retrievedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/u),
    license: z.null(),
    licenseStatus: z.literal("unknown"),
    rightsReview: QuranRightsReviewSchema,
  })
  .strict();

/** 1-based position of an ayah in the whole Quran (1:1 is 1, 114:6 is 6236); undefined for an ayah that does not exist. */
export function ordinal(start: { surah: number; ayah: number }): number | undefined {
  const count = SURAH_AYAH_COUNTS[start.surah - 1];
  if (count === undefined || start.ayah < 1 || start.ayah > count) return undefined;
  return SURAH_AYAH_COUNTS.slice(0, start.surah - 1).reduce((sum, value) => sum + value, 0) + start.ayah;
}

export const QuranPageResourceSchema = z
  .object({
    provenance: QuranPageProvenanceSchema,
    pages: z.array(QuranPageStartSchema).length(MUSHAF_PAGE_COUNT),
  })
  .strict()
  .superRefine((resource, context) => {
    let previous = 0;
    resource.pages.forEach((page, index) => {
      if (page.page !== index + 1) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Expected page ${index + 1}, received ${page.page}`,
          path: ["pages", index, "page"],
        });
      }
      const current = ordinal(page);
      if (current === undefined) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Invalid ayah ${page.surah}:${page.ayah} on page ${page.page}`,
          path: ["pages", index],
        });
        return;
      }
      // A page can begin inside the verse the previous page began in, but never earlier.
      if (current < previous) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Page ${page.page} starts before page ${page.page - 1}`,
          path: ["pages", index],
        });
      }
      previous = current;
    });
    const first = resource.pages[0];
    if (first && (first.surah !== 1 || first.ayah !== 1)) {
      context.addIssue({ code: z.ZodIssueCode.custom, message: "Page 1 must start at 1:1", path: ["pages", 0] });
    }
  });
export type QuranPageResource = z.infer<typeof QuranPageResourceSchema>;

export function parseQuranPageResource(input: unknown): QuranPageResource {
  return QuranPageResourceSchema.parse(input);
}

const pageResource = parseQuranPageResource(pagesJson as unknown);

/** The surah:ayah each of the 604 pages begins on (the verse of its first word). */
export function getPageIndex(): QuranPageStart[] {
  return pageResource.pages.map((page) => ({ ...page }));
}

export function getPageResource(): QuranPageResource {
  return pageResource;
}

const pageStartOrdinals = pageResource.pages.map((page) => ordinal(page) ?? 0);

/**
 * The Mushaf page an ayah is on. The index records the verse of each page's first word, so a verse is
 * placed on the last page that starts at or before it. For the few verses that begin on one page and
 * run onto the next, a page that opens mid-verse is reported for the whole verse; the exact line-level
 * page needs the glyph layout, which is rights-blocked.
 */
export function getPageForAyah(surah: number, ayah: number): number | undefined {
  const target = ordinal({ surah, ayah });
  if (target === undefined) return undefined;
  let low = 0;
  let high = pageStartOrdinals.length - 1;
  while (low < high) {
    const middle = Math.ceil((low + high) / 2);
    if ((pageStartOrdinals[middle] ?? 0) <= target) low = middle;
    else high = middle - 1;
  }
  return low + 1;
}

type LayoutForPages = {
  words: ReadonlyArray<{ id: number; surah: number; ayah: number }>;
  pages: ReadonlyArray<{
    page: number;
    lines: ReadonlyArray<{ type: string; firstWordId: number | null }>;
  }>;
};

/** Derive each page's first verse from a page/line layout: the verse of its first ayah-line word. */
export function derivePageStarts(layout: LayoutForPages): QuranPageStart[] {
  const starts: QuranPageStart[] = [];
  for (const page of layout.pages) {
    const line = page.lines.find((candidate) => candidate.type === "ayah" && candidate.firstWordId !== null);
    const word = line?.firstWordId ? layout.words[line.firstWordId - 1] : undefined;
    if (word && word.id === line?.firstWordId) starts.push({ page: page.page, surah: word.surah, ayah: word.ayah });
  }
  return starts;
}
