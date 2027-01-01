import tafsirMetadataJson from "./data/tafsir-source.json";
import wordByWordMetadataJson from "./data/word-by-word-source.json";
import { getSurahSummary, type QuranSurahSummary } from "./catalog";
import {
  QuranStudyAyahPublicSchema,
  QuranStudyAyahSchema,
  SURAH_AYAH_COUNTS,
  type QuranStudyAyah,
  type QuranTafsirMetadata,
  type QuranWordByWordMetadata,
} from "./index";
import type { QuranReaderAyah, QuranReaderSurah, QuranSearchResult } from "./reader";
import { normalizeSearch, normalizeSearchVariants, scoreSearchField, scoreSearchVariants } from "./search-normalize";
import {
  SEARCH_ASSET_PATH,
  TRANSLATION_ID,
  TRANSLITERATION_ID,
  surahShardPath,
  tafsirShardPath,
  type SearchAsset,
  type SurahShard,
  type TafsirShard,
} from "./shards";

/**
 * Quran text, translations, word-by-word glosses, tafsir and the search index, loaded one surah at a time through an
 * injected `read` function instead of being compiled into the Worker bundle. A Worker that embeds this data pays several
 * hundred ms of CPU on every cold start (Cloudflare Free allows 10 ms); here a page reads only its own ~30 KB shard.
 *
 * `read` takes a path relative to the shard directory (see shards.ts) and resolves to the parsed JSON. In the app it
 * reads from the Workers ASSETS binding, or from disk under Node. Results are identical to the in-bundle `reader.ts` /
 * `study.ts` implementations (shards.test.ts proves it for every surah).
 */
export type ShardReader = (path: string) => Promise<unknown>;

// Small metadata, checked against its schemas by data-integrity.test.ts.
const tafsirMetadata = tafsirMetadataJson as unknown as QuranTafsirMetadata;
const wordByWordMetadata = wordByWordMetadataJson as unknown as QuranWordByWordMetadata;

const isSurahNumber = (value: number) => Number.isInteger(value) && value >= 1 && value <= SURAH_AYAH_COUNTS.length;

interface SearchEntry {
  result: QuranSearchResult;
  fields: [string[], string, string];
  position: number;
}

