import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ContactForm } from "@/components/contact/ContactForm";
import { feedbackTopics } from "@/lib/site/feedback";
import { isFeatureEnabled } from "@/lib/features/features";
import { isPlaceholder, legalConfig } from "@/lib/site/legal-config";
import { siteConfig } from "@/lib/site/site-config";

export const metadata: Metadata = {
  title: "Feedback",
  description: `Share feedback or a suggestion about ${siteConfig.name}, or report a problem.`,
};

/** Feedback uses the contact form and its Turnstile, rate-limit and storage path, so it shares the `pageContact` flag. */
export default function FeedbackPage() {
  if (!isFeatureEnabled("pageContact")) notFound();
  const showEmail = !isPlaceholder(legalConfig.generalEmail);

  return (
    <main className="mx-auto max-w-2xl px-5 py-12 sm:px-8" id="main-content">
      <h1 className="mt-0 text-4xl font-medium tracking-tight text-[var(--green)]">Feedback</h1>
      <p className="mt-4 text-base leading-7 text-[var(--muted)]">
        Tell us what works, what does not and what you would like to see. To report a mistake in the Quran text, a
        translation or a recitation, use the{" "}
        <Link className="underline" href="/contact">
          contact page
        </Link>{" "}
        instead so it reaches the right place. Please do not include sensitive personal information.
      </p>
      {showEmail ? (
        <p className="mt-3 text-sm text-[var(--muted)]">
          You can also email <a className="underline" href={`mailto:${legalConfig.generalEmail}`}>{legalConfig.generalEmail}</a>.
        </p>
      ) : null}
      <div className="mt-8">
        <ContactForm topics={feedbackTopics} turnstileSiteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || undefined} />
      </div>
    </main>
  );
}
