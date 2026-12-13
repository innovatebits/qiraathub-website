import { z } from "zod";
import infoJson from "./data/surah-info.json";
import { EXPECTED_SURAH_COUNT, QuranSourceSchema } from "./index";

/**
 * English surah introductions imported from the QUL Surah Info resource by `scripts/import-qul-surah-info.ts`.
 * `source: null` with no surahs means nothing is imported. `translatedName` ("The Opener") is stored only
 * when the import was told to trust the file's name column, so a transliteration is never shown as a meaning.
 */
export const SurahInfoResourceSchema = z
  .object({
    source: QuranSourceSchema.nullable(),
    surahs: z.array(
      z
        .object({
          number: z.number().int().min(1).max(EXPECTED_SURAH_COUNT),
          translatedName: z.string().min(1).optional(),
          shortText: z.string().min(1),
          text: z.string().min(1).optional(),
        })
        .strict(),
    ),
  })
  .strict()
  .superRefine((resource, context) => {
    if (resource.surahs.length === 0) {
      if (resource.source !== null) {
        context.addIssue({ code: z.ZodIssueCode.custom, message: "An empty resource must not cite a source", path: ["source"] });
      }
      return;
    }
    if (resource.source === null) {
      context.addIssue({ code: z.ZodIssueCode.custom, message: "Imported surah info must cite its source", path: ["source"] });
    }
    const seen = new Set<number>();
    resource.surahs.forEach((surah, index) => {
      if (seen.has(surah.number)) {
        context.addIssue({ code: z.ZodIssueCode.custom, message: `Duplicate surah ${surah.number}`, path: ["surahs", index] });
      }
      seen.add(surah.number);
    });
  });
export type SurahInfoResource = z.infer<typeof SurahInfoResourceSchema>;

export function parseSurahInfoResource(input: unknown): SurahInfoResource {
  return SurahInfoResourceSchema.parse(input);
}

const resource = parseSurahInfoResource(infoJson as unknown);

export function getSurahInfo(surah: number): { translatedName?: string; shortText: string; text?: string } | undefined {
  const entry = resource.surahs.find((item) => item.number === surah);
  if (!entry) return undefined;
  return {
    ...(entry.translatedName ? { translatedName: entry.translatedName } : {}),
    shortText: entry.shortText,
    ...(entry.text ? { text: entry.text } : {}),
  };
}

export function getSurahInfoSource() {
  return resource.source;
}
