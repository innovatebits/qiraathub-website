import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { changeKindLabels, formatEntryDate, sortedEntries } from "../../lib/site/changelog-config";
import { isFeatureEnabled } from "../../lib/features/features";
import { siteConfig } from "../../lib/site/site-config";

export const metadata: Metadata = {
  title: "What's new",
  description: `Recent changes and improvements to ${siteConfig.name}.`,
};

export default function ChangelogPage() {
  const entries = sortedEntries();
  if (!isFeatureEnabled("pageChangelog") || entries.length === 0) notFound();

  return (
    <main className="mx-auto max-w-3xl px-5 py-12 sm:px-8" id="main-content">
      <h1 className="mt-0 text-4xl font-medium tracking-tight text-[var(--green)]">What&apos;s new</h1>
      <p className="mt-5 text-base leading-7 text-[var(--muted)]">Recent changes to {siteConfig.name}, newest first.</p>

      <div className="mt-10 space-y-10">
        {entries.map((entry) => (
          <article aria-labelledby={`entry-${entry.date}-${entry.version ?? "release"}`} key={`${entry.date}-${entry.version ?? entry.title}`}>
            <header>
              <h2
                className="text-2xl font-semibold tracking-tight text-[var(--green)]"
                id={`entry-${entry.date}-${entry.version ?? "release"}`}
              >
                {entry.title}
              </h2>
              <p className="mt-1 text-sm text-[var(--muted)]">
                {entry.version ? <span>Version {entry.version} · </span> : null}
                <time dateTime={entry.date}>{formatEntryDate(entry.date)}</time>
              </p>
            </header>
            <ul className="mt-4 space-y-2 text-sm leading-6">
              {entry.changes.map((change, index) => (
                <li className="flex gap-3" key={`${change.kind}-${index}`}>
                  <span className="mt-0.5 w-20 shrink-0 text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
                    {changeKindLabels[change.kind]}
                  </span>
                  <span>{change.text}</span>
                </li>
              ))}
            </ul>
          </article>
        ))}
      </div>
    </main>
  );
}
