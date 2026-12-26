import { NextResponse } from "next/server";
import { getSurahIndex } from "@qiraathub/quran-data/catalog";
import { getFeatureAvailability } from "../../../lib/features/feature-availability";
import { featureFlags } from "../../../lib/features/features";
import { quranStore } from "../../../lib/reader/quran-store";
import { getAyahGlyphs } from "../../../lib/reader/glyph-data";
import { matchSurahs } from "../../../lib/reader/surah-search";

export const dynamic = "force-dynamic";

export const SEARCH_API_LIMIT = 8;
export const SEARCH_API_MAX_QUERY_LENGTH = 100;

/** Quick results for the header search dialog: matching surahs first, then ayahs. The full page is `/search`. */
export async function GET(request: Request) {
  if (!featureFlags.search) return new NextResponse(null, { status: 404 });

  const query = new URL(request.url).searchParams.get("q")?.trim() ?? "";
  if (!query) return NextResponse.json({ results: [], surahs: [] }, { headers: { "Cache-Control": "no-store" } });
  if (query.length > SEARCH_API_MAX_QUERY_LENGTH) {
    return NextResponse.json({ error: "Query too long." }, { status: 400 });
  }

  const features = getFeatureAvailability();
  const results = await quranStore.searchQuran(query, SEARCH_API_LIMIT, {
    translations: features.translations,
    transliteration: features.transliteration,
  });
  const surahs = matchSurahs(query, getSurahIndex());
  const withGlyphs = results.map((hit) => {
    const glyphWords = getAyahGlyphs(hit.surahNumber, hit.ayahNumber);
    return glyphWords ? { ...hit, glyphWords } : hit;
  });
  return NextResponse.json({ results: withGlyphs, surahs }, { headers: { "Cache-Control": "no-store" } });
}
