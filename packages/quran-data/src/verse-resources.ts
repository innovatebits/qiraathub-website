import { z } from "zod";
import answersJson from "./data/verse-resources/answers.json";
import hadithJson from "./data/verse-resources/hadith.json";
import lessonsJson from "./data/verse-resources/lessons.json";
import reflectionsJson from "./data/verse-resources/reflections.json";
import relatedJson from "./data/verse-resources/related.json";
import tafsirJson from "./data/verse-resources/tafsir.json";
import { QuranSourceSchema, SURAH_AYAH_COUNTS } from "./index";

/**
 * Per-verse companion content shown under each ayah: Tafsirs, Lessons, Reflections, Answers, Hadith and
 * Related Content. Each kind is one JSON file; an empty `sources` list means nothing has been imported,
 * and the reader says so instead of inventing content. Files are written by
 * `scripts/import-verse-resources.ts`; every source keeps its provenance and unreviewed rights record.
 */
export const VERSE_RESOURCE_KINDS = ["tafsir", "lessons", "reflections", "answers", "hadith", "related"] as const;
export type VerseResourceKind = (typeof VERSE_RESOURCE_KINDS)[number];

export const VERSE_RESOURCE_LABELS: Record<VerseResourceKind, string> = {
  tafsir: "Tafsirs",
  lessons: "Lessons",
  reflections: "Reflections",
  answers: "Answers",
  hadith: "Hadith",
  related: "Related Content",
};

const VerseKeySchema = z.string().regex(/^\d{1,3}:\d{1,3}$/u);

export const VerseResourceFileSchema = z
  .object({
    kind: z.enum(VERSE_RESOURCE_KINDS),
    sources: z.array(
      z
        .object({
          id: z.string().min(1),
          name: z.string().min(1),
          source: QuranSourceSchema,
        })
        .strict(),
    ),
    verses: z.record(
      VerseKeySchema,
      z.array(
        z
          .object({
            sourceId: z.string().min(1),
            title: z.string().min(1).optional(),
            body: z.string().min(1),
            url: z.string().url().optional(),
          })
          .strict(),
      ),
    ),
  })
  .strict()
  .superRefine((file, context) => {
    const ids = new Set(file.sources.map((source) => source.id));
    if (ids.size !== file.sources.length) {
      context.addIssue({ code: z.ZodIssueCode.custom, message: "Duplicate source id", path: ["sources"] });
    }
    for (const [key, entries] of Object.entries(file.verses)) {
      const [surah, ayah] = key.split(":").map(Number) as [number, number];
      const count = SURAH_AYAH_COUNTS[surah - 1];
      if (count === undefined || ayah < 1 || ayah > count) {
        context.addIssue({ code: z.ZodIssueCode.custom, message: `Unknown verse ${key}`, path: ["verses", key] });
      }
      for (const entry of entries) {
        if (!ids.has(entry.sourceId)) {
          context.addIssue({
            code: z.ZodIssueCode.custom,
            message: `Verse ${key} cites unknown source ${entry.sourceId}`,
            path: ["verses", key],
          });
        }
      }
    }
  });
export type VerseResourceFile = z.infer<typeof VerseResourceFileSchema>;

export function parseVerseResourceFile(input: unknown): VerseResourceFile {
  return VerseResourceFileSchema.parse(input);
}

const files: Record<VerseResourceKind, VerseResourceFile> = {
  tafsir: parseVerseResourceFile(tafsirJson as unknown),
  lessons: parseVerseResourceFile(lessonsJson as unknown),
  reflections: parseVerseResourceFile(reflectionsJson as unknown),
  answers: parseVerseResourceFile(answersJson as unknown),
  hadith: parseVerseResourceFile(hadithJson as unknown),
  related: parseVerseResourceFile(relatedJson as unknown),
};

/** What the browser receives: text and a link to the source, never the internal rights record. */
export type PublicVerseResource = {
  kind: VerseResourceKind;
  /** False when no data has been imported for this kind at all. */
  available: boolean;
  entries: Array<{ sourceName: string; sourceUrl: string; title?: string; body: string; url?: string }>;
};

export function isVerseResourceKind(value: string): value is VerseResourceKind {
  return (VERSE_RESOURCE_KINDS as readonly string[]).includes(value);
}

export function getPublicVerseResource(
  kind: VerseResourceKind,
  surah: number,
  ayah: number,
): PublicVerseResource | undefined {
  const count = SURAH_AYAH_COUNTS[surah - 1];
  if (count === undefined || !Number.isInteger(ayah) || ayah < 1 || ayah > count) return undefined;

  const file = files[kind];
  const sources = new Map(file.sources.map((source) => [source.id, source]));
  const entries = (file.verses[`${surah}:${ayah}`] ?? []).flatMap((entry) => {
    const source = sources.get(entry.sourceId);
    if (!source) return [];
    return [
      {
        sourceName: source.name,
        sourceUrl: source.source.url,
        ...(entry.title ? { title: entry.title } : {}),
        body: entry.body,
        ...(entry.url ? { url: entry.url } : {}),
      },
    ];
  });
  return { kind, available: file.sources.length > 0, entries };
}
