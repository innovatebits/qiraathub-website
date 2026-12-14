import headerDataJson from "./generated/header-data.json";

/**
 * Small, precomputed slice of the Quran data that the site header renders on every page: the surah list for search and
 * the first ayahs of Al-Fatihah for the settings preview. Reading the full corpus for this made every Worker cold start
 * parse several MB of JSON, so the header reads this instead. Regenerate with `bun run generate:header-data`;
 * `header-data.test.ts` fails if it drifts from the corpus.
 */
export interface QuranHeaderData {
  surahs: { number: number; nameArabic: string; nameTransliteration: string }[];
  previewAyahs: { number: number; textUthmani: string; translation: string | null }[];
  /** Word-by-word glosses for 1:1, in word order. */
  firstAyahGlosses: (string | null)[];
}

export function getHeaderData(): QuranHeaderData {
  return headerDataJson as QuranHeaderData;
}
