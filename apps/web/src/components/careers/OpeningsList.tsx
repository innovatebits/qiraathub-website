import { getApplyMethod, openingTypeLabels, type Opening } from "../../lib/site/careers-config";

export function ApplyLink({ applyUrl, contactEnabled, supportEmail }: Readonly<{ applyUrl?: string | undefined; contactEnabled: boolean; supportEmail?: string | undefined }>) {
  const method = getApplyMethod(applyUrl, { contactEnabled, supportEmail });
  if (!method) return null;
  const external = method.kind === "url";
  return (
    <a
      className="button-primary mt-4"
      href={method.href}
      {...(external ? { rel: "noopener noreferrer", target: "_blank" } : {})}
    >
      {method.label}
    </a>
  );
}

export function OpeningsList({
  openings,
  contactEnabled,
  supportEmail,
}: Readonly<{ openings: readonly Opening[]; contactEnabled: boolean; supportEmail?: string | undefined }>) {
  return (
    <ul className="mt-5 space-y-5">
      {openings.map((opening) => (
        <li className="panel p-5" key={opening.id}>
          <h3 className="text-lg font-semibold tracking-tight text-[var(--green)]">{opening.title}</h3>
          <p className="mt-1 text-xs uppercase tracking-[0.14em] text-[var(--muted)]">
            {openingTypeLabels[opening.type]} · {opening.location}
          </p>
          <p className="mt-3 text-[15px] leading-7 text-[var(--muted)]">{opening.summary}</p>
          {opening.responsibilities?.length ? (
            <>
              <h4 className="mt-4 text-sm font-medium text-[var(--green)]">Responsibilities</h4>
              <ul className="mt-1 list-disc space-y-1 pl-5 text-sm leading-6 text-[var(--muted)]">
                {opening.responsibilities.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </>
          ) : null}
          {opening.requirements?.length ? (
            <>
              <h4 className="mt-4 text-sm font-medium text-[var(--green)]">Requirements</h4>
              <ul className="mt-1 list-disc space-y-1 pl-5 text-sm leading-6 text-[var(--muted)]">
                {opening.requirements.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </>
          ) : null}
          <ApplyLink applyUrl={opening.applyUrl} contactEnabled={contactEnabled} supportEmail={supportEmail} />
        </li>
      ))}
    </ul>
  );
}
