import { NextResponse } from "next/server";
import { featureFlags } from "../../../../../lib/features/features";
import { quranStore } from "../../../../../lib/reader/quran-store";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ surahNumber: string; ayahNumber: string }> },
) {
  if (!featureFlags.tafsir && !featureFlags.wordByWord) return new NextResponse(null, { status: 404 });
  const { surahNumber: surahValue, ayahNumber: ayahValue } = await params;
  if (!/^\d+$/u.test(surahValue) || !/^\d+$/u.test(ayahValue)) {
    return new NextResponse(null, { status: 404 });
  }

  const studyAyah = await quranStore.getPublicStudyAyah(Number(surahValue), Number(ayahValue), {
    tafsir: featureFlags.tafsir,
    wordByWord: featureFlags.wordByWord,
  });
  if (!studyAyah) return new NextResponse(null, { status: 404 });

  return NextResponse.json(studyAyah, {
    headers: {
      "Cache-Control": "no-store, private",
    },
  });
}