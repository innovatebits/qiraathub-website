import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isFeatureEnabled } from "@/lib/features/features";
import { getFeatureAvailability } from "@/lib/features/feature-availability";
import { getAttributionFamilies } from "@/lib/site/attributions";
import { siteConfig } from "@/lib/site/site-config";

export const metadata: Metadata = {
  title: "Sources & Attributions",
  description: `The Quran text editions, translations, transliterations, tafsir, recitations, metadata, artwork and fonts ${siteConfig.name} builds on, credited to their creators and source projects.`,
};

/**
 * The canonical public credits directory (issue #116, ADR-018). It renders
 * the curated attribution catalogue only — internal governance records are
 * never exposed here — and crediting a work is attribution, not a statement
 * about its licence. Gated by the same pageAbout flag as its parent page.
 */
export default function SourcesAndAttributionsPage() {
  if (!isFeatureEnabled("pageAbout")) notFound();
  const families = getAttributionFamilies(getFeatureAvailability());

  return (
    <main className="mx-auto max-w-3xl px-5 py-12 sm:px-8" id="main-content">
      <h1 className="mt-0 text-4xl font-medium tracking-tight text-[var(--green)]">
        Sources &amp; Attributions
      </h1>
      <p className="mt-5 text-base leading-7 text-[var(--muted)]">
        {siteConfig.name} builds on the work of translators, reciters, artists, type designers and
        source projects. This page credits each resource we use, grouped by kind, with a link to its
        source. The list follows what is switched on today. Each work remains under its own terms;
        crediting it here is attribution, not a claim about its licence. See also the{" "}
        <Link className="underline" href="/disclaimer">
          Content disclaimer
        </Link>
        .
      </p>

      {families.map((family) => (
        <section aria-labelledby={`attribution-${family.id}`} className="mt-10" key={family.id}>
          <h2
            className="text-2xl font-semibold tracking-tight text-[var(--green)]"
            id={`attribution-${family.id}`}
          >
            {family.title}
          </h2>
          <ul className="mt-4 space-y-3">
            {family.entries.map((entry) => (
              <li className="text-[15px] leading-7 text-[var(--muted)]" key={entry.id}>
                <a
                  className="font-medium text-[var(--green)] underline underline-offset-2"
                  href={entry.sourceUrl}
                  rel="noreferrer"
                  target="_blank"
                >
                  {entry.name}
                </a>
                {entry.creator && entry.creator !== entry.name ? <> — {entry.creator}</> : null}
                {entry.detail ? <> · {entry.detail}</> : null}
                <span className="block text-sm">
                  Source: {entry.sourceName}
                  {entry.licence ? (
                    <>
                      {" · Licence: "}
                      <a
                        className="underline underline-offset-2"
                        href={entry.licence.url}
                        rel="noreferrer"
                        target="_blank"
                      >
                        {entry.licence.name}
                      </a>
                    </>
                  ) : null}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ))}

      <section className="mt-10 text-[15px] leading-7 text-[var(--muted)]">
        <p>
          If you are a creator or publisher and believe a credit here is missing or inaccurate,
          please let us know
          {isFeatureEnabled("pageContact") ? (
            <>
              {" "}
              via the{" "}
              <Link className="underline" href="/contact">
                Contact
              </Link>{" "}
              page
            </>
          ) : null}{" "}
          so we can correct it.
        </p>
      </section>
    </main>
  );
}
