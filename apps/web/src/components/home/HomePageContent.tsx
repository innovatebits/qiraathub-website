import Link from "next/link";
import { HomeQuickRecitation } from "./HomeQuickRecitation";
import { hasEnabledAuthMethod, type FeatureFlags } from "../../lib/features";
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
      "Read the Arabic Quran without an account, profile or browser permission. Signing in is never required to reach the text.",
  },
  {
    title: "The Arabic text comes first",
    description:
      "Reader pages keep the Arabic text primary and label optional companion material separately.",
  },
  {
    title: "Availability is stated honestly",
    description:
      "Optional resources appear only when they are reviewed and available. Nothing is implied before then.",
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
  const showPersonalization =
    features.homePersonalization &&
    features.accountProfile &&
    hasEnabledAuthMethod(features) &&
    features.readingProgress;
  const showTrustContent = features.homeTrustContent;

  return (
    <main id="main-content" className="mx-auto min-h-[60vh] max-w-7xl px-5 pb-16 sm:px-8">
      <section className="home-hero">
        <div className="home-hero__copy">
          <h1>Begin your Quran journey</h1>
          <p className="home-hero__lead">
            Read the Quran in Arabic without an account, and take the next step when you are ready.
            Optional learning resources are added only after they are reviewed and available.
          </p>
          <p className="home-hero__note">No account required. Start reading immediately.</p>
          <div className="home-actions">
            <Link className="button-primary" href="/quran">
              Read the Quran
              <svg aria-hidden="true" className="ml-2 size-4" fill="none" viewBox="0 0 20 20">
                <path d="M4 10h11m-4-4 4 4-4 4" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" />
              </svg>
            </Link>
            {learningDestination ? (
              <Link className="button-secondary" href={learningDestination.href}>
                Start learning
              </Link>
            ) : null}
          </div>
          <ul className="home-hero__promises">
            <li>Free guest reading</li>
            <li>No onboarding required</li>
            <li>Learning is optional</li>
          </ul>
        </div>
        {quickStartSurah ? (
          <aside aria-label={`Start with ${quickStartSurah.nameTransliteration}`} className="home-hero__card">
            <p className="home-hero__card-label">Start here</p>
            <p className="home-hero__card-title">{quickStartSurah.nameTransliteration}</p>
            <p className="home-hero__card-meta">
              Surah {quickStartSurah.number} · {quickStartSurah.ayahCount} ayahs
            </p>
            <Link className="home-hero__card-link" href={`/surah/${quickStartSurah.number}`}>
              Open the first surah
            </Link>
          </aside>
        ) : null}
      </section>

      <section aria-labelledby="home-explore-heading" className="home-section">
        <div className="home-section__intro">
          <h2 id="home-explore-heading">The Quran, ready when you are</h2>
          <p>
            Open a surah, browse all 114, or jump to a Juz. Reading stays free and available without
            signing in.
          </p>
        </div>
        <div className="home-explore">
          <article className="home-panel home-explore__surahs">
            <div className="home-explore__head">
              <h3>Choose a surah</h3>
              <Link className="home-text-link" href="/quran">
                All 114 surahs
              </Link>
            </div>
            <div className="home-surah-list">
              {surahs.map((surah) => (
                <Link className="home-surah-link" href={`/surah/${surah.number}`} key={surah.number}>
                  <span className="home-surah-number">{surah.number}</span>
                  <span>
                    <span className="home-surah-name">{surah.nameTransliteration}</span>
                    <span className="home-surah-count">{surah.ayahCount} ayahs</span>
                  </span>
                </Link>
              ))}
            </div>
          </article>
          <article className="home-panel home-explore__juz">
            <h3>Browse by Juz</h3>
            <p>Move through the Quran&apos;s 30 reading divisions, each opening at its first ayah.</p>
            <Link className="home-text-link" href="/juz">
              Explore the 30 Juz
            </Link>
          </article>
          {features.audio && quickStartSurah ? (
            <article className="home-explore__recitation">
              <HomeQuickRecitation audioEnabled={features.audio} surah={quickStartSurah} />
            </article>
          ) : null}
        </div>
      </section>

      {learningDestination ? (
        <section aria-labelledby="home-learning-heading" className="home-section">
          <div className="home-section__intro">
            <h2 id="home-learning-heading">Learn at your own pace</h2>
            <p>
              Choose the starting point that fits you. Only approved learning journeys are linked
              here.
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
              <p>Start the learning journey that is currently available, or open the reader.</p>
              <Link className="button-secondary" href={learningDestination.href}>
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
              The Arabic Quran text is canonical. A translation conveys meaning in another language.
              A transliteration is only a pronunciation aid and never a replacement for the Arabic.
            </p>
          </div>
          <div className="home-meaning__cards">
            <article className="home-panel home-meaning__card">
              <h3>Arabic Quran</h3>
              <p>The primary text, available to every reader without an account.</p>
            </article>
            {features.translations ? (
              <article className="home-panel home-meaning__card">
                <h3>Translation</h3>
                <p>Read an approved translation alongside the Arabic to support understanding.</p>
              </article>
            ) : null}
            {features.transliteration ? (
              <article className="home-panel home-meaning__card">
                <h3>Transliteration</h3>
                <p>Use an approved pronunciation aid without treating it as the Quran text.</p>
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

      {showPersonalization ? (
        <section aria-labelledby="home-personal-heading" className="home-personal">
          <div className="home-personal__copy">
            <h2 id="home-personal-heading">Keep your place, when you want to</h2>
            <p>
              Reading never needs an account. Sign in only to use the account features that are
              currently available.
            </p>
          </div>
          <div className="home-personal__actions">
            <Link className="button-primary" href="/sign-in">
              Sign in
            </Link>
            <Link className="button-secondary" href="/quran">
              Continue as guest
            </Link>
          </div>
        </section>
      ) : null}

      {showTrustContent ? (
        <section aria-labelledby="home-approach-heading" className="home-principles" id="approach">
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
    </main>
  );
}
