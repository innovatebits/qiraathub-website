import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getFaqItems, getFaqLink } from "@/lib/site/faq";
import { isFeatureEnabled } from "@/lib/features/features";
import { siteConfig } from "@/lib/site/site-config";
import { getFeatureAvailability } from "@/lib/features/feature-availability";

export const metadata: Metadata = {
  title: "FAQ",
  description: `Answers to common questions about reading, accounts, offline use, sources and data on ${siteConfig.name}.`,
};

export default function FaqPage() {
  if (!isFeatureEnabled("pageFaq")) notFound();
  const features = getFeatureAvailability();
  const items = getFaqItems(features);

  return (
    <main className="mx-auto max-w-3xl px-5 py-12 sm:px-8" id="main-content">
      <h1 className="mt-0 text-4xl font-medium tracking-tight text-[var(--green)]">Frequently asked questions</h1>
      <div className="mt-8 divide-y divide-[var(--line)] border-y border-[var(--line)]">
        {items.map((item) => {
          const link = getFaqLink(item, features);
          return (
            <details className="group py-4" id={item.id} key={item.id}>
              <summary className="cursor-pointer text-base font-medium text-[var(--green)]">{item.question}</summary>
              <p className="mt-3 text-[15px] leading-7 text-[var(--muted)]">{item.answer}</p>
              {link ? (
                <p className="mt-2 text-sm">
                  <Link className="font-medium text-[var(--green)] underline underline-offset-2" href={link.href}>
                    {link.label}
                  </Link>
                </p>
              ) : null}
            </details>
          );
        })}
      </div>
    </main>
  );
}
