import { getContentSources } from "@qiraathub/quran-data/reader";
import { getFeatureAvailability } from "../../lib/feature-availability";

const learnerVisibleSourceIds = new Set(["quran-uthmani"]);

export function ContentSources() {
  const features = getFeatureAvailability();
  const availableSourceIds = new Set([
    ...learnerVisibleSourceIds,
    ...(features.translations ? ["saheeh-international"] : []),
    ...(features.transliteration ? ["english-transliteration-tajweed"] : []),
  ]);
  const sources = getContentSources().filter((source) => availableSourceIds.has(source.id));

  return (
    <details className="source-collection rounded-xl border p-5 text-sm">
      <summary className="cursor-pointer font-semibold text-[var(--green)]">
        Content editions and sources
      </summary>
      <p className="mt-3 text-sm leading-6 text-[var(--muted)]">
        These are the editions currently used in the Quran reader. Select a source to view its
        catalogue record.
      </p>
      <ul className="mt-4 space-y-4 text-[var(--muted)]">
        {sources.map((item) => (
          <li key={item.id}>
            <p>
              <span className="font-medium text-[var(--ink)]">{item.name}</span> — {item.edition}.
            </p>
            <p className="mt-1 text-xs">{item.source}</p>
            <a
              className="mt-2 inline-block font-medium text-[var(--green)] underline underline-offset-2"
              href={item.url}
              rel="noreferrer"
              target="_blank"
            >
              View source catalogue
            </a>
          </li>
        ))}
      </ul>
    </details>
  );
}
