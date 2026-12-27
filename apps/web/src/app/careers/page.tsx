import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { OpeningsList } from "@/components/careers/OpeningsList";
import { hasOpenings, openings } from "@/lib/site/careers-config";
import { isFeatureEnabled } from "@/lib/features/features";
import { legalConfig } from "@/lib/site/legal-config";
import { siteConfig } from "@/lib/site/site-config";

export const metadata: Metadata = {
  title: "Careers and volunteering",
  description: `Current openings and volunteer opportunities at ${siteConfig.name}.`,
};

export default function CareersPage() {
  if (!isFeatureEnabled("pageCareers") || !hasOpenings) notFound();
  const contactEnabled = isFeatureEnabled("pageContact");
  const paid = openings.filter((opening) => opening.type !== "volunteer");
  const volunteer = openings.filter((opening) => opening.type === "volunteer");
  const common = { contactEnabled, supportEmail: legalConfig.careersEmail };

  return (
    <main className="mx-auto max-w-3xl px-5 py-12 sm:px-8" id="main-content">
      <h1 className="mt-0 text-4xl font-medium tracking-tight text-[var(--green)]">Careers and volunteering</h1>
      <p className="mt-5 text-base leading-7 text-[var(--muted)]">
        Help us build a careful, trustworthy Quran experience. These are the opportunities open right now.
      </p>

      {paid.length > 0 ? (
        <section className="mt-10">
          <h2 className="text-2xl font-semibold tracking-tight text-[var(--green)]">Open roles</h2>
          <OpeningsList openings={paid} {...common} />
        </section>
      ) : null}

      {volunteer.length > 0 ? (
        <section className="mt-10">
          <h2 className="text-2xl font-semibold tracking-tight text-[var(--green)]">Volunteer</h2>
          <OpeningsList openings={volunteer} {...common} />
        </section>
      ) : null}

      <p className="mt-10 text-sm leading-6 text-[var(--muted)]">
        Applications are used only to consider you for a role. See the{" "}
        <Link className="underline" href="/privacy">
          Privacy Policy
        </Link>
        .
      </p>
    </main>
  );
}
