/**
 * Shapes of the per-surah data files served as static assets (`apps/web/public/_quran-data/`). They are generated from the
 * monolithic JSON in `data/` by `bun run generate:quran-shards` (see shards-build.ts); `shards.test.ts` fails if they drift.
 * Keeping this text out of the Worker bundle is the point: see store.ts.
 */
export const SHARD_BASE_PATH = "_quran-data";

export interface SurahShard {
  ayahs: { number: number; textUthmani: string }[];
  /** Resource id -> ayah number -> text. */
  translations: Record<string, Record<string, string>>;
  transliterations: Record<string, Record<string, string>>;
  /** "ayah:word" -> English gloss. */
  glosses: Record<string, string>;
  /** ayah number -> number of words. */
  wordCounts: Record<string, number>;
}

/** ayah number -> tafsir entry. */
export type TafsirShard = Record<string, { text: string }>;

/** One row per ayah in reading order: [surah, ayah, uthmani, translation, transliteration]. */
export type SearchAsset = [number, number, string, string | null, string | null][];

export const TRANSLATION_ID = "saheeh-international";
export const TRANSLITERATION_ID = "english-transliteration-tajweed";

export const surahShardPath = (surah: number) => `surah/${surah}.json`;
export const tafsirShardPath = (surah: number) => `tafsir/${surah}.json`;
export const SEARCH_ASSET_PATH = "search.json";
