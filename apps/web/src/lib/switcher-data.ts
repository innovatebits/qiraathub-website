import { getJuzIndex } from "@qiraathub/quran-data/juz";
import { getSurahIndex } from "@qiraathub/quran-data/reader";
import type { SwitcherJuz, SwitcherSurah } from "@/components/quran/SurahSwitcher";

/** Data for the Surah/Juz side panel, built once from the bundled corpus (reader and home share it). */
export function buildSwitcherData(): { surahs: SwitcherSurah[]; juz: SwitcherJuz[] } {
  const index = getSurahIndex();
  return {
    surahs: index.map((surah) => ({
      number: surah.number,
      name: surah.nameTransliteration,
      arabic: surah.nameArabic,
      ayahCount: surah.ayahCount,
    })),
    juz: getJuzIndex().map((juz) => ({
      number: juz.number,
      surah: juz.start.surah,
      ayah: juz.start.ayah,
      meta: `${index[juz.start.surah - 1]?.nameTransliteration} ${juz.start.surah}:${juz.start.ayah}`,
    })),
  };
}
