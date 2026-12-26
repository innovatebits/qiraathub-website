import { getJuzForAyah } from "@qiraathub/quran-data/juz";
import { getPageForAyah } from "@qiraathub/quran-data/pages";

/** Where one ayah sits in the Mushaf. `hizb` is present only once the hizb data has been imported. */
export type AyahLocation = Readonly<{ page: number; juz: number; hizb?: number }>;

/**
 * Page and Juz for every ayah of a surah (index 0 is ayah 1), computed on the server so the client
 * bundle never carries the page and juz indexes. An ayah missing from either index is skipped by
 * the reader, which then falls back to showing nothing for that part.
 */
export function buildAyahLocations(
  surahNumber: number,
  ayahCount: number,
  getHizb?: (surah: number, ayah: number) => number | undefined,
): AyahLocation[] {
  const locations: AyahLocation[] = [];
  for (let ayah = 1; ayah <= ayahCount; ayah += 1) {
    const page = getPageForAyah(surahNumber, ayah);
    const juz = getJuzForAyah(surahNumber, ayah)?.number;
    const hizb = getHizb?.(surahNumber, ayah);
    locations.push({
      page: page ?? 0,
      juz: juz ?? 0,
      ...(hizb ? { hizb } : {}),
    });
  }
  return locations;
}

/** "Page 1 · Juz 1 / Hizb 1" parts for the context bar; absent parts are left out. */
export function describeLocation(location: AyahLocation | undefined): { page?: number; juz?: number; hizb?: number } {
  if (!location) return {};
  return {
    ...(location.page > 0 ? { page: location.page } : {}),
    ...(location.juz > 0 ? { juz: location.juz } : {}),
    ...(location.hizb ? { hizb: location.hizb } : {}),
  };
}
