import { NextResponse } from "next/server";
import {
  getPublicVerseResource,
  isVerseResourceKind,
  type PublicVerseResource,
} from "@qiraathub/quran-data/verse-resources";
import { featureFlags } from "../../../../../../lib/features/features";
import { quranStore } from "../../../../../../lib/reader/quran-store";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ surahNumber: string; ayahNumber: string; kind: string }> },
) {
  if (!featureFlags.verseResources) return new NextResponse(null, { status: 404 });
  const { surahNumber, ayahNumber, kind } = await params;
  if (!/^\d+$/u.test(surahNumber) || !/^\d+$/u.test(ayahNumber) || !isVerseResourceKind(kind)) {
    return new NextResponse(null, { status: 404 });
  }

  const surah = Number(surahNumber);
  const ayah = Number(ayahNumber);
  const resource = getPublicVerseResource(kind, surah, ayah);
  if (!resource) return new NextResponse(null, { status: 404 });

  let result: PublicVerseResource = resource;
  if (kind === "tafsir" && featureFlags.tafsir) {
    // The Abridged Explanation shipped before this feature; keep it as the first tafsir.
    const study = await quranStore.getPublicStudyAyah(surah, ayah, { tafsir: true, wordByWord: false });
    if (study?.tafsir) {
      result = {
        ...resource,
        available: true,
        entries: [
          {
            sourceName: "Abridged Explanation of the Quran",
            sourceUrl: study.sources.tafsir.url,
            body: study.tafsir,
          },
          ...resource.entries,
        ],
      };
    }
  }

  return NextResponse.json(result, { headers: { "Cache-Control": "no-store, private" } });
}
