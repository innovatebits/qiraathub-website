import { z } from "zod";
import companionsJson from "./data/companions.json";
import quranJson from "./data/quran.json";
import surahMetadataJson from "./data/surah-metadata.json";
import surahHeaderSourceJson from "./data/surah-header-source.json";
import tafsirMetadataJson from "./data/tafsir-source.json";
import wordByWordMetadataJson from "./data/word-by-word-source.json";
import { QURAN_AUDIO_RECITERS, QURAN_AUDIO_SOURCE } from "./audio";
import { lazy } from "./lazy";
import { getJuzForAyah, getJuzResource } from "./juz";
import {
  QuranRightsReviewSchema,
  SURAH_AYAH_COUNTS,
  type QuranCompanionBundle,
  type QuranCorpus,
  type QuranSource,
  type QuranSurahMetadata,
  type QuranTafsirMetadata,
  type QuranWordByWordMetadata,
  type QuranTextResource,
} from "./index";

// The bundled JSON is checked against its schemas by data-integrity.test.ts, not at request time: parsing several MB
// on every Worker cold start cost hundreds of ms of CPU.
const getCorpus = lazy(() => quranJson as unknown as QuranCorpus);
const getCompanions = lazy(() => companionsJson as unknown as QuranCompanionBundle);
const getSurahMetadata = lazy(() => surahMetadataJson as unknown as QuranSurahMetadata);
const getSurahHeaderSource = lazy(() => surahHeaderSourceJson as unknown as QuranSource);
const getTafsirMetadata = lazy(() => tafsirMetadataJson as unknown as QuranTafsirMetadata);
const getWordByWordMetadata = lazy(() => wordByWordMetadataJson as unknown as QuranWordByWordMetadata);

export interface QuranSurahSummary {
  number: number;
  nameArabic: string;
  nameTransliteration: string;
  ayahCount: number;
}

export interface QuranReaderAyah {
  number: number;
  textUthmani: string;
  translation: string | null;
  transliteration: string | null;
}

export interface QuranReaderSurah extends QuranSurahSummary {
  ayahs: QuranReaderAyah[];
}

export interface QuranSearchResult {
  surahNumber: number;
  surahName: string;
  ayahNumber: number;
  textUthmani: string;
  translation: string | null;
  transliteration: string | null;
}

export const QuranContentSourceSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().min(1),
    kind: z.enum([
      "arabic",
      "translation",
      "transliteration",
      "surah-metadata",
      "surah-header",
      "juz-metadata",
      "tafsir",
      "word-by-word-translation",
      "audio",
    ]),
    source: z.string().min(1),
    edition: z.string().min(1),
    url: z.string().url(),
    license: z.string().min(1).nullable(),
    attributionNote: z.string().min(1).optional(),
    rightsReview: QuranRightsReviewSchema,
    integrity: z
      .object({
        sha256: z.string().regex(/^[a-f\d]{64}$/i),
        verifiedAt: z.string().datetime(),
      })
      .strict()
      .nullable(),
  })
  .strict();

