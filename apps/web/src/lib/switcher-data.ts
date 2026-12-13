import { getJuzIndex } from "@qiraathub/quran-data/juz";
import { getSurahIndex } from "@qiraathub/quran-data/reader";
import type { SwitcherJuz, SwitcherPage, SwitcherSurah } from "@/components/quran/SurahSwitcher";
import { getPageStarts, loadDevLayout } from "@/lib/dev-mushaf";

/**
 * Data for the Surah/Verse/Juz/Page side panel, built once from the bundled corpus (reader and home
 * share it). `pages` comes only from the development-only QUL layout, which is never read in
 * production, so the Page tab stays hidden until reviewed page data is committed.
 */
export function buildSwitcherData(): { surahs: SwitcherSurah[]; juz: SwitcherJuz[]; pages: SwitcherPage[] } {
  const index = getSurahIndex();
  const layout = loadDevLayout();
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
    pages: layout
      ? getPageStarts(layout).map((start) => ({
          number: start.page,
          surah: start.surah,
          ayah: start.ayah,
          meta: `${index[start.surah - 1]?.nameTransliteration} ${start.surah}:${start.ayah}`,
        }))
      : [],
  };
}
