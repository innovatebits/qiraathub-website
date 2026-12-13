import { NextResponse } from "next/server";
import { getSurahIndex, searchQuran } from "@qiraathub/quran-data/reader";
import { getFeatureAvailability } from "../../../lib/feature-availability";
import { featureFlags } from "../../../lib/features";
import { matchSurahs } from "../../../lib/surah-search";

export const dynamic = "force-dynamic";

export const SEARCH_API_LIMIT = 8;
export const SEARCH_API_MAX_QUERY_LENGTH = 100;

/** Quick results for the header search dialog: matching surahs first, then ayahs. The full page is `/search`. */
export function GET(request: Request) {
  if (!featureFlags.search) return new NextResponse(null, { status: 404 });

  const query = new URL(request.url).searchParams.get("q")?.trim() ?? "";
  if (!query) return NextResponse.json({ results: [], surahs: [] }, { headers: { "Cache-Control": "no-store" } });
  if (query.length > SEARCH_API_MAX_QUERY_LENGTH) {
    return NextResponse.json({ error: "Query too long." }, { status: 400 });
  }

  const features = getFeatureAvailability();
  const results = searchQuran(query, SEARCH_API_LIMIT, {
    translations: features.translations,
    transliteration: features.transliteration,
  });
  const surahs = matchSurahs(query, getSurahIndex());
  return NextResponse.json({ results, surahs }, { headers: { "Cache-Control": "no-store" } });
}
