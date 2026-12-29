import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCredits } from "@/lib/site/credits";
import { hasEnabledAuthMethod, isFeatureEnabled } from "@/lib/features/features";
import { getFeatureAvailability } from "@/lib/features/feature-availability";
import { isPlaceholder, legalConfig } from "@/lib/site/legal-config";
import { siteConfig } from "@/lib/site/site-config";

export const metadata: Metadata = {
  title: "About",
  description: `${siteConfig.name} is a Quran-first reading experience. Learn about our mission, principles and content sources.`,
};

const principles = [
  {
    title: "The Quran is always free to access",
    body: "Reading never requires an account. Personal features are separate and become available only after their readiness checks are complete.",
  },
  {
    title: "The Arabic text is treated as sacred",
    body: "We do not generate, paraphrase or silently change the Quran text. Every dataset records its source, edition and version, and changes must pass structural checks before release.",
  },
  {
    title: "Honest attribution",
    body: "Translations, transliteration, tafsir and recitations are distinct works by their own authors. Each is credited with its source and edition information where shown.",
  },
  {
    title: "Works without relying on an account service",
    body: "Public reading does not depend on our account database. Offline caching remains off unless its lifecycle flag and availability checks pass.",
  },
];

export default function AboutPage() {
  if (!isFeatureEnabled("pageAbout")) notFound();
  const faqEnabled = isFeatureEnabled("pageFaq");
  const features = getFeatureAvailability();
  const signInAvailable = hasEnabledAuthMethod(features);
  const credits = getCredits(features);
  const operator = isPlaceholder(legalConfig.entityName) ? null : legalConfig.entityName;
  const helpEnabled = isFeatureEnabled("pageHelp");
  const feedbackEnabled = isFeatureEnabled("pageContact");

  return (
    <main className="mx-auto max-w-3xl px-5 py-12 sm:px-8" id="main-content">
      <h1 className="mt-0 text-4xl font-medium tracking-tight text-[var(--green)]">About {siteConfig.name}</h1>
      <p className="mt-5 text-base leading-7 text-[var(--muted)]">
        {siteConfig.name} is a Quran-first space to read and learn. We aim to make the Quran easy to open
        on any device, with careful sourcing and clear attribution, and to add study tools gradually and only after
        they meet our quality and source-credit checks.
      </p>

      <section className="mt-10">
        <h2 className="text-2xl font-semibold tracking-tight text-[var(--green)]">Our mission</h2>
        <p className="mt-3 text-[15px] leading-7 text-[var(--muted)]">
          The Quran is meant to be read, understood and reflected upon. We want reading it to be free, fast and
          clear on any device, and we want every translation, recitation and study aid to show who produced it.
          Where a source or a feature is not ready, we leave it out and say so instead of guessing.
        </p>
      </section>

      <section className="mt-10">
        <h2 className="text-2xl font-semibold tracking-tight text-[var(--green)]">What you can do today</h2>
        <ul className="mt-4 list-disc space-y-2 pl-5 text-[15px] leading-7 text-[var(--muted)]">
          <li>Read all 114 surahs and browse by juz in the continuous layout.</li>
          {features.mushafLayout ? <li>Choose the Mushaf-style reader layout.</li> : null}
          {features.translations ? <li>Read with the available English translation.</li> : null}
          {features.transliteration ? <li>Read with the available transliteration.</li> : null}
          {features.tafsir ? <li>Open the available tafsir study material.</li> : null}
          {features.wordByWord ? <li>Open available word-by-word study material.</li> : null}
          {features.search ? <li>Search surah names and Arabic ayah text.</li> : null}
          {features.audio ? <li>Listen to sourced streamed recitation.</li> : null}
          {features.readerPreferences ? <li>Adjust available reader preferences.</li> : null}
          {features.offline ? <li>Read previously opened pages offline.</li> : null}
          {signInAvailable &&
          (features.accountProfile || features.bookmarks || features.notes || features.readingProgress) ? (
            <li>Sign in to use the account features currently available.</li>
          ) : null}
        </ul>
      </section>

      <section className="mt-10">
        <h2 className="text-2xl font-semibold tracking-tight text-[var(--green)]">Our principles</h2>
        <dl className="mt-4 space-y-5">
          {principles.map((item) => (
            <div key={item.title}>
              <dt className="font-medium text-[var(--green)]">{item.title}</dt>
              <dd className="mt-1 text-[15px] leading-7 text-[var(--muted)]">{item.body}</dd>
            </div>
          ))}
        </dl>
      </section>

      {operator ? (
        <section className="mt-10">
          <h2 className="text-2xl font-semibold tracking-tight text-[var(--green)]">Who we are</h2>
          <p className="mt-3 text-[15px] leading-7 text-[var(--muted)]">
            {siteConfig.name} is operated by {operator}. It is an independent project: it is not published by, or
            affiliated with, any of the projects credited below.
          </p>
        </section>
      ) : null}

      <section className="mt-10">
        <h2 className="text-2xl font-semibold tracking-tight text-[var(--green)]">Content sources</h2>
        <p className="mt-3 text-[15px] leading-7 text-[var(--muted)]">
          The list below identifies the reader editions and their source catalogues; it does not mean every optional
          edition is enabled.           Companion resources appear according to their feature availability and retain source/edition information.
          Core Arabic reading remains available. See the{" "}
          <Link className="underline" href="/disclaimer">
            Content disclaimer
          </Link>
          .
        </p>
      </section>

      <section aria-labelledby="credits-heading" className="mt-10">
        <h2 className="text-2xl font-semibold tracking-tight text-[var(--green)]" id="credits-heading">
          Credits
        </h2>
        <p className="mt-3 text-[15px] leading-7 text-[var(--muted)]">
          We are grateful to the people and projects whose work this site builds on. The list follows what is
          switched on today. Each work remains under its own terms; crediting it here is attribution, not a claim
          about its licence. The full directory is on the{" "}
          <Link className="underline" href="/about/sources-and-attributions">
            Sources &amp; Attributions
          </Link>{" "}
          page.
        </p>
        <ul className="mt-5 space-y-4">
          {credits.map((credit) => (
            <li key={credit.id}>
              <a
                className="font-medium text-[var(--green)] underline underline-offset-2"
                href={credit.url}
                rel="noreferrer"
                target="_blank"
              >
                {credit.name}
              </a>
              <ul className="mt-1 list-disc space-y-0.5 pl-5 text-[15px] leading-7 text-[var(--muted)]">
                {credit.provides.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-10 text-[15px] leading-7 text-[var(--muted)]">
        <p>
          Questions? {faqEnabled ? (
            <>
              Read the{" "}
              <Link className="underline" href="/faq">
                FAQ
              </Link>
              .{" "}
            </>
          ) : null}
          {helpEnabled ? (
            <>
              Need a hand? Visit{" "}
              <Link className="underline" href="/help">
                Help
              </Link>
              .{" "}
            </>
          ) : null}
          {feedbackEnabled ? (
            <>
              Tell us what you think on the{" "}
              <Link className="underline" href="/feedback">
                Feedback
              </Link>{" "}
              page.{" "}
            </>
          ) : null}
          See how we handle data in the{" "}
          <Link className="underline" href="/privacy">
            Privacy Policy
          </Link>
          .
        </p>
      </section>
    </main>
  );
}