export const QuranContentSourcesSchema = z
  .array(QuranContentSourceSchema)
  .superRefine((sources, context) => {
    const seenIds = new Set<string>();
    sources.forEach((source, index) => {
      if (seenIds.has(source.id)) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Duplicate Quran content source id: ${source.id}`,
          path: [index, "id"],
        });
      }
      seenIds.add(source.id);
    });
  });

export type QuranContentSource = z.infer<typeof QuranContentSourceSchema>;

function getResource(resources: QuranTextResource[], id: string) {
  return resources.find((resource) => resource.id === id);
}

function createContentSource(
  id: string,
  name: string,
  kind: QuranContentSource["kind"],
  source: QuranSource,
): QuranContentSource {
  return {
    id,
    name,
    kind,
    source: source.source,
    edition: source.edition,
    url: source.url,
    license: source.license,
    ...(source.attributionNote ? { attributionNote: source.attributionNote } : {}),
    rightsReview: source.rightsReview,
    integrity: { sha256: source.sha256, verifiedAt: source.verifiedAt },
  };
}

function getSurahSummary(number: number): QuranSurahSummary | undefined {
  // Metadata and the fixed ayah counts are enough here, so listing surahs does not load the corpus.
  const metadata = getSurahMetadata().surahs[number - 1];
  const ayahCount = SURAH_AYAH_COUNTS[number - 1];
  if (!metadata || ayahCount === undefined) return undefined;

  return {
    number: metadata.number,
    nameArabic: metadata.nameArabic,
    nameTransliteration: metadata.nameTransliteration,
    ayahCount,
  };
}

export interface QuranSurahDetails {
  number: number;
  nameSimple: string;
  revelationPlace: "makkah" | "madinah";
  revelationOrder: number;
  /** True when the surah opens with the bismillah as a separate heading (not counted as ayah 1). */
  bismillahPre: boolean;
  /** Bismillah text taken from the corpus (surah 1, ayah 1); never typed in. */
  bismillahText: string | null;
  /** Juz number containing the surah's first ayah, when juz boundaries are available. */
  startJuz: number | null;
}

export function getSurahDetails(number: number): QuranSurahDetails | undefined {
  const metadata = Number.isInteger(number) ? getSurahMetadata().surahs[number - 1] : undefined;
  if (!metadata) return undefined;

  return {
    number: metadata.number,
    nameSimple: metadata.nameSimple,
    revelationPlace: metadata.revelationPlace,
    revelationOrder: metadata.revelationOrder,
    bismillahPre: metadata.bismillahPre,
    bismillahText: metadata.bismillahPre ? getCorpus().surahs[0]?.ayahs[0]?.textUthmani ?? null : null,
    startJuz: getJuzForAyah(number, 1)?.number ?? null,
  };
}

export function getSurahIndex(): QuranSurahSummary[] {
  return SURAH_AYAH_COUNTS.map((_, index) => getSurahSummary(index + 1)!);
}

export function getSurah(
  number: number,
  options: { translations?: boolean; transliteration?: boolean } = {},
): QuranReaderSurah | undefined {
  if (!Number.isInteger(number) || number < 1 || number > SURAH_AYAH_COUNTS.length) return undefined;

  const surah = getCorpus().surahs[number - 1];
  const summary = getSurahSummary(number);
  if (!surah || !summary) return undefined;

  const translation = getResource(getCompanions().translations, "saheeh-international");
  const transliteration = getResource(getCompanions().transliterations, "english-transliteration-tajweed");
  const showTranslation =
    options.translations === true && translation !== undefined;
  const showTransliteration =
    options.transliteration === true && transliteration !== undefined;

  return {
    ...summary,
    ayahs: surah.ayahs.map((ayah) => {
      const verseKey = `${surah.number}:${ayah.number}`;
      return {
        number: ayah.number,
        textUthmani: ayah.textUthmani,
        translation: showTranslation ? translation.verses[verseKey] ?? null : null,
        transliteration: showTransliteration ? transliteration.verses[verseKey] ?? null : null,
      };
    }),
  };
}

function normalizeSearch(value: string) {
  return value
    .normalize("NFKC")
    .toLocaleLowerCase("en")
    .replace(/\p{M}/gu, "")
    .replace(/\u0640/gu, "")
    .replace(/[أإآٱ]/gu, "ا")
    .replace(/ؤ/gu, "و")
    .replace(/ئ/gu, "ي")
    .replace(/ء/gu, "")
    .replace(/ى/gu, "ي")
    .replace(/ة/gu, "ه")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .replace(/\s+/gu, " ")
    .trim();
}

interface QuranSearchIndexEntry {
  result: QuranSearchResult;
  searchableFields: [string, string, string];
  position: number;
}

function buildSearchIndex(): QuranSearchIndexEntry[] {
  const translation = getResource(getCompanions().translations, "saheeh-international");
  const transliteration = getResource(
    getCompanions().transliterations,
    "english-transliteration-tajweed",
  );
  const searchIndex: QuranSearchIndexEntry[] = [];
  let position = 0;

  for (const surah of getCorpus().surahs) {
    const summary = getSurahSummary(surah.number);
    if (!summary) continue;

    for (const ayah of surah.ayahs) {
      const verseKey = `${surah.number}:${ayah.number}`;
      const translationText = translation?.verses[verseKey] ?? null;
      const transliterationText = transliteration?.verses[verseKey] ?? null;

      searchIndex.push({
        result: {
          surahNumber: surah.number,
          surahName: summary.nameTransliteration,
          ayahNumber: ayah.number,
          textUthmani: ayah.textUthmani,
          translation: translationText,
          transliteration: transliterationText,
        },
        searchableFields: [
          normalizeSearch(ayah.textUthmani),
          normalizeSearch(translationText ?? ""),
          normalizeSearch(transliterationText ?? ""),
        ],
        position,
      });
      position += 1;
    }
  }

  return searchIndex;
}

const getSearchIndex = lazy(buildSearchIndex);

function scoreSearchField(
  normalizedValue: string,
  normalizedQuery: string,
  queryTokens: string[],
) {
  if (!normalizedValue) return 0;
  if (normalizedValue === normalizedQuery) return 4;
  const paddedValue = ` ${normalizedValue} `;
  if (paddedValue.includes(` ${normalizedQuery} `)) return 3;
  if (normalizedValue.includes(normalizedQuery)) return 2;
  if (queryTokens.length === 1) return 0;

  return queryTokens.every((token) => paddedValue.includes(` ${token} `)) ? 1 : 0;
}

export function searchQuran(
  query: string,
  limit = 50,
  options: { translations?: boolean; transliteration?: boolean } = {},
): QuranSearchResult[] {
  const normalizedQuery = normalizeSearch(query);
  if (!normalizedQuery) return [];

  const translation = getResource(getCompanions().translations, "saheeh-international");
  const transliteration = getResource(
    getCompanions().transliterations,
    "english-transliteration-tajweed",
  );
  const searchTranslations =
    options.translations === true && translation !== undefined;
  const searchTransliteration =
    options.transliteration === true && transliteration !== undefined;

  const safeLimit = Number.isFinite(limit) ? Math.min(Math.max(Math.floor(limit), 1), 100) : 50;
  const queryTokens = normalizedQuery.split(" ");
  const results: { entry: QuranSearchIndexEntry; score: number }[] = [];

  for (const entry of getSearchIndex()) {
    const score = Math.max(
      scoreSearchField(entry.searchableFields[0], normalizedQuery, queryTokens),
      searchTranslations
        ? scoreSearchField(entry.searchableFields[1], normalizedQuery, queryTokens)
        : 0,
      searchTransliteration
        ? scoreSearchField(entry.searchableFields[2], normalizedQuery, queryTokens)
        : 0,
    );

    if (score > 0) results.push({ entry, score });
  }

  return results
    .sort(
      (left, right) => right.score - left.score || left.entry.position - right.entry.position,
    )
    .slice(0, safeLimit)
    .map(({ entry }) => ({
      ...entry.result,
      translation: searchTranslations ? entry.result.translation : null,
      transliteration: searchTransliteration ? entry.result.transliteration : null,
    }));
}

export function getContentSources(): QuranContentSource[] {
  return QuranContentSourcesSchema.parse([
    createContentSource(
      "quran-uthmani",
      "QUL Uthmani Simple",
      "arabic",
      getCorpus().source,
    ),
    ...getCompanions().translations.map((resource) =>
      createContentSource(resource.id, resource.name, "translation", resource.source),
    ),
    ...getCompanions().transliterations.map((resource) =>
      createContentSource(resource.id, resource.name, "transliteration", resource.source),
    ),
    createContentSource(
      "qul-surah-metadata",
      "QUL Surah names",
      "surah-metadata",
      getSurahMetadata().source,
    ),
    (() => {
      const juzResource = getJuzResource();
      return {
        id: "quran-juz-boundaries",
        name: "Quran Juz boundaries",
        kind: "juz-metadata" as const,
        source: juzResource.provenance.sourceName,
        edition: juzResource.provenance.edition,
        url: juzResource.provenance.sourceUrl,
        license: juzResource.provenance.license,
        rightsReview: juzResource.provenance.rightsReview,
        integrity: null,
      };
    })(),
    createContentSource(
      "qul-surah-headers",
      "QUL Surah name header images",
      "surah-header",
      getSurahHeaderSource(),
    ),
    createContentSource(
      getTafsirMetadata().id,
      getTafsirMetadata().name,
      getTafsirMetadata().kind,
      getTafsirMetadata().source,
    ),
    createContentSource(
      getWordByWordMetadata().id,
      getWordByWordMetadata().name,
      getWordByWordMetadata().kind,
      getWordByWordMetadata().source,
    ),
    {
      id: "audio-provider-terms",
      name: "AlQuran Cloud CDN provider terms",
      kind: "audio",
      source: QURAN_AUDIO_SOURCE.provider,
      edition: "External ayah audio delivery and provider terms",
      url: QURAN_AUDIO_SOURCE.documentationUrl,
      license: null,
      rightsReview: QURAN_AUDIO_SOURCE.providerTermsRightsReview,
      integrity: null,
    },
    ...QURAN_AUDIO_RECITERS.map((reciter) => ({
      id: `audio-recording-${reciter.identifier}`,
      name: `${reciter.englishName} recitation recording and performance`,
      kind: "audio" as const,
      source: QURAN_AUDIO_SOURCE.provider,
      edition: `Ayah recitations for ${reciter.englishName} (${reciter.identifier})`,
      url: QURAN_AUDIO_SOURCE.documentationUrl,
      license: null,
      rightsReview: reciter.recordingPerformanceRights,
      integrity: null,
    })),
  ]);
}

export function getAvailableTranslations(featureEnabled = false) {
  if (!featureEnabled) return [];

  return getCompanions().translations.map(({ id, name, locale }) => ({ id, name, locale }));
}

export function getAvailableTransliterations(featureEnabled = false) {
  if (!featureEnabled) return [];

  return getCompanions().transliterations.map(({ id, name, locale }) => ({ id, name, locale }));
}