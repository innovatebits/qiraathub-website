import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getFeatureAvailability } from "@/lib/features/feature-availability";
import { isFeatureEnabled } from "@/lib/features/features";
import { getHelpTopics } from "@/lib/site/help";
import { siteConfig } from "@/lib/site/site-config";

export const metadata: Metadata = {
  title: "Help",
  description: `How to read, listen, search and set up ${siteConfig.name}.`,
};

export default function HelpPage() {
  if (!isFeatureEnabled("pageHelp")) notFound();
  const features = getFeatureAvailability();
  const topics = getHelpTopics(features);
  const faqEnabled = isFeatureEnabled("pageFaq");
  const feedbackEnabled = isFeatureEnabled("pageContact");

  return (
    <main className="mx-auto max-w-3xl px-5 py-12 sm:px-8" id="main-content">
      <h1 className="mt-0 text-4xl font-medium tracking-tight text-[var(--green)]">Help</h1>
      <p className="mt-4 text-base leading-7 text-[var(--muted)]">
        A short guide to what you can do on {siteConfig.name} today. It only describes features that are switched on.
      </p>

      <nav aria-label="Help topics" className="mt-6">
        <ul className="flex flex-wrap gap-2 text-sm">
          {topics.map((topic) => (
            <li key={topic.id}>
              <a className="underline underline-offset-2" href={`#${topic.id}`}>
                {topic.title}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      {topics.map((topic) => (
        <section aria-labelledby={`${topic.id}-title`} className="mt-10" id={topic.id} key={topic.id}>
          <h2 className="text-2xl font-semibold tracking-tight text-[var(--green)]" id={`${topic.id}-title`}>
            {topic.title}
          </h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-[15px] leading-7 text-[var(--muted)]">
            {topic.steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ul>
        </section>
      ))}

      <section className="mt-12 text-[15px] leading-7 text-[var(--muted)]">
        <h2 className="text-2xl font-semibold tracking-tight text-[var(--green)]">Still stuck?</h2>
        <p className="mt-3">
          {faqEnabled ? (
            <>
              Browse the{" "}
              <Link className="underline" href="/faq">
                FAQ
              </Link>
              .{" "}
            </>
          ) : null}
          {feedbackEnabled ? (
            <>
              Or{" "}
              <Link className="underline" href="/feedback">
                send us feedback
              </Link>{" "}
              and we will look into it.
            </>
          ) : (
            "Feedback is not open right now."
          )}
        </p>
      </section>
    </main>
  );
}
