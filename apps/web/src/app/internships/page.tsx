import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ApplyLink } from "@/components/careers/OpeningsList";
import { internshipProgramme } from "@/lib/site/careers-config";
import { isFeatureEnabled } from "@/lib/features/features";
import { legalConfig } from "@/lib/site/legal-config";
import { siteConfig } from "@/lib/site/site-config";

export const metadata: Metadata = {
  title: "Internships",
  description: `Internship programme at ${siteConfig.name}: areas, duration, eligibility and how to apply.`,
};

export default function InternshipsPage() {
  const programme = internshipProgramme;
  if (!isFeatureEnabled("pageInternships") || !programme) notFound();

  return (
    <main className="mx-auto max-w-3xl px-5 py-12 sm:px-8" id="main-content">
      <h1 className="mt-0 text-4xl font-medium tracking-tight text-[var(--green)]">Internships</h1>
      <p className="mt-5 text-base leading-7 text-[var(--muted)]">Learn with us. {programme.summary}</p>

      <section className="mt-10">
        <h2 className="text-2xl font-semibold tracking-tight text-[var(--green)]">Areas</h2>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-[15px] leading-7 text-[var(--muted)]">
          {programme.areas.map((area) => (
            <li key={area}>{area}</li>
          ))}
        </ul>
      </section>

      <section className="mt-10">
        <h2 className="text-2xl font-semibold tracking-tight text-[var(--green)]">Duration</h2>
        <p className="mt-3 text-[15px] leading-7 text-[var(--muted)]">{programme.duration}</p>
      </section>

      <section className="mt-10">
        <h2 className="text-2xl font-semibold tracking-tight text-[var(--green)]">Who can apply</h2>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-[15px] leading-7 text-[var(--muted)]">
          {programme.eligibility.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </section>

      {programme.compensation ? (
        <section className="mt-10">
          <h2 className="text-2xl font-semibold tracking-tight text-[var(--green)]">Compensation</h2>
          <p className="mt-3 text-[15px] leading-7 text-[var(--muted)]">{programme.compensation}</p>
        </section>
      ) : null}

      <section className="mt-10">
        <h2 className="text-2xl font-semibold tracking-tight text-[var(--green)]">How to apply</h2>
        <ApplyLink
          applyUrl={programme.applyUrl}
          contactEnabled={isFeatureEnabled("pageContact")}
          supportEmail={legalConfig.careersEmail}
        />
      </section>

      <p className="mt-10 text-sm leading-6 text-[var(--muted)]">
        Applications are used only to consider you for the programme. See the{" "}
        <Link className="underline" href="/privacy">
          Privacy Policy
        </Link>
        .
      </p>
    </main>
  );
}
