import type { Metadata } from "next";
import Link from "next/link";
import { QuranIndex, parseQuranIndexView } from "@/components/quran/QuranIndex";
import { ContentSources } from "@/components/quran/ContentSources";
import { FutureReleaseNote } from "@/components/quran/FutureReleaseNote";
import { getSurahIndex } from "@qiraathub/quran-data/reader";
import { featureFlags } from "@/lib/features";
import { getFeatureAvailability } from "@/lib/feature-availability";

export const metadata: Metadata = {
  title: "Quran reader",
  description: "Browse the Quran in Arabic, with any currently available companion resources.",
};

export default async function QuranPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string | string[] }>;
}) {
  if (featureFlags.readerV2) {
    const { view } = await searchParams;
    return (
      <main className="qx-page" id="main-content">
        <h1 className="qx-heading">The Quran</h1>
        <QuranIndex view={parseQuranIndexView(view)} />
      </main>
    );
  }

  const surahs = getSurahIndex();
  const features = getFeatureAvailability();

  return (
    <main id="main-content" className="mx-auto min-h-[60vh] max-w-7xl px-5 pb-16 sm:px-8">

      <section className="quran-index__intro">
        <h1 className="text-[var(--green)]">
          The Quran
        </h1>
        <p className="mt-5 max-w-2xl text-base leading-7 text-[var(--muted)]">
          Browse the Quran in its original Arabic script{features.translations ? ", with translation" : ""}{features.transliteration ? " and transliteration" : ""}. Edition details and source catalogue links are available below.
        </p>
        {featureFlags.search ? (
          <form action="/search" className="reader-search" method="get" role="search">
            <label className="sr-only" htmlFor="quran-search">
              Search Arabic{features.translations ? ", translation" : ""}
              {features.transliteration ? ", or transliteration" : ""}
            </label>
            <input
              className="reader-search__input"
              id="quran-search"
              name="q"
              placeholder={
                features.translations || features.transliteration
                  ? "Search Arabic or English text"
                  : "Search Arabic text"
              }
              type="search"
            />
            <button
              className="button-primary reader-search__submit"
              type="submit"
            >
              Search
            </button>
          </form>
        ) : null}
      </section>

      <section aria-labelledby="surah-index-heading" className="surah-index">
        <div className="surah-index__heading">
          <h2 className="text-[var(--green)]" id="surah-index-heading">
            Choose a surah
          </h2>
          <span className="surah-index__count">114 surahs</span>
          {featureFlags.readerPreferences ? <Link className="button-secondary" href="/settings">Reading preferences</Link> : null}
        </div>
        <ol className="surah-grid">
          {surahs.map((surah) => (
            <li key={surah.number}>
              <Link
                className="surah-link"
                href={`/surah/${surah.number}`}
              >
                <span className="surah-link__number">
                  {surah.number}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="surah-link__name">
                    {surah.nameTransliteration}
                  </span>
                  <span className="surah-link__count">
                    {surah.ayahCount} ayahs
                  </span>
                </span>
                {surah.nameArabic ? (
                  <span className="arabic surah-link__arabic" dir="rtl" lang="ar">
                    {surah.nameArabic}
                  </span>
                ) : null}
              </Link>
            </li>
          ))}
        </ol>
      </section>

      <div className="mt-8 grid gap-6">
        <FutureReleaseNote />
        <ContentSources />
      </div>
    </main>
  );
}
