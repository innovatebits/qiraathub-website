import { z } from "zod";
import hizbJson from "./data/hizb-rub.json";
import { QuranSourceSchema } from "./index";
import { ordinal } from "./pages";

export const HIZB_COUNT = 60;
export const RUB_COUNT = 240;

const VerseKeySchema = z.string().regex(/^\d{1,3}:\d{1,3}$/u);
const StartSchema = z.object({ number: z.number().int().positive(), start: VerseKeySchema }).strict();

/**
 * Hizb (60) and Rub el Hizb / quarter (240) start verses, imported from the QUL Hizb and Rub metadata
 * files by `scripts/import-qul-hizb.ts`. `source: null` with empty lists means nothing is imported yet; the
 * reader then leaves "Hizb" out of the context bar rather than guessing.
 */
export const HizbResourceSchema = z
  .object({
    source: QuranSourceSchema.nullable(),
    hizbs: z.array(StartSchema),
    rubs: z.array(StartSchema),
  })
  .strict()
  .superRefine((resource, context) => {
    const empty = resource.hizbs.length === 0 && resource.rubs.length === 0;
    if (empty) {
      if (resource.source !== null) {
        context.addIssue({ code: z.ZodIssueCode.custom, message: "An empty resource must not cite a source", path: ["source"] });
      }
      return;
    }
    if (resource.source === null) {
      context.addIssue({ code: z.ZodIssueCode.custom, message: "Imported hizb data must cite its source", path: ["source"] });
    }
    for (const [field, expected, list] of [
      ["hizbs", HIZB_COUNT, resource.hizbs],
      ["rubs", RUB_COUNT, resource.rubs],
    ] as const) {
      if (list.length !== expected) {
        context.addIssue({ code: z.ZodIssueCode.custom, message: `Expected ${expected} ${field}, received ${list.length}`, path: [field] });
        continue;
      }
      let previous = 0;
      list.forEach((item, index) => {
        const [surah, ayah] = item.start.split(":").map(Number) as [number, number];
        const position = ordinal({ surah, ayah });
        if (item.number !== index + 1 || position === undefined || position <= previous) {
          context.addIssue({
            code: z.ZodIssueCode.custom,
            message: `${field} entry ${index + 1} is out of order or not a real verse (${item.start})`,
            path: [field, index],
          });
          return;
        }
        previous = position;
      });
    }
    if (resource.hizbs[0] && resource.hizbs[0].start !== "1:1") {
      context.addIssue({ code: z.ZodIssueCode.custom, message: "Hizb 1 must start at 1:1", path: ["hizbs", 0] });
    }
  });
export type HizbResource = z.infer<typeof HizbResourceSchema>;

type RawRow = Record<string, unknown>;

/**
 * Reads a QUL hizb or rub file into `{number, start}` rows. QUL ships these as a JSON array or as an object
 * keyed by number, each row carrying `first_verse_key`; both shapes are accepted.
 */
export function parseQulBoundaryRows(input: unknown, numberFields: readonly string[]): Array<{ number: number; start: string }> {
  const rows: Array<[string | null, RawRow]> = Array.isArray(input)
    ? (input as RawRow[]).map((row) => [null, row])
    : input && typeof input === "object"
      ? Object.entries(input as Record<string, RawRow>).map(([key, row]) => [key, row])
      : [];
  const result = rows.map(([key, row], index) => {
    const start = row?.first_verse_key;
    const named = numberFields.map((field) => row?.[field]).find((value) => value !== undefined);
    const number = Number(named ?? key ?? index + 1);
    if (typeof start !== "string" || !Number.isInteger(number)) {
      throw new Error(`Row ${index + 1} has no usable first_verse_key or number.`);
    }
    return { number, start };
  });
  return result.sort((a, b) => a.number - b.number);
}

export function parseHizbResource(input: unknown): HizbResource {
  return HizbResourceSchema.parse(input);
}

const resource = parseHizbResource(hizbJson as unknown);

export function hasHizbData(): boolean {
  return resource.hizbs.length > 0;
}

/** The last entry in `list` that starts at or before the ayah. Exported for tests. */
export function findBoundary(list: HizbResource["hizbs"], surah: number, ayah: number): number | undefined {
  const target = ordinal({ surah, ayah });
  if (target === undefined || list.length === 0) return undefined;
  let found: number | undefined;
  for (const item of list) {
    const [s, a] = item.start.split(":").map(Number) as [number, number];
    const position = ordinal({ surah: s, ayah: a }) ?? Number.POSITIVE_INFINITY;
    if (position <= target) found = item.number;
    else break;
  }
  return found;
}

/** Hizb (1 to 60) an ayah is in, or undefined when the hizb data has not been imported. */
export function getHizbForAyah(surah: number, ayah: number): number | undefined {
  return findBoundary(resource.hizbs, surah, ayah);
}

/** Rub el Hizb / quarter (1 to 240) an ayah is in, or undefined when not imported. */
export function getRubForAyah(surah: number, ayah: number): number | undefined {
  return findBoundary(resource.rubs, surah, ayah);
}
