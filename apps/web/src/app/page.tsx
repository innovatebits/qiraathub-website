import type { Metadata } from "next";
import Link from "next/link";
import { HomeQuickRecitation } from "@/components/home/HomeQuickRecitation";
import { defaultOpenGraph } from "@/lib/seo";
import { siteConfig } from "@/lib/site-config";
import { getSurahIndex } from "@qiraathub/quran-data/reader";
import { getFeatureAvailability } from "@/lib/feature-availability";
import { hasEnabledAuthMethod } from "@/lib/features";

export const metadata: Metadata = {
  title: siteConfig.name,
  description: "A guest-accessible Quran reading and learning platform.",
  openGraph: {
    ...defaultOpenGraph,
    title: siteConfig.name,
    description: siteConfig.shortDescription,
  },
};

const foundations = [
  {
    title: "A carefully sourced foundation",
    description:
      "Reader text is structurally checked, with its active edition and source clearly identified.",
  },
  {
    title: "Built to grow gently",
    description:
      "Optional learning resources become available after their rights and release-readiness reviews.",
  },
];

export default function HomePage() {
  const surahs = getSurahIndex().slice(0, 3);
  const quickStartSurah = surahs[0];
  const features = getFeatureAvailability();

  return (
    <main id="main-content" className="mx-auto min-h-[60vh] max-w-7xl px-5 pb-16 sm:px-8">
      <section className="home-intro">
        <div className="home-intro__copy">
          <h1>Welcome to your Quran experience</h1>
          <p className="home-intro__motto">{siteConfig.tagline}</p>
          <p>
            No account required. Start reading immediately. Optional resources appear only after
            their rights and release-readiness checks are complete.
          </p>
          <div className="home-actions">
            <Link className="button-primary" href="/quran">
              Read the Quran
              <svg aria-hidden="true" className="size-4" fill="none" viewBox="0 0 20 20">
                <path d="M4 10h11m-4-4 4 4-4 4" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" />
              </svg>
            </Link>
            <span className="text-sm font-medium text-[var(--muted)]">Free guest access</span>
          </div>
        </div>
      </section>

      <section aria-label={`Explore ${siteConfig.name}`} className="home-bento">
        <article className="home-bento__panel home-bento__reading">
          <h2>Choose a surah</h2>
          <p>Open the reader and begin with the Arabic Quran text.</p>
          <div className="home-bento__surahs">
            {surahs.map((surah) => (
              <Link className="home-bento__surah-link" href={`/surah/${surah.number}`} key={surah.number}>
                <span className="home-bento__surah-number">{surah.number}</span>
                <span>
                  <span className="home-bento__surah-name">{surah.nameTransliteration}</span>
                  <span className="home-bento__surah-count">{surah.ayahCount} ayahs</span>
                </span>
              </Link>
            ))}
          </div>
          <Link className="home-bento__browse" href="/quran">
            Browse all 114 surahs
            <svg aria-hidden="true" className="ml-2 inline size-4" fill="none" viewBox="0 0 20 20">
              <path d="M4 10h11m-4-4 4 4-4 4" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" />
            </svg>
          </Link>
        </article>
        {features.audio && quickStartSurah ? (
          <article className="home-bento__recitation">
            <HomeQuickRecitation audioEnabled={features.audio} surah={quickStartSurah} />
          </article>
        ) : null}
        <article className="home-bento__panel home-bento__juz">
          <h2>Browse by Juz</h2>
          <p>Find a reading division and open the Quran at its first ayah.</p>
          <Link href="/juz">
            Explore the 30 Juz
            <svg aria-hidden="true" className="ml-2 inline size-4" fill="none" viewBox="0 0 20 20">
              <path d="M4 10h11m-4-4 4 4-4 4" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" />
            </svg>
          </Link>
        </article>
        <article className="home-bento__panel home-bento__sources">
          <h2>Every resource deserves clear attribution.</h2>
          <p>
            The reader identifies its active content editions and links to their source catalogues. Optional
            translations, study aids and recitations remain unavailable until their use is cleared.
          </p>
        </article>
        {features.accountProfile && hasEnabledAuthMethod(features) &&
        (features.bookmarks || features.notes || features.readingProgress || features.readerPreferences) ? (
          <article aria-labelledby="personalize-heading" className="home-bento__panel home-bento__personal">
            <h2 id="personalize-heading">Want to personalize your experience?</h2>
            <p>Sign in to use the account features currently available.</p>
            <div className="home-bento__personal-actions">
              <Link className="button-primary" href="/sign-in">Sign in</Link>
              <Link className="button-secondary" href="/quran">Continue reading as guest</Link>
            </div>
          </article>
        ) : null}
      </section>

      <section aria-label={`${siteConfig.name} foundations`} className="home-principles" id="approach">
        {foundations.map((item) => (
          <article key={item.title}>
            <h2>{item.title}</h2>
            <p>{item.description}</p>
          </article>
        ))}
      </section>
    </main>
  );
}
