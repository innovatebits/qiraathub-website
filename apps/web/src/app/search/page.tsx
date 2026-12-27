import type { Metadata } from "next";
import { noIndex } from "@/lib/site/seo";
import Link from "next/link";
import { notFound } from "next/navigation";
import { featureFlags } from "@/lib/features/features";
import { getSurahIndex } from "@qiraathub/quran-data/catalog";
import { quranStore } from "@/lib/reader/quran-store";
import { getFeatureAvailability } from "@/lib/features/feature-availability";
import { SearchSuggestions, SurahMatchList } from "@/components/site/SearchSuggestions";
import { VoiceSearchForm } from "@/components/site/VoiceSearchForm";
import { QuranText } from "@/components/quran/QuranText";
import { GlyphFontFaces } from "@/components/quran/GlyphFontFaces";
import { getAyahGlyphs, glyphPagesOf } from "@/lib/reader/glyph-data";
import { matchSurahs } from "@/lib/reader/surah-search";

export const metadata: Metadata = {
  robots: noIndex,
  title: "Search the Quran",
  description: "Search the Quran in Arabic and any currently available companion resources.",
};

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[] }>;
}) {
  if (!featureFlags.search) notFound();
  const features = getFeatureAvailability();
  const params = await searchParams;
  const query = typeof params.q === "string" ? params.q.trim() : "";
  const surahIndex = getSurahIndex();
  const surahMatches = query ? matchSurahs(query, surahIndex) : [];
  const results = query
    ? await quranStore.searchQuran(query, 50, {
        translations: features.translations,
        transliteration: features.transliteration,
      })
    : [];

  return (
    <main id="main-content" className="mx-auto min-h-[60vh] max-w-5xl px-5 pb-16 pt-6 sm:px-8">
      <section className="quran-index__intro">
        <h1 className="text-[var(--brand)]">
          Search the Quran
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-[var(--muted)]">
          Search Arabic Quran text{features.translations ? ", translation" : ""}
          {features.transliteration ? " and transliteration" : ""}. Results link directly to the ayah.
        </p>
        {featureFlags.searchVoice ? (
          <VoiceSearchForm
            defaultValue={query}
            formClassName="reader-search"
            inputClassName="reader-search__input"
            inputId="search-query"
            label={`Search Arabic${features.translations ? ", translation" : ""}${features.transliteration ? ", or transliteration" : ""}`}
            placeholder="Enter a word or phrase"
            submitClassName="button-primary reader-search__submit"
          />
        ) : (
        <form action="/search" className="reader-search" method="get" role="search">
          <label className="sr-only" htmlFor="search-query">
            Search Arabic{features.translations ? ", translation" : ""}
            {features.transliteration ? ", or transliteration" : ""}
          </label>
          <input
            className="reader-search__input"
            defaultValue={query}
            id="search-query"
            name="q"
            placeholder="Enter a word or phrase"
            type="search"
          />
          <button
            className="button-primary reader-search__submit"
            type="submit"
          >
            Search
          </button>
        </form>
        )}
      </section>

      {query ? null : (
        <SearchSuggestions
          surahs={surahIndex.map((surah) => ({
            number: surah.number,
            name: surah.nameTransliteration,
            arabic: surah.nameArabic,
          }))}
        />
      )}

      {query ? (
        <section aria-live="polite" className="search-results-section">
          <SurahMatchList matches={surahMatches} />
          <h2 className="search-results__heading">
            {results.length} {results.length === 1 ? "result" : "results"} for “{query}”
          </h2>
          {results.length ? (
            <>
            <GlyphFontFaces pages={glyphPagesOf(results.map((r) => getAyahGlyphs(r.surahNumber, r.ayahNumber)))} />
            <ol className="search-results">
              {results.map((result) => (
                <li className="search-result-entry" key={`${result.surahNumber}:${result.ayahNumber}`}>
                  <article className="search-result">
                    <QuranText
                      baseRem={1.5}
                      className="text-right text-[var(--green)]"
                      glyphWords={getAyahGlyphs(result.surahNumber, result.ayahNumber)}
                      text={result.textUthmani}
                    />
                    {features.transliteration && result.transliteration ? (
                      <p className="mt-3 text-sm text-[var(--brand)]" lang="en-Latn">
                        {result.transliteration}
                      </p>
                    ) : null}
                    {features.translations && result.translation ? (
                      <p className="mt-2 text-sm leading-6 text-[var(--ink)]">{result.translation}</p>
                    ) : null}
                    <Link
                      className="mt-4 inline-block text-sm font-semibold text-[var(--brand)] hover:underline"
                      href={`/surah/${result.surahNumber}#ayah-${result.ayahNumber}`}
                    >
                      {result.surahName} · Ayah {result.ayahNumber}
                    </Link>
                  </article>
                </li>
              ))}
            </ol>
            </>
          ) : (
            <p className="search-empty">
              No matching ayahs found. Try another word or phrase.
            </p>
          )}
        </section>
      ) : null}
    </main>
  );
}