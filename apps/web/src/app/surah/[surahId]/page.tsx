import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SurahReader } from "@/components/quran/SurahReader";
import { SurahReaderV2 } from "@/components/quran/SurahReaderV2";
import { getSurah, getSurahDetails, getSurahIndex } from "@qiraathub/quran-data/reader";
import { buildSwitcherData } from "@/lib/switcher-data";
import { buildAyahLocations } from "@/lib/ayah-locations";
import { defaultOpenGraph } from "@/lib/seo";
import { getFeatureAvailability } from "@/lib/feature-availability";
import { getSurahGlyphs, glyphFontUrl, glyphPages } from "@/lib/glyph-data";
import { getHizbForAyah } from "@qiraathub/quran-data/hizb";
import { getTransliterationLibrary, getTranslationLibrary } from "@qiraathub/quran-data/translation-library";
import { getTafsirLibrary } from "@qiraathub/quran-data/tafsir-library";
import { getSurahInfo } from "@qiraathub/quran-data/surah-info";
import { getPublicStudyAyah } from "@qiraathub/quran-data/study";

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

  const surahInfo = features.surahDescriptions ? getSurahInfo(surahNumber) : undefined;
  const glyphs = getSurahGlyphs(surahNumber);
  const locations = buildAyahLocations(surahNumber, surah.ayahCount, getHizbForAyah).map((location, index) => {
    // The glyph layout knows the exact page a verse starts on; the page index only approximates it.
    const exact = glyphs?.[index + 1]?.[0]?.page;
    return exact ? { ...location, page: exact } : location;
  });
  // English gloss per word (index 0 = word 1) for each ayah; omitted when word-by-word is off.
  const wordGlosses = features.wordByWord
    ? Object.fromEntries(
        surah.ayahs.flatMap((ayah) => {
          const words = getPublicStudyAyah(surahNumber, ayah.number, { wordByWord: true })?.words;
          return words ? [[ayah.number, words.map((word) => word.gloss)]] : [];
        }),
      )
    : undefined;
  const surahs = getSurahIndex();
  const previousSurah = surahs[surahNumber - 2];
  const nextSurah = surahs[surahNumber];

  return (
    <main id="main-content" className={features.readerV2 ? "mx-auto min-h-[60vh] max-w-[974px] px-5 pb-16 pt-5" : "mx-auto min-h-[60vh] max-w-5xl px-5 pb-16 pt-6 sm:px-8"}>

      {features.readerV2 ? (
        <SurahReaderV2
          details={getSurahDetails(surahNumber)}
          features={features}
          description={surahInfo?.shortText}
          glyphFonts={glyphs ? glyphPages(glyphs).map((page) => ({ page, url: glyphFontUrl(page) })) : undefined}
          glyphs={glyphs ?? undefined}
          locations={locations}
          nextSurah={nextSurah}
          previousSurah={previousSurah}
          surah={surah}
          switcher={buildSwitcherData()}
          transliterationChoices={features.transliteration ? getTransliterationLibrary() : undefined}
          translationChoices={features.translations ? getTranslationLibrary() : undefined}
          tafsirSources={features.verseResources ? getTafsirLibrary() : undefined}
          translatedName={surahInfo?.translatedName}
          wordGlosses={wordGlosses}
        />
      ) : (
        <SurahReader
          features={features}
          nextSurah={nextSurah}
          previousSurah={previousSurah}
          surah={surah}
        />
      )}
    </main>
  );
}