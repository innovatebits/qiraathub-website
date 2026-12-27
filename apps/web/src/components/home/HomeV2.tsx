import Link from "next/link";
import { getSurahIndex } from "@qiraathub/quran-data/catalog";
import { quranStore } from "@/lib/reader/quran-store";
import { QuranIndex } from "@/components/quran/QuranIndex";
import { SurahSwitcher } from "@/components/quran/SurahSwitcher";
import { buildSwitcherData } from "@/lib/reader/switcher-data";
import { featureFlags } from "@/lib/features/features";
import { siteConfig } from "@/lib/site/site-config";
import { POPULAR_LINKS, popularHref } from "@/lib/reader/popular";
import { verseOfTheDay } from "@/lib/reader/verse-of-the-day";
import { VoiceSearchForm } from "@/components/site/VoiceSearchForm";
import { QuranText } from "@/components/quran/QuranText";
import { GlyphFontFaces } from "@/components/quran/GlyphFontFaces";
import { getAyahGlyphs, glyphPagesOf } from "@/lib/reader/glyph-data";
import { ContinueReading } from "./ContinueReading";
import { ReadingGoal } from "./ReadingGoal";

/**
 * Home page for the reader shell: search, continue reading, verse of the
 * day, popular links and the tabbed index. Copy is original to this site.
 */
export async function HomeV2({ date = new Date() }: Readonly<{ date?: Date }>) {
  const surahs = getSurahIndex();
  const switcher = buildSwitcherData();
  const verse = verseOfTheDay(date);
  const verseSurah = await quranStore.getSurah(verse.surah, {
    translations: featureFlags.translations,
  });
  const verseAyah = verseSurah?.ayahs.find(
    (ayah) => ayah.number === verse.ayah,
  );

  const votdGlyphs = getAyahGlyphs(verse.surah, verse.ayah);

  return (
    <main className="hx" id="main-content">
      <section className="hx-hero">
        <div className="hx-hero__board">
          <h1>Read and study the Quran</h1>
          <p>
            Open any surah in Arabic without an account. {siteConfig.name} keeps
            reading simple and your place on your device.
          </p>
          {featureFlags.search && featureFlags.searchVoice ? (
            <VoiceSearchForm
              formClassName="hx-search"
              inputId="hx-search-input"
              label="Search the Quran"
              placeholder="Search the Quran"
            />
          ) : featureFlags.search ? (
            <form
              action="/search"
              className="hx-search"
              method="get"
              role="search"
            >
              <label className="sr-only" htmlFor="hx-search-input">
                Search the Quran
              </label>
              <input
                id="hx-search-input"
                maxLength={100}
                name="q"
                placeholder="Search the Quran"
                type="search"
              />
              <button type="submit">Search</button>
            </form>
          ) : null}
        </div>
        <div className="hx-hero__pad">
          <div className="hx-quick">
            <SurahSwitcher
              juz={switcher.juz}
              pages={switcher.pages}
              surahs={switcher.surahs}
              trigger={{ label: "Surah List", className: "hx-quick__primary" }}
            />
            <Link className="hx-quick__secondary" href="/juz">
              Browse by Juz
            </Link>
          </div>
        </div>
      </section>

      <div className="hx-bento">
        <ContinueReading
          surahs={surahs.map((surah) => ({
            number: surah.number,
            name: surah.nameTransliteration,
            arabic: surah.nameArabic,
            ayahCount: surah.ayahCount,
          }))}
        />

        <ReadingGoal />
      </div>

      <div className="hx-bento hx-bento--pair">
        {verseSurah && verseAyah ? (
          <section aria-labelledby="hx-votd" className="hx-section">
            <h2 className="hx-section__title" id="hx-votd">
              Verse of the day
            </h2>
            <Link
              className="hx-votd"
              href={`/surah/${verse.surah}#ayah-${verse.ayah}`}
            >
              <GlyphFontFaces pages={glyphPagesOf([votdGlyphs])} />
              <QuranText
                as="span"
                baseRem={1.75}
                className="hx-votd__arabic"
                glyphWords={votdGlyphs}
                text={verseAyah.textUthmani}
              />
              {verseAyah.translation ? (
                <span className="hx-votd__translation">
                  {verseAyah.translation}
                </span>
              ) : null}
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
            {POPULAR_LINKS.map((item) => (
              <li key={item.label}>
                <Link className="hx-chip" href={popularHref(item)}>
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section
        aria-labelledby="hx-index"
        className="hx-section hx-section--index"
      >
        <h2 className="sr-only" id="hx-index">
          Browse the Quran
        </h2>
        <QuranIndex view="surah" />
      </section>
    </main>
  );
}
