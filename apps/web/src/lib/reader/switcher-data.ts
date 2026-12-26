import { getJuzIndex } from "@qiraathub/quran-data/juz";
import { getPageIndex } from "@qiraathub/quran-data/pages";
import { getSurahIndex } from "@qiraathub/quran-data/catalog";
import type { SwitcherJuz, SwitcherPage, SwitcherSurah } from "@/components/quran/SurahSwitcher";

/** Data for the Surah/Verse/Juz/Page side panel, built once from the bundled corpus (reader and home share it). */
export function buildSwitcherData(): { surahs: SwitcherSurah[]; juz: SwitcherJuz[]; pages: SwitcherPage[] } {
  const index = getSurahIndex();
  const name = (surah: number) => index[surah - 1]?.nameTransliteration;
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
      meta: `${name(juz.start.surah)} ${juz.start.surah}:${juz.start.ayah}`,
    })),
    pages: getPageIndex().map((start) => ({
      number: start.page,
      surah: start.surah,
      ayah: start.ayah,
      meta: `${name(start.surah)} ${start.surah}:${start.ayah}`,
    })),
  };
}
