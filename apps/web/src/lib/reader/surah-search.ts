import type { QuranSurahSummary } from "@qiraathub/quran-data/reader";

/** A surah (or a surah:ayah reference) offered as a "go to" suggestion in search. */
export type SurahMatch = Readonly<{
  surahNumber: number;
  ayahNumber?: number | undefined;
  name: string;
  arabic: string;
  ayahCount: number;
}>;

export const MAX_SURAH_MATCHES = 5;

const DIACRITICS = /[ً-ٰٟۖ-ۭـ]/gu;

/** Lowercases, drops Arabic marks, apostrophes, hyphens and spaces so "Al-Kahf", "al kahf" and "alkahf" agree. */
function fold(value: string): string {
  return value
    .normalize("NFKD")
    .replace(DIACRITICS, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, "")
    .replace(/^(al|an|ar|as|ash|at|az|ad)(?=.{3})/u, "");
}

/**
 * Finds surahs for a search query: a number ("18"), a reference ("2:255"), or part of the
 * transliterated or Arabic name ("kahf", "al-baqara", "البقرة"). Pure and corpus-bound.
 */
export function matchSurahs(
  query: string,
  surahs: readonly Pick<QuranSurahSummary, "number" | "nameTransliteration" | "nameArabic" | "ayahCount">[],
  limit = MAX_SURAH_MATCHES,
): SurahMatch[] {
  const trimmed = query.trim();
  if (!trimmed) return [];
  const toMatch = (surah: (typeof surahs)[number], ayahNumber?: number): SurahMatch => ({
    surahNumber: surah.number,
    ayahNumber,
    name: surah.nameTransliteration,
    arabic: surah.nameArabic,
    ayahCount: surah.ayahCount,
  });

  const reference = /^(\d{1,3})\s*[:.]\s*(\d{1,3})$/u.exec(trimmed);
  if (reference) {
    const surah = surahs.find((item) => item.number === Number(reference[1]));
    const ayah = Number(reference[2]);
    return surah && ayah >= 1 && ayah <= surah.ayahCount ? [toMatch(surah, ayah)] : [];
  }

  if (/^\d{1,3}$/u.test(trimmed)) {
    const surah = surahs.find((item) => item.number === Number(trimmed));
    return surah ? [toMatch(surah)] : [];
  }

  const needle = fold(trimmed);
  if (needle.length < 2) return [];
  const scored: { surah: (typeof surahs)[number]; rank: number }[] = [];
  for (const surah of surahs) {
    const names = [fold(surah.nameTransliteration), fold(surah.nameArabic)];
    if (names.some((name) => name === needle)) scored.push({ surah, rank: 0 });
    else if (names.some((name) => name.startsWith(needle))) scored.push({ surah, rank: 1 });
    else if (names.some((name) => name.includes(needle))) scored.push({ surah, rank: 2 });
  }
  return scored
    .sort((left, right) => left.rank - right.rank || left.surah.number - right.surah.number)
    .slice(0, limit)
    .map(({ surah }) => toMatch(surah));
}

export function surahMatchHref(match: SurahMatch): string {
  return `/surah/${match.surahNumber}${match.ayahNumber ? `#ayah-${match.ayahNumber}` : ""}`;
}
