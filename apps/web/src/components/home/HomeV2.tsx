import Link from "next/link";
import { getSurah, getSurahIndex } from "@qiraathub/quran-data/reader";
import { QuranIndex } from "@/components/quran/QuranIndex";
import { featureFlags } from "@/lib/features";
import { siteConfig } from "@/lib/site-config";
import { verseOfTheDay } from "@/lib/verse-of-the-day";
import { ContinueReading } from "./ContinueReading";
import { ReadingGoal } from "./ReadingGoal";

/** Frequently opened surahs and verses, as plain links (no tracking, no personalization). */
const POPULAR: readonly { label: string; surah: number; ayah?: number }[] = [
  { label: "Ayatul Kursi", surah: 2, ayah: 255 },
  { label: "Yaseen", surah: 36 },
  { label: "Al-Mulk", surah: 67 },
  { label: "Ar-Rahman", surah: 55 },
  { label: "Al-Waqi'ah", surah: 56 },
  { label: "Al-Kahf", surah: 18 },
  { label: "Al-Muzzammil", surah: 73 },
];

/**
 * Home page for the redesigned shell (feature flag `readerV2`): search, continue reading, verse of the
 * day, popular links and the tabbed index. Copy is original to this site.
 */
export function HomeV2({ date = new Date() }: Readonly<{ date?: Date }>) {
  const surahs = getSurahIndex();
  const verse = verseOfTheDay(date);
  const verseSurah = getSurah(verse.surah, { translations: featureFlags.translations });
  const verseAyah = verseSurah?.ayahs.find((ayah) => ayah.number === verse.ayah);

  return (
    <main className="hx" id="main-content">
      <section className="hx-hero">
        <h1>Read and study the Quran</h1>
        <p>Open any surah in Arabic without an account. {siteConfig.name} keeps reading simple and your place on your device.</p>
        {featureFlags.search ? (
          <form action="/search" className="hx-search" method="get" role="search">
            <label className="sr-only" htmlFor="hx-search-input">
              Search the Quran
            </label>
            <input id="hx-search-input" maxLength={100} name="q" placeholder="Search the Quran" type="search" />
            <button type="submit">Search</button>
          </form>
        ) : null}
      </section>

      <ContinueReading
        surahs={surahs.map((surah) => ({
          number: surah.number,
          name: surah.nameTransliteration,
          arabic: surah.nameArabic,
          ayahCount: surah.ayahCount,
        }))}
      />

      <ReadingGoal />

      {verseSurah && verseAyah ? (
        <section aria-labelledby="hx-votd" className="hx-section">
          <h2 className="hx-section__title" id="hx-votd">
            Verse of the day
          </h2>
          <Link className="hx-votd" href={`/surah/${verse.surah}#ayah-${verse.ayah}`}>
            <span className="hx-votd__arabic" dir="rtl" lang="ar">
              {verseAyah.textUthmani}
            </span>
            {verseAyah.translation ? <span className="hx-votd__translation">{verseAyah.translation}</span> : null}
            <span className="hx-votd__ref">
              {verseSurah.nameTransliteration} {verse.surah}:{verse.ayah}
            </span>
          </Link>
        </section>
      ) : null}

      <section aria-labelledby="hx-popular" className="hx-section">
        <h2 className="hx-section__title" id="hx-popular">
          Popular
        </h2>
        <ul className="hx-chips">
          {POPULAR.map((item) => (
            <li key={item.label}>
              <Link className="hx-chip" href={`/surah/${item.surah}${item.ayah ? `#ayah-${item.ayah}` : ""}`}>
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="hx-index" className="hx-section">
        <h2 className="sr-only" id="hx-index">
          Browse the Quran
        </h2>
        <QuranIndex view="surah" />
      </section>
    </main>
  );
}
