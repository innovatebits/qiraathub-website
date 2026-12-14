import surahMetadataJson from "./data/surah-metadata.json";
import { getHeaderData } from "./header-data";
import { getJuzForAyah } from "./juz";
import { SURAH_AYAH_COUNTS, type QuranSurahMetadata } from "./index";
import { lazy } from "./lazy";

/**
 * The light, always-needed surah data: names, ayah counts, revelation details. It depends only on small files, never on the
 * Quran text, so importing it does not pull the several MB of corpus and translations into the Worker bundle (that text
 * lives in `store.ts` shards instead). `reader.ts` re-exports these so existing imports keep working.
 */
export interface QuranSurahSummary {
  number: number;
  nameArabic: string;
  nameTransliteration: string;
  ayahCount: number;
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

// Checked against its schema by data-integrity.test.ts, not at request time.
const getSurahMetadata = lazy(() => surahMetadataJson as unknown as QuranSurahMetadata);

export function getSurahSummary(number: number): QuranSurahSummary | undefined {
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

export function getSurahIndex(): QuranSurahSummary[] {
  return SURAH_AYAH_COUNTS.map((_, index) => getSurahSummary(index + 1)!);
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
    // Surah 1, ayah 1 is the bismillah; header-data.test.ts keeps this copy equal to the corpus.
    bismillahText: metadata.bismillahPre ? getHeaderData().previewAyahs[0]?.textUthmani ?? null : null,
    startJuz: getJuzForAyah(number, 1)?.number ?? null,
  };
}
