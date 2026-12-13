import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ContentSources } from "@/components/quran/ContentSources";
import { SurahReader } from "@/components/quran/SurahReader";
import { SurahReaderV2 } from "@/components/quran/SurahReaderV2";
import { getSurah, getSurahDetails, getSurahIndex } from "@qiraathub/quran-data/reader";
import { defaultOpenGraph } from "@/lib/seo";
import { getFeatureAvailability } from "@/lib/feature-availability";

export const dynamic = "force-static";

export async function generateMetadata({ params }: { params: Promise<{ surahId: string }> }): Promise<Metadata> {
  const { surahId } = await params;
  const surah = /^\d+$/u.test(surahId) ? getSurah(Number(surahId)) : undefined;
  if (!surah) {
    return {
      title: "Surah reader",
      description: "Read Quran ayahs in Arabic with any currently available companion resources.",
    };
  }
  const title = `${surah.nameTransliteration} (${surah.nameArabic}) · Surah ${surah.number}`;
  const description = `Read Surah ${surah.nameTransliteration}, ${surah.ayahCount} ayahs, in Arabic.`;
  return {
    title,
    description,
    alternates: { canonical: `/surah/${surah.number}` },
    openGraph: { ...defaultOpenGraph, title, description, url: `/surah/${surah.number}` },
  };
}

export function generateStaticParams() {
  return getSurahIndex().map((surah) => ({ surahId: String(surah.number) }));
}

export default async function SurahPage({ params }: { params: Promise<{ surahId: string }> }) {
  const { surahId } = await params;
  if (!/^\d+$/.test(surahId)) notFound();

  const surahNumber = Number(surahId);
  const features = getFeatureAvailability();
  const surah = getSurah(surahNumber, {
    translations: features.translations,
    transliteration: features.transliteration,
  });
  if (!surah) notFound();

  const surahs = getSurahIndex();
  const previousSurah = surahs[surahNumber - 2];
  const nextSurah = surahs[surahNumber];

  return (
    <main id="main-content" className={features.readerV2 ? "mx-auto min-h-[60vh] max-w-[974px] px-5 pb-16 pt-5" : "mx-auto min-h-[60vh] max-w-5xl px-5 pb-16 pt-6 sm:px-8"}>

      {features.readerV2 ? (
        <SurahReaderV2
          details={getSurahDetails(surahNumber)}
          features={features}
          nextSurah={nextSurah}
          previousSurah={previousSurah}
          surah={surah}
        />
      ) : (
        <SurahReader
          features={features}
          nextSurah={nextSurah}
          previousSurah={previousSurah}
          surah={surah}
        />
      )}

      <div className="mt-10">
        <ContentSources />
      </div>
    </main>
  );
}