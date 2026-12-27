import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isFeatureEnabled } from "@/lib/features/features";
import { siteConfig } from "@/lib/site/site-config";
import {
  costItems,
  getSupporters,
  getSupportLinks,
  serviceNeeds,
  sponsorEmail,
  sponsorPrinciples,
} from "@/lib/site/support-config";

export const metadata: Metadata = {
  title: "Support us",
  description: `Help keep ${siteConfig.name} free for everyone: sponsor hosting, email and other technology, or contribute directly.`,
};

export default function SponsorPage() {
  if (!isFeatureEnabled("pageSponsor")) notFound();
  const links = getSupportLinks();
  const supporters = getSupporters();

  return (
    <main className="mx-auto max-w-3xl px-5 py-12 sm:px-8" id="main-content">
      <h1 className="mt-0 text-4xl font-medium tracking-tight text-[var(--green)]">Help keep {siteConfig.name} free</h1>
      <p className="mt-5 text-base leading-7 text-[var(--muted)]">
        {siteConfig.name} is free for everyone. There are no subscriptions, no ads and no paid tiers, and reading never
        requires an account. It is built and run by one person, and the servers, email and domain behind it are not
        free. Support is voluntary and never changes what you can read.
      </p>

      <section className="panel mt-8 p-5">
        <h2 className="mt-0 text-xl font-semibold tracking-tight text-[var(--green)]">
          Can your company provide technology?
        </h2>
        <p className="mt-2 text-[15px] leading-7 text-[var(--muted)]">
          The most useful help is in-kind: hosting, email and infrastructure credits or sponsored plans. If you work
          at a technology provider, or can introduce us to one, we would be grateful to hear from you.
        </p>
        <p className="mt-3 text-[15px] leading-7">
          <a
            className="font-medium text-[var(--green)] underline underline-offset-2"
            href={`mailto:${sponsorEmail}?subject=${encodeURIComponent(`Sponsoring ${siteConfig.name}`)}`}
          >
            {sponsorEmail}
          </a>
        </p>
      </section>

      <section className="mt-10">
        <h2 className="text-2xl font-semibold tracking-tight text-[var(--green)]">Technology we need</h2>
        <p className="mt-3 text-[15px] leading-7 text-[var(--muted)]">
          Below is what the project runs on today and what would help. An equivalent service from another provider is
          just as welcome.
        </p>
        <ul className="mt-4 space-y-3">
          {serviceNeeds.map((need) => (
            <li className="panel p-4" key={need.title}>
              <h3 className="m-0 font-medium text-[var(--green)]">{need.title}</h3>
              <p className="mt-1 text-sm leading-6 text-[var(--muted)]">
                <span className="font-medium">In use today:</span> {need.inUse}
              </p>
              <p className="mt-1 text-sm leading-6 text-[var(--muted)]">
                <span className="font-medium">How you can help:</span> {need.ask}
              </p>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-10">
        <h2 className="text-2xl font-semibold tracking-tight text-[var(--green)]">Our commitments to sponsors and readers</h2>
        <ul className="mt-4 list-disc space-y-2 pl-5 text-[15px] leading-7 text-[var(--muted)]">
          {sponsorPrinciples.map((principle) => (
            <li key={principle}>{principle}</li>
          ))}
        </ul>
      </section>

      <section className="mt-10">
        <h2 className="text-2xl font-semibold tracking-tight text-[var(--green)]">Other running costs</h2>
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
        <h2 className="text-2xl font-semibold tracking-tight text-[var(--green)]">Contribute directly</h2>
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
            Direct contributions are not open yet. If you would like to help now, please email{" "}
            <a className="underline" href={`mailto:${sponsorEmail}`}>
              {sponsorEmail}
            </a>
            .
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
