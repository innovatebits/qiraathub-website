import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getSurahDetails, getSurahSummary } from "@qiraathub/quran-data/catalog";
import { buildMushafPage, isValidMushafPage, loadDevLayout, MUSHAF_PAGE_COUNT } from "@/lib/dev-mushaf";
import { featureFlags } from "@/lib/features";

// Reads git-ignored, rights-unconfirmed QUL data, so it is rendered per request and never in production.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Reading view",
  robots: { index: false, follow: false },
};

export default async function MushafPage({ params }: { params: Promise<{ page: string }> }) {
  const { page } = await params;
  const pageNumber = /^\d+$/u.test(page) ? Number(page) : 0;
  const layout = featureFlags.readerV2 && isValidMushafPage(pageNumber) ? loadDevLayout() : null;
  const mushafPage = layout ? buildMushafPage(layout, pageNumber) : null;
  if (!mushafPage) notFound();

  const surahsOnPage = [
    ...new Set(
      mushafPage.lines.flatMap((line) =>
        line.kind === "surah_name" ? [line.surah] : line.kind === "ayah" ? line.words.map((word) => word.surah) : [],
      ),
    ),
  ];
  const surahLabel = surahsOnPage
    .map((number) => getSurahSummary(number)?.nameTransliteration)
    .filter(Boolean)
    .join(" · ");
  const fontFamily = `qpc-p${pageNumber}`;

  return (
    <main className="mushaf-view" id="main-content">
      <style>{`@font-face{font-family:"${fontFamily}";src:url("/api/dev/qpc-font/${pageNumber}") format("woff2");font-display:block}`}</style>
      <header className="mushaf-view__bar">
        <span className="mushaf-view__title">{surahLabel}</span>
        <span className="mushaf-view__page">Page {pageNumber}</span>
      </header>
      <article aria-label={`Mushaf page ${pageNumber}`} className="reading-sheet" data-page={pageNumber} style={{ "--mushaf-font": `"${fontFamily}"` } as React.CSSProperties}>
        {mushafPage.lines.map((line, index) => {
          if (line.kind === "surah_name") {
            const surah = getSurahSummary(line.surah);
            return (
              <h2 className="mushaf-line mushaf-line--surah" key={index}>
                <Link href={`/surah/${line.surah}`}>
                  {line.surah}. {surah?.nameTransliteration} <span lang="ar">{surah?.nameArabic}</span>
                </Link>
              </h2>
            );
          }
          if (line.kind === "basmallah") {
            // The basmallah is the same text for every surah that carries it; take it from the corpus.
            const text = getSurahDetails(2)?.bismillahText ?? "";
            return (
              <p className="mushaf-line mushaf-line--basmallah" key={index} lang="ar" dir="rtl">
                {text}
              </p>
            );
          }
          return (
            <p
              className={line.centered ? "mushaf-line mushaf-line--centered" : "mushaf-line"}
              dir="rtl"
              key={index}
              lang="ar"
            >
              <span className="sr-only">{line.words.map((word) => word.text).join(" ")}</span>
              <span aria-hidden="true" className="mushaf-line__glyphs">
                {line.words.map((word) => (
                  <span data-verse={`${word.surah}:${word.ayah}`} key={word.id}>
                    {word.glyph}
                  </span>
                ))}
              </span>
            </p>
          );
        })}
      </article>
      <nav aria-label="Page navigation" className="mushaf-view__nav">
        {pageNumber < MUSHAF_PAGE_COUNT ? <Link href={`/mushaf/${pageNumber + 1}`}>← Next page</Link> : <span />}
        {pageNumber > 1 ? <Link href={`/mushaf/${pageNumber - 1}`}>Previous page →</Link> : <span />}
      </nav>
    </main>
  );
}