export function createQuranStore(read: ShardReader) {
  // Cache resolved values, never pending promises: a Worker may not await I/O that another request started.
  const values = new Map<string, unknown>();
  const load = async <T>(path: string): Promise<T> => {
    if (values.has(path)) return values.get(path) as T;
    const value = await read(path);
    values.set(path, value);
    return value as T;
  };

  const loadSurah = (surah: number) => load<SurahShard>(surahShardPath(surah));

  async function getSurah(
    number: number,
    options: { translations?: boolean; transliteration?: boolean } = {},
  ): Promise<QuranReaderSurah | undefined> {
    if (!isSurahNumber(number)) return undefined;
    const summary: QuranSurahSummary | undefined = getSurahSummary(number);
    if (!summary) return undefined;

    const shard = await loadSurah(number);
    const translation = shard.translations[TRANSLATION_ID];
    const transliteration = shard.transliterations[TRANSLITERATION_ID];
    const showTranslation = options.translations === true && translation !== undefined;
    const showTransliteration = options.transliteration === true && transliteration !== undefined;

    return {
      ...summary,
      ayahs: shard.ayahs.map(
        (ayah): QuranReaderAyah => ({
          number: ayah.number,
          textUthmani: ayah.textUthmani,
          translation: showTranslation ? translation[String(ayah.number)] ?? null : null,
          transliteration: showTransliteration ? transliteration[String(ayah.number)] ?? null : null,
        }),
      ),
    };
  }

  async function getStudyAyah(
    surahNumber: number,
    ayahNumber: number,
    options: { tafsir?: boolean; wordByWord?: boolean } = {},
  ): Promise<QuranStudyAyah | undefined> {
    if (!isSurahNumber(surahNumber)) return undefined;
    if (!Number.isInteger(ayahNumber) || ayahNumber < 1 || ayahNumber > (SURAH_AYAH_COUNTS[surahNumber - 1] ?? 0)) {
      return undefined;
    }

    const showTafsir = options.tafsir === true;
    const showWordByWord = options.wordByWord === true;
    if (!showTafsir && !showWordByWord) return undefined;

    const [shard, tafsirShard] = await Promise.all([
      loadSurah(surahNumber),
      showTafsir ? load<TafsirShard>(tafsirShardPath(surahNumber)) : Promise.resolve(undefined),
    ]);
    const wordCount = shard.wordCounts[String(ayahNumber)];
    const verseTafsir = tafsirShard?.[String(ayahNumber)];
    if ((showTafsir && !verseTafsir) || (showWordByWord && !wordCount)) return undefined;

    const words = showWordByWord
      ? Array.from({ length: wordCount ?? 0 }, (_, index) => {
          const number = index + 1;
          return { number, gloss: shard.glosses[`${ayahNumber}:${number}`] ?? null };
        })
      : [];

    return QuranStudyAyahSchema.parse({
      surahNumber,
      ayahNumber,
      tafsir: verseTafsir ? verseTafsir.text : null,
      words: showWordByWord ? words : [],
      missingGlossNumbers: showWordByWord ? words.filter((word) => word.gloss === null).map((word) => word.number) : [],
      sources: { tafsir: tafsirMetadata.source, wordByWord: wordByWordMetadata.source },
    });
  }

  /** The learner-facing response without internal source-rights workflow metadata. */
  async function getPublicStudyAyah(
    surahNumber: number,
    ayahNumber: number,
    options: { tafsir?: boolean; wordByWord?: boolean } = {},
  ) {
    const studyAyah = await getStudyAyah(surahNumber, ayahNumber, options);
    if (!studyAyah) return undefined;

    return QuranStudyAyahPublicSchema.parse({
      surahNumber: studyAyah.surahNumber,
      ayahNumber: studyAyah.ayahNumber,
      tafsir: studyAyah.tafsir,
      words: studyAyah.words,
      missingGlossNumbers: studyAyah.missingGlossNumbers,
      sources: {
        tafsir: { url: studyAyah.sources.tafsir.url },
        wordByWord: { url: studyAyah.sources.wordByWord.url },
      },
    });
  }

  let searchIndex: SearchEntry[] | undefined;
  const getSearchIndex = async (): Promise<SearchEntry[]> => {
    if (searchIndex) return searchIndex;
    const rows = await load<SearchAsset>(SEARCH_ASSET_PATH);
    searchIndex = rows.map(
      ([surahNumber, ayahNumber, textUthmani, translation, transliteration], position): SearchEntry => ({
        result: {
          surahNumber,
          surahName: getSurahSummary(surahNumber)?.nameTransliteration ?? "",
          ayahNumber,
          textUthmani,
          translation,
          transliteration,
        },
        fields: [normalizeSearchVariants(textUthmani), normalizeSearch(translation ?? ""), normalizeSearch(transliteration ?? "")],
        position,
      }),
    );
    return searchIndex;
  };

  /**
   * English gloss per word (index 0 = word 1) for each ayah of a surah, from a single shard read. Ayahs without word-by-word
   * data are left out. Equivalent to calling getPublicStudyAyah({ wordByWord: true }) for every ayah.
   */
  async function getWordGlosses(surahNumber: number): Promise<Record<number, (string | null)[]> | undefined> {
    if (!isSurahNumber(surahNumber)) return undefined;
    const shard = await loadSurah(surahNumber);
    const glosses: Record<number, (string | null)[]> = {};
    for (let ayah = 1; ayah <= (SURAH_AYAH_COUNTS[surahNumber - 1] ?? 0); ayah += 1) {
      const wordCount = shard.wordCounts[String(ayah)];
      if (!wordCount) continue;
      glosses[ayah] = Array.from({ length: wordCount }, (_, index) => shard.glosses[`${ayah}:${index + 1}`] ?? null);
    }
    return glosses;
  }

  async function searchQuran(
    query: string,
    limit = 50,
    options: { translations?: boolean; transliteration?: boolean } = {},
  ): Promise<QuranSearchResult[]> {
    const normalizedQuery = normalizeSearch(query);
    if (!normalizedQuery) return [];

    const searchTranslations = options.translations === true;
    const searchTransliteration = options.transliteration === true;
    const safeLimit = Number.isFinite(limit) ? Math.min(Math.max(Math.floor(limit), 1), 100) : 50;
    const queryTokens = normalizedQuery.split(" ");
    const results: { entry: SearchEntry; score: number }[] = [];

    for (const entry of await getSearchIndex()) {
      const score = Math.max(
        scoreSearchVariants(entry.fields[0], normalizedQuery, queryTokens),
        searchTranslations ? scoreSearchField(entry.fields[1], normalizedQuery, queryTokens) : 0,
        searchTransliteration ? scoreSearchField(entry.fields[2], normalizedQuery, queryTokens) : 0,
      );
      if (score > 0) results.push({ entry, score });
    }

    return results
      .sort((left, right) => right.score - left.score || left.entry.position - right.entry.position)
      .slice(0, safeLimit)
      .map(({ entry }) => ({
        ...entry.result,
        translation: searchTranslations ? entry.result.translation : null,
        transliteration: searchTransliteration ? entry.result.transliteration : null,
      }));
  }

  return { getSurah, getStudyAyah, getPublicStudyAyah, getWordGlosses, searchQuran };
}

export type QuranStore = ReturnType<typeof createQuranStore>;
