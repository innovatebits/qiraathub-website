import { getSurah, getSurahIndex } from "./reader";
import { getPublicStudyAyah } from "./study";
import type { QuranHeaderData } from "./header-data";

/** Computes the header data from the full corpus. Build-time and test-time only: it loads every data file. */
export function buildHeaderData(): QuranHeaderData {
  const fatihah = getSurah(1, { translations: true });
  if (!fatihah) throw new Error("Surah 1 is missing from the corpus.");
  const words = getPublicStudyAyah(1, 1, { wordByWord: true })?.words ?? [];
  return {
    surahs: getSurahIndex().map(({ number, nameArabic, nameTransliteration }) => ({ number, nameArabic, nameTransliteration })),
    previewAyahs: fatihah.ayahs.slice(0, 3).map(({ number, textUthmani, translation }) => ({ number, textUthmani, translation })),
    firstAyahGlosses: words.map((word) => word.gloss ?? null),
  };
}
