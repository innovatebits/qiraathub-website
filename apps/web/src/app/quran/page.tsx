import type { Metadata } from "next";
import Link from "next/link";
import { QuranIndex, parseQuranIndexView } from "@/components/quran/QuranIndex";
import { isFeatureEnabled } from "@/lib/features/features";

export const metadata: Metadata = {
  title: "Quran reader",
  description: "Browse the Quran in Arabic, with any currently available companion resources.",
};

export default async function QuranPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string | string[] }>;
}) {
  const { view } = await searchParams;
  return (
    <main className="qx-page" id="main-content">
      <h1 className="qx-heading">The Quran</h1>
      <QuranIndex view={parseQuranIndexView(view)} />
      {isFeatureEnabled("pageAbout") ? (
        <p className="mt-8 text-sm text-[var(--muted)]">
          Text, translation and recitation sources are credited on the{" "}
          <Link className="underline underline-offset-2" href="/about/sources-and-attributions">
            Sources &amp; Attributions
          </Link>{" "}
          page.
        </p>
      ) : null}
    </main>
  );
}
