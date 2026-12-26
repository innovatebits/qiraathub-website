import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { featureFlags } from "./lib/features/features";
import { logEvent, newRequestId } from "./lib/platform/observability";
import { getPublicSupabaseEnv, isSupabaseConfigured } from "./lib/supabase/env";

function parseImageSourceUrl(source: string | null, requestUrl: string) {
  if (!source) return undefined;

  try {
    return new URL(source, requestUrl);
  } catch {
    return undefined;
  }
}

/** Supabase auth cookies are named sb-<project-ref>-auth-token[.chunk]. */
function hasAuthCookie(request: NextRequest): boolean {
  return request.cookies.getAll().some((cookie) => /^sb-.+-auth-token(\.\d+)?$/u.test(cookie.name));
}

/**
 * Refreshes an expiring Supabase session and writes rotated cookies to the
 * response (Phase 2A). Server components cannot write cookies, so without
 * this an RSC getUser() refresh is silently dropped and SSR/browser auth
 * state diverge. Guests (no auth cookie) and unconfigured deployments skip
 * the network call entirely, and any failure fails open: a refresh problem
 * must never take the public reader down.
 */
async function refreshSession(request: NextRequest, response: NextResponse): Promise<void> {
  if (!isSupabaseConfigured() || !hasAuthCookie(request)) return;

  try {
    const { url, publishableKey } = getPublicSupabaseEnv();
    const supabase = createServerClient(url, publishableKey, {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            request.cookies.set(name, value);
            response.cookies.set(name, value, options);
          });
        },
      },
    });
    // getUser() validates with the Auth server and refreshes when expired;
    // the result is intentionally unused — authorisation stays in pages/actions.
    await supabase.auth.getUser();
  } catch {
    logEvent("warn", "auth.session_refresh_failed", { path: request.nextUrl.pathname });
  }
}

export async function proxy(request: NextRequest) {
  const requestId = request.headers.get("x-request-id") ?? newRequestId();

  // The per-surah Quran data files are read server-side (see lib/reader/quran-store.ts), never served to the public: they are bulk
  // copies of content with source-rights terms, and the app itself reads them through the ASSETS binding, not over HTTP.
  if (request.nextUrl.pathname.startsWith("/_quran-data/")) {
    return new NextResponse(null, { status: 404, headers: { "x-request-id": requestId } });
  }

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
    return new NextResponse(null, { status: 404, headers: { "x-request-id": requestId } });
  }

  const response = NextResponse.next({
    request: { headers: new Headers(request.headers) },
  });
  response.headers.set("x-request-id", requestId);
  await refreshSession(request, response);
  return response;
}

export const config = {
  matcher: [
    /*
     * Page and API routes (session refresh + request ID), excluding static
     * assets and bulk public content files, which the ASSETS binding serves
     * directly. The asset paths below stay explicit so the protections in
     * proxy() keep running for them (mirrored in wrangler run_worker_first).
     */
    "/((?!_next/static|_next/image|favicon.ico|translations/|tafsir/|transliterations/|fonts/|icons/|surah-headers/|_quran-data/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|woff2?|ttf|otf|json|txt|xml|webmanifest|html)$).*)",
    "/surah-headers/:path*",
    "/_next/image",
    "/_quran-data/:path*",
  ],
};
