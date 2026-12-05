import { isSurahHeaderArtworkClearedForDisplay } from "@qiraathub/quran-data/rights";
import { NextResponse, type NextRequest } from "next/server";
import { featureFlags } from "./lib/features";

function parseImageSourceUrl(source: string | null, requestUrl: string) {
  if (!source) return undefined;

  try {
    return new URL(source, requestUrl);
  } catch {
    return undefined;
  }
}

export function proxy(request: NextRequest) {
  const imageSource = request.nextUrl.searchParams.get("url");
  const imageSourceUrl = parseImageSourceUrl(imageSource, request.url);
  const requestsSurahHeaderArtwork =
    request.nextUrl.pathname.startsWith("/surah-headers/") ||
    (request.nextUrl.pathname === "/_next/image" &&
      imageSourceUrl?.origin === request.nextUrl.origin &&
      imageSourceUrl.pathname.startsWith("/surah-headers/"));

  if (
    requestsSurahHeaderArtwork &&
    (!featureFlags.mushafLayout ||
      !featureFlags.surahHeaders ||
      !isSurahHeaderArtworkClearedForDisplay())
  ) {
    return new NextResponse(null, { status: 404 });
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/surah-headers/:path*", "/_next/image"],
};
