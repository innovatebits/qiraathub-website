const availableResources = [
  { title: "Ayah recitation", detail: "Streamed from AlQuran Cloud; source details are shown in the reader." },
  { title: "Tafsir", detail: "Available in the reader; source details are shown with each resource." },
  { title: "English word-by-word", detail: "Available in the reader; rights status is shown with each source." },
];

const plannedResources = [
  { title: "More editions", detail: "Additional reciters, tafsir, translations, and study resources after review." },
  { title: "Offline audio", detail: "Optional user-initiated downloads after resource rights are clarified." },
];

export function FutureReleaseNote() {
  return (
    <section
      aria-labelledby="planned-resources-heading"
      className="future-release-note rounded-2xl border border-dashed p-6 sm:p-8"
    >
      <h2
        className="text-xl font-semibold tracking-tight text-[var(--green)]"
        id="planned-resources-heading"
      >
        Study resources and future additions
      </h2>
      <p className="mt-3 text-xs font-semibold uppercase tracking-[0.16em] text-[var(--accent)]">
        Available now · More planned
      </p>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-[var(--muted)]">
        Some external study resources are available with rights status unknown; this is not a
        statement of licence or redistribution clearance. More resources will follow review, with
        no release date promised.
      </p>
      <div className="mt-5 grid gap-6 md:grid-cols-2">
        <div>
          <h3 className="text-sm font-semibold text-[var(--green)]">Available now</h3>
          <ul className="mt-3 space-y-3">
            {availableResources.map((resource) => (
              <li className="rounded-2xl bg-white/75 p-4" key={resource.title}>
                <h4 className="text-sm font-semibold text-[var(--green)]">{resource.title}</h4>
                <p className="mt-1 text-xs leading-5 text-[var(--muted)]">{resource.detail}</p>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="text-sm font-semibold text-[var(--green)]">Planned for future releases</h3>
          <ul className="mt-3 space-y-3">
            {plannedResources.map((resource) => (
              <li className="rounded-2xl bg-white/75 p-4" key={resource.title}>
                <h4 className="text-sm font-semibold text-[var(--green)]">{resource.title}</h4>
                <p className="mt-1 text-xs leading-5 text-[var(--muted)]">{resource.detail}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}