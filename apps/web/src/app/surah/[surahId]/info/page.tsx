import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getSurahDetails, getSurahIndex, getSurahSummary } from "@qiraathub/quran-data/catalog";
import { getFeatureAvailability } from "@/lib/feature-availability";
import { defaultOpenGraph, twitterFor } from "@/lib/seo";

export const dynamic = "force-static";

const PLACE_LABEL = { makkah: "Makkah", madinah: "Madinah" } as const;

export async function generateMetadata({ params }: { params: Promise<{ surahId: string }> }): Promise<Metadata> {
  const { surahId } = await params;
  const surah = /^\d+$/u.test(surahId) ? getSurahSummary(Number(surahId)) : undefined;
  if (!surah) return { title: "Surah info" };
  const title = `${surah.nameTransliteration} (${surah.nameArabic}) · Surah info`;
  const description = `Facts about Surah ${surah.nameTransliteration}: revelation place and order, ayah count and starting juz.`;
  return {
    title,
    description,
    alternates: { canonical: `/surah/${surah.number}/info` },
    openGraph: { ...defaultOpenGraph, title, description, url: `/surah/${surah.number}/info` },
    twitter: twitterFor(title, description),
  };
}

export function generateStaticParams() {
  return getSurahIndex().map((surah) => ({ surahId: String(surah.number) }));
}

/** Factual surah details from the corpus metadata. Descriptive copy needs editorial review first. */
export default async function SurahInfoPage({ params }: { params: Promise<{ surahId: string }> }) {
  const { surahId } = await params;
  if (!getFeatureAvailability().readerV2 || !/^\d+$/u.test(surahId)) notFound();

  const surah = getSurahSummary(Number(surahId));
  const details = getSurahDetails(Number(surahId));
  if (!surah || !details) notFound();

  const facts: [string, string][] = [
    ["Surah number", String(surah.number)],
    ["Revealed in", PLACE_LABEL[details.revelationPlace]],
    ["Revelation order", String(details.revelationOrder)],
    ["Ayahs", String(surah.ayahCount)],
  ];
  if (details.startJuz) facts.push(["Starts in juz", String(details.startJuz)]);
  facts.push(["Opens with bismillah", details.bismillahPre ? "Yes, as a separate heading" : "No"]);

  return (
    <main className="mx-auto min-h-[60vh] max-w-[974px] px-5 pb-16 pt-5" id="main-content">
      <nav aria-label="Breadcrumb" className="qr-info__back">
        <Link href={`/surah/${surah.number}`}>← Back to {surah.nameTransliteration}</Link>
      </nav>
      <section aria-labelledby="surah-info-title" className="qr-surah-card qr-info">
        <div className="qr-surah-card__main">
          <h1 className="qr-surah-card__title" id="surah-info-title">
            {surah.number}. {surah.nameTransliteration} · Info
          </h1>
          <p className="arabic qr-surah-card__arabic" dir="rtl" lang="ar">
            {surah.nameArabic}
          </p>
        </div>
        <dl className="qr-info__facts">
          {facts.map(([label, value]) => (
            <div className="qr-info__row" key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </section>
    </main>
  );
}
