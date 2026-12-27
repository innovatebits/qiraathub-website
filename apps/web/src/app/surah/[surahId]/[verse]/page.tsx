import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getSurahIndex, getSurahSummary } from "@qiraathub/quran-data/catalog";
import { quranStore } from "@/lib/reader/quran-store";
import { VerseActions } from "@/components/quran/VerseActions";
import { QuranText } from "@/components/quran/QuranText";
import { GlyphFontFaces } from "@/components/quran/GlyphFontFaces";
import { getAyahGlyphs, glyphPagesOf } from "@/lib/reader/glyph-data";
import { getFeatureAvailability } from "@/lib/features/feature-availability";
import { breadcrumbJsonLd, defaultOpenGraph, serializeJsonLd, twitterFor } from "@/lib/site/seo";
import { neighbouringVerses, versePath } from "@/lib/reader/verse-nav";

// 6,236 verse pages are rendered on first request and then cached, not at build time.
export const dynamicParams = true;
export function generateStaticParams() {
  return [];
}

type Params = Promise<{ surahId: string; verse: string }>;

function parse(surahId: string, verse: string) {
  if (!/^\d+$/u.test(surahId) || !/^\d+$/u.test(verse)) return null;
  return { surah: Number(surahId), ayah: Number(verse) };
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { surahId, verse } = await params;
  const ref = parse(surahId, verse);
  const surah = ref ? getSurahSummary(ref.surah) : undefined;
  if (!ref || !surah || ref.ayah < 1 || ref.ayah > surah.ayahCount) return { title: "Verse" };
  const title = `${surah.nameTransliteration} ${ref.surah}:${ref.ayah}`;
  const description = `Read ${surah.nameTransliteration}, verse ${ref.ayah}, in Arabic.`;
  return {
    title,
    description,
    alternates: { canonical: versePath(ref) },
    openGraph: { ...defaultOpenGraph, title, description, url: versePath(ref) },
    twitter: twitterFor(title, description),
  };
}

/** A single verse with its translation, neighbours and a link back to its place in the surah. */
export default async function VersePage({ params }: { params: Params }) {
  const features = getFeatureAvailability();
  const { surahId, verse } = await params;
  const ref = parse(surahId, verse);
  if (!ref) notFound();

  const surah = await quranStore.getSurah(ref.surah, { translations: features.translations, transliteration: features.transliteration });
  const ayah = surah?.ayahs.find((item) => item.number === ref.ayah);
  if (!surah || !ayah) notFound();

  const counts = getSurahIndex().map((item) => item.ayahCount);
  const { previous, next } = neighbouringVerses(ref, counts);
  const glyphWords = getAyahGlyphs(ref.surah, ref.ayah);
  const label = `${surah.nameTransliteration} ${ref.surah}:${ref.ayah}`;
  const copyText = [ayah.textUthmani, ayah.translation, label].filter(Boolean).join("\n");

  return (
    <main className="qv" id="main-content">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(
            breadcrumbJsonLd([
              { name: "Home", path: "/" },
              { name: "Quran", path: "/quran" },
              { name: surah.nameTransliteration, path: `/surah/${surah.number}` },
              { name: label, path: versePath(ref) },
            ]),
          ),
        }}
      />
      <nav aria-label="Breadcrumb" className="qv-back qr-backlink">
        <Link href={`/surah/${surah.number}#ayah-${ref.ayah}`}>← {surah.nameTransliteration}, in context</Link>
      </nav>
      <article aria-label={label} className="qv-card">
        <p className="qv-ref">{label}</p>
        <GlyphFontFaces pages={glyphPagesOf([glyphWords])} />
        <QuranText baseRem={2.4} className="qv-arabic" glyphWords={glyphWords} text={ayah.textUthmani} />
        {features.transliteration && ayah.transliteration ? (
          <p className="qv-transliteration" lang="en-Latn">
            {ayah.transliteration}
          </p>
        ) : null}
        {ayah.translation ? <p className="qv-translation">{ayah.translation}</p> : null}
        <VerseActions copyText={copyText} path={versePath(ref)} />
      </article>
      <nav aria-label="Verse navigation" className="qv-nav">
        {previous ? (
          <Link aria-label={`Previous verse, ${previous.surah}:${previous.ayah}`} href={versePath(previous)} rel="prev">
            <span aria-hidden="true">←</span> {previous.surah}:{previous.ayah}
          </Link>
        ) : <span />}
        <Link className="qv-nav__info" href={`/surah/${surah.number}/info`}>Surah info</Link>
        {next ? (
          <Link aria-label={`Next verse, ${next.surah}:${next.ayah}`} href={versePath(next)} rel="next">
            {next.surah}:{next.ayah} <span aria-hidden="true">→</span>
          </Link>
        ) : <span />}
      </nav>
    </main>
  );
}
