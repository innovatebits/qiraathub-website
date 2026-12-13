import { z } from "zod";
import libraryJson from "./data/translation-library.json";
import transliterationJson from "./data/transliteration-library.json";
import { EXPECTED_AYAH_COUNT, QuranSourceSchema, SURAH_AYAH_COUNTS } from "./index";

/** Languages written right to left, so a translation in one is shown with `dir="rtl"`. */
const RTL_LANGUAGES = ["Urdu", "Persian", "Divehi"];

export function isRtlLanguage(language: string): boolean {
  return RTL_LANGUAGES.some((name) => language.startsWith(name));
}

export const TranslationLibrarySchema = z
  .object({
    sources: z.array(
      z
        .object({
          id: z.string().regex(/^[a-z0-9-]+$/u),
          name: z.string().min(1),
          language: z.string().min(1),
          source: QuranSourceSchema,
        })
        .strict(),
    ),
  })
  .strict()
  .superRefine((library, context) => {
    if (new Set(library.sources.map((source) => source.id)).size !== library.sources.length) {
      context.addIssue({ code: z.ZodIssueCode.custom, message: "Duplicate translation id", path: ["sources"] });
    }
  });
export type TranslationLibrary = z.infer<typeof TranslationLibrarySchema>;

/** Builds `{ surah: { ayah: text } }` from QUL "simple" JSON (`{"1:1":{"t":"..."}}`), requiring every ayah to have text. */
export function buildTranslationBySurah(
  input: unknown,
  clean?: (text: string) => string,
): Record<number, Record<string, string>> {
  if (!input || typeof input !== "object") throw new Error("Translation file must be an object keyed by verse.");
  const entries = Object.entries(input as Record<string, { t?: unknown } | string>);
  if (entries.length !== EXPECTED_AYAH_COUNT) throw new Error(`Expected ${EXPECTED_AYAH_COUNT} verses, received ${entries.length}.`);
  const result: Record<number, Record<string, string>> = {};
  for (const [key, value] of entries) {
    const [surah, ayah] = key.split(":").map(Number) as [number, number];
    const count = SURAH_AYAH_COUNTS[surah - 1];
    if (count === undefined || !Number.isInteger(ayah) || ayah < 1 || ayah > count) throw new Error(`Unknown verse ${key}.`);
    // QUL "simple" files wrap the text as {"t": "..."}; some other files give the text directly.
    const text = typeof value === "string" ? value : value?.t;
    if (typeof text !== "string" || text.trim() === "") throw new Error(`Verse ${key} has no translation text.`);
    (result[surah] ??= {})[String(ayah)] = clean ? clean(text) : text.trim();
  }
  return result;
}

const library = TranslationLibrarySchema.parse(libraryJson as unknown);
const transliterationLibrary = TranslationLibrarySchema.parse(transliterationJson as unknown);

export type TranslationChoice = { id: string; name: string; language: string; rtl: boolean; url: string };

function toChoices(source: TranslationLibrary): TranslationChoice[] {
  return source.sources
    .map((entry) => ({
      id: entry.id,
      name: entry.name,
      language: entry.language,
      rtl: isRtlLanguage(entry.language),
      url: entry.source.url,
    }))
    .sort((a, b) => a.language.localeCompare(b.language) || a.name.localeCompare(b.name));
}

/** Transliterations whose per-surah files were generated into `apps/web/public/transliterations/<id>/<surah>.json`. */
export function getTransliterationLibrary(): TranslationChoice[] {
  return toChoices(transliterationLibrary);
}

/** Translations whose per-surah files were generated into `apps/web/public/translations/<id>/<surah>.json`. */
export function getTranslationLibrary(): TranslationChoice[] {
  return toChoices(library);
}
