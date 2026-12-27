import Link from "next/link";
import { POPULAR_LINKS, popularHref } from "@/lib/reader/popular";
import { surahMatchHref, type SurahMatch } from "@/lib/reader/surah-search";

export type SuggestedSurah = Readonly<{ number: number; name: string; arabic: string }>;

/**
 * Shown when the search box is empty: popular links and the full surah list as plain links.
 * No hooks and no browser APIs, so it renders on the server (/search) and in the search dialog.
 */
export function SearchSuggestions({
  surahs,
  onNavigate,
}: Readonly<{ surahs: readonly SuggestedSurah[]; onNavigate?: () => void }>) {
  return (
    <div className="search-suggest">
      <h2 className="search-suggest__title">Popular</h2>
      <ul className="hx-chips">
        {POPULAR_LINKS.map((item) => (
          <li key={item.label}>
            <Link
              className="hx-chip"
              href={popularHref(item)}
              {...(onNavigate ? { onClick: onNavigate } : {})}
            >
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
      <h2 className="search-suggest__title">Surahs</h2>
      <ol aria-label="Surahs" className="search-suggest__surahs">
        {surahs.map((surah) => (
          <li key={surah.number}>
            <Link href={`/surah/${surah.number}`} {...(onNavigate ? { onClick: onNavigate } : {})}>
              <span className="search-suggest__num">{surah.number}</span>
              <span className="search-suggest__name">{surah.name}</span>
              <span className="search-suggest__arabic" dir="rtl" lang="ar">
                {surah.arabic}
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** "Go to Surah …" matches for a typed query, listed above ayah results. */
export function SurahMatchList({
  matches,
  onNavigate,
}: Readonly<{ matches: readonly SurahMatch[]; onNavigate?: () => void }>) {
  if (matches.length === 0) return null;
  return (
    <ul aria-label="Matching surahs" className="search-surah-matches">
      {matches.map((match) => (
        <li key={`${match.surahNumber}:${match.ayahNumber ?? 0}`}>
          <Link href={surahMatchHref(match)} {...(onNavigate ? { onClick: onNavigate } : {})}>
            <span className="search-surah-matches__go">Go to</span>
            <span className="search-surah-matches__name">
              {match.ayahNumber
                ? `${match.name} ${match.surahNumber}:${match.ayahNumber}`
                : `Surah ${match.name} (${match.surahNumber})`}
            </span>
            <span className="search-surah-matches__arabic" dir="rtl" lang="ar">
              {match.arabic}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
