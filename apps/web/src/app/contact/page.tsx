import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ContactForm } from "@/components/contact/ContactForm";
import { isFeatureEnabled } from "@/lib/features/features";
import { isPlaceholder, legalConfig } from "@/lib/site/legal-config";
import { siteConfig } from "@/lib/site/site-config";

export const metadata: Metadata = {
  title: "Contact",
  description: `Contact ${siteConfig.name} or report an error in the Quran text, a translation or recitation audio.`,
};

export default function ContactPage() {
  if (!isFeatureEnabled("pageContact")) notFound();
  const showEmail = !isPlaceholder(legalConfig.supportEmail);

  return (
    <main className="mx-auto max-w-2xl px-5 py-12 sm:px-8" id="main-content">
      <h1 className="mt-0 text-4xl font-medium tracking-tight text-[var(--green)]">Contact and report an error</h1>
      <p className="mt-4 text-base leading-7 text-[var(--muted)]">
        Found a mistake in the Quran text, a translation or a recitation? Have a question or a rights concern? Tell us
        and we will look into it. Please do not include sensitive personal information.
      </p>
      {showEmail ? (
        <p className="mt-3 text-sm text-[var(--muted)]">
          You can also email <a className="underline" href={`mailto:${legalConfig.supportEmail}`}>{legalConfig.supportEmail}</a>.
        </p>
      ) : null}
      <div className="mt-8">
        <ContactForm turnstileSiteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || undefined} />
      </div>
    </main>
  );
}
