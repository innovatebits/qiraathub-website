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
  // The per-surah Quran data files are read server-side (see lib/quran-store.ts), never served to the public: they are bulk
  // copies of content with source-rights terms, and the app itself reads them through the ASSETS binding, not over HTTP.
  if (request.nextUrl.pathname.startsWith("/_quran-data/")) return new NextResponse(null, { status: 404 });

  const imageSource = request.nextUrl.searchParams.get("url");
  const imageSourceUrl = parseImageSourceUrl(imageSource, request.url);
  const requestsSurahHeaderArtwork =
    request.nextUrl.pathname.startsWith("/surah-headers/") ||
    (request.nextUrl.pathname === "/_next/image" &&
      imageSourceUrl?.origin === request.nextUrl.origin &&
      imageSourceUrl.pathname.startsWith("/surah-headers/"));

  if (
    requestsSurahHeaderArtwork &&
    (!featureFlags.mushafLayout || !featureFlags.surahHeaders)
  ) {
    return new NextResponse(null, { status: 404 });
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/surah-headers/:path*", "/_next/image", "/_quran-data/:path*"],
};
