import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isFeatureEnabled } from "@/lib/features";
import { siteConfig } from "@/lib/site-config";
import { costItems, getSupporters, getSupportLinks } from "@/lib/support-config";

export const metadata: Metadata = {
  title: "Support us",
  description: `How to support ${siteConfig.name} and what it costs to run.`,
};

export default function SponsorPage() {
  if (!isFeatureEnabled("pageSponsor")) notFound();
  const links = getSupportLinks();
  const supporters = getSupporters();

  return (
    <main className="mx-auto max-w-3xl px-5 py-12 sm:px-8" id="main-content">
      <h1 className="mt-0 text-4xl font-medium tracking-tight text-[var(--green)]">Support {siteConfig.name}</h1>
      <p className="mt-5 text-base leading-7 text-[var(--muted)]">
        Reading the Quran here does not require an account or any payment. Support is entirely voluntary and does not
        change what you can read.
      </p>

      <section className="mt-10">
        <h2 className="text-2xl font-semibold tracking-tight text-[var(--green)]">What it costs to run</h2>
        <dl className="mt-4 space-y-4">
          {costItems.map((cost) => (
            <div key={cost.item}>
              <dt className="font-medium text-[var(--green)]">{cost.item}</dt>
              <dd className="mt-1 text-[15px] leading-7 text-[var(--muted)]">{cost.note}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="mt-10">
        <h2 className="text-2xl font-semibold tracking-tight text-[var(--green)]">Ways to support</h2>
        {links.length > 0 ? (
          <>
            <ul className="mt-4 space-y-3">
              {links.map((link) => (
                <li className="panel p-4" key={link.href}>
                  <a
                    className="font-medium text-[var(--green)] underline underline-offset-2"
                    href={link.href}
                    rel="noopener noreferrer"
                    target="_blank"
                  >
                    {link.label}
                  </a>
                  {link.description ? <p className="mt-1 text-sm text-[var(--muted)]">{link.description}</p> : null}
                </li>
              ))}
            </ul>
            <p className="mt-4 text-sm leading-6 text-[var(--muted)]">
              These links open third-party pages. Payments are handled entirely by those providers under their own
              terms and privacy policies; {siteConfig.name} does not receive or store payment details.
            </p>
          </>
        ) : (
          <p className="mt-4 text-[15px] leading-7 text-[var(--muted)]">
            We are not accepting support through this site yet. Please check back later.
          </p>
        )}
      </section>

      {supporters.length > 0 ? (
        <section className="mt-10">
          <h2 className="text-2xl font-semibold tracking-tight text-[var(--green)]">Thank you</h2>
          <p className="mt-3 text-[15px] leading-7 text-[var(--muted)]">
            With gratitude to the supporters who have asked to be named:
          </p>
          <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-[15px] text-[var(--green)]">
            {supporters.map((supporter) => (
              <li key={supporter.name}>{supporter.name}</li>
            ))}
          </ul>
        </section>
      ) : null}

      <p className="mt-10 text-sm leading-6 text-[var(--muted)]">
        Read how we handle data in the{" "}
        <Link className="underline" href="/privacy">
          Privacy Policy
        </Link>
        .
      </p>
    </main>
  );
}
