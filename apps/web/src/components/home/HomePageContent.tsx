import Link from "next/link";
import { HomeQuickRecitation } from "./HomeQuickRecitation";
import type { FeatureFlags } from "../../lib/features";
import { homeLearningIntents, type HomeLearningEntry } from "../../lib/home-content";
import type { QuranSurahSummary } from "@qiraathub/quran-data/reader";

type HomePageContentProps = {
  features: FeatureFlags;
  surahs: readonly QuranSurahSummary[];
  quickStartSurah?: QuranSurahSummary;
  learningEntry?: HomeLearningEntry | null;
};

const approach = [
  {
    title: "Guest reading stays open",
    description:
      "Open the Arabic Quran without an account, profile or browser permission.",
  },
  {
    title: "The Arabic text comes first",
    description:
      "Translations and transliteration are separate companion resources, not replacements for the Arabic.",
  },
  {
    title: "Availability is stated honestly",
    description:
      "Optional resources appear only when their content and destination are reviewed and available.",
  },
] as const;

export function HomePageContent({
  features,
  surahs,
  quickStartSurah,
  learningEntry = null,
}: HomePageContentProps) {
  const learningDestination = features.homeLearningPaths ? learningEntry : null;
  const companionAvailable = features.translations || features.transliteration;
  const showResourceDiscovery = features.homeResourceDiscovery && companionAvailable;
  const showTrustContent = features.homeTrustContent;

  return (
    <main id="main-content" className="home-page">
      <div className="home-shell">
        <section aria-labelledby="home-heading" className="home-hero">
          <div className="home-hero__copy">
            <h1 id="home-heading">Read the Quran. Learn at your own pace.</h1>
            <p className="home-hero__lead">
              Open the Quran in Arabic without an account. Learning is optional; approved guidance
              appears here only when a complete path is ready.
            </p>
            <div className="home-actions">
              <Link className="button-primary" href="/quran">
                Read the Quran
                <svg aria-hidden="true" className="ml-2 size-4" fill="none" viewBox="0 0 20 20">
                  <path
                    d="M4 10h11m-4-4 4 4-4 4"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="1.7"
                  />
                </svg>
              </Link>
              {learningDestination ? (
                <Link className="button-home-learning" href={learningDestination.href}>
                  Start learning
                </Link>
              ) : null}
            </div>
            <p className="home-hero__note">No account required. Start reading immediately.</p>
            <ul aria-label="Reading and learning options" className="home-hero__facts">
              <li>Browse by Surah</li>
              <li>Open any Juz</li>
              <li>Learning is optional</li>
            </ul>
          </div>

          {quickStartSurah && surahs.length > 0 ? (
            <aside aria-labelledby="home-surah-index-title" className="home-hero__index">
              <div className="home-hero__index-head">
                <h2 id="home-surah-index-title">Choose a Surah</h2>
                <Link className="home-text-link" href="/quran">
                  All 114 surahs
                </Link>
              </div>
              <ol className="home-surah-list">
                {surahs.map((surah) => (
                  <li key={surah.number}>
                    <Link className="home-surah-link" href={`/surah/${surah.number}`}>
                      <span aria-hidden="true" className="home-surah-number">
                        {surah.number}
                      </span>
                      <span className="sr-only">Surah {surah.number}: </span>
                      <span className="home-surah-name">{surah.nameTransliteration}</span>
                      <span className="home-surah-count">{surah.ayahCount} ayahs</span>
                    </Link>
                  </li>
                ))}
              </ol>
            </aside>
          ) : null}
        </section>

        <section aria-labelledby="home-explore-heading" className="home-section">
          <div className="home-section__intro">
            <h2 id="home-explore-heading">Explore the Quran</h2>
            <p>Browse by Surah or open a Juz. Quran reading stays available without signing in.</p>
          </div>
          <div className="home-explore">
            <article className="home-explore__juz">
              <h3>Browse by Juz</h3>
              <p>Choose one of the Quran&apos;s 30 reading divisions and open its first ayah.</p>
              <Link className="home-text-link" href="/juz">
                Explore the 30 Juz
              </Link>
            </article>
            <article className="home-explore__index">
              <h3>All 114 surahs</h3>
              <p>The complete index, with Arabic names and ayah counts.</p>
              <Link className="home-text-link" href="/quran">
                Open the index
              </Link>
            </article>
            {features.audio && quickStartSurah ? (
              <div className="home-explore__recitation">
                <HomeQuickRecitation audioEnabled={features.audio} surah={quickStartSurah} />
              </div>
            ) : null}
          </div>
        </section>

        {learningDestination ? (
          <section aria-labelledby="home-learning-heading" className="home-section">
            <div className="home-section__intro">
              <h2 id="home-learning-heading">Learn at your own pace</h2>
              <p>
                Choose a starting point that fits you. The link opens an approved learning journey.
              </p>
            </div>
            <div className="home-learning__body">
              <ul aria-label="Learning starting points" className="home-learning__intents">
                {homeLearningIntents.map((intent) => (
                  <li key={intent.title}>
                    <strong>{intent.title}</strong>
                    <span>{intent.description}</span>
                  </li>
                ))}
              </ul>
              <div className="home-learning__action">
                <h3>Ready to begin?</h3>
                <p>Start the approved learning journey or go directly to the Quran reader.</p>
                <Link className="button-home-learning" href={learningDestination.href}>
                  {learningDestination.label}
                </Link>
              </div>
            </div>
          </section>
        ) : null}

        {showResourceDiscovery ? (
          <section aria-labelledby="home-meaning-heading" className="home-section">
            <div className="home-section__intro">
              <h2 id="home-meaning-heading">Arabic first. Meaning alongside.</h2>
              <p>
                The Arabic Quran text is canonical. A translation conveys meaning in another
                language. A transliteration is an optional pronunciation aid, not a translation or
                replacement for Arabic.
              </p>
            </div>
            <div className="home-meaning__list">
              <article className="home-meaning__row">
                <h3>Arabic Quran</h3>
                <p>The primary text, available to every reader without an account.</p>
              </article>
              {features.translations ? (
                <article className="home-meaning__row">
                  <h3>Translation</h3>
                  <p>
                    An approved translation can appear alongside the Arabic to support understanding.
                  </p>
                </article>
              ) : null}
              {features.transliteration ? (
                <article className="home-meaning__row">
                  <h3>Transliteration</h3>
                  <p>An approved pronunciation aid remains distinct from the Quran text.</p>
                </article>
              ) : null}
            </div>
            <div className="home-meaning__actions">
              <Link className="button-secondary" href="/surah/1">
                Open the reader
              </Link>
              {features.readerPreferences ? (
                <Link className="button-secondary" href="/settings">
                  Reading settings
                </Link>
              ) : null}
            </div>
          </section>
        ) : null}

        {showTrustContent ? (
          <section
            aria-labelledby="home-approach-heading"
            className="home-principles"
            id="approach"
          >
            <div className="home-principles__intro">
              <h2 id="home-approach-heading">Read first. Add only what is ready.</h2>
            </div>
            <div className="home-principles__grid">
              {approach.map((item) => (
                <article key={item.title}>
                  <h3>{item.title}</h3>
                  <p>{item.description}</p>
                </article>
              ))}
            </div>
          </section>
        ) : null}
      </div>
    </main>
  );
}
