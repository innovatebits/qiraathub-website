const CACHE_NAME = "qiraathub-public-v3";
const MAX_CACHE_ENTRIES = 256;
const OFFLINE_ENABLED = new URL(self.location.href).searchParams.get("offline") === "true";
const PRECACHE_URLS = [
  "/offline.html",
  "/icons/icon.svg",
  "/manifest.webmanifest",
  "/quran",
  "/surah/1",
];

// The cached offline page can be missing if the browser cleared this cache. Never answer a navigation with nothing:
// fall back to a minimal built-in page so the reader sees the same message instead of a browser error.
async function offlineResponse() {
  const cached = await caches.match("/offline.html");
  if (cached) return cached;
  return new Response(
    '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Offline</title><main><h1>You’re offline right now.</h1><p>Reconnect to continue.</p><a href="/">Try again</a></main></html>',
    { status: 503, headers: { "Content-Type": "text/html; charset=utf-8" } },
  );
}

function isPublicReaderPath(pathname) {
  const normalizedPath = pathname.replace(/\/$/u, "");
  return normalizedPath === "/quran" || /^\/surah\/\d+$/u.test(normalizedPath);
}

function canCachePublicReaderResponse(response) {
  const cacheControl = response.headers.get("Cache-Control") ?? "";
  return (
    response.ok &&
    response.headers.get("X-Qiraathub-Cache") === "public" &&
    !/private|no-store/i.test(cacheControl) &&
    !response.headers.has("Set-Cookie")
  );
}

async function putInBoundedCache(cache, request, response) {
  await cache.put(request, response.clone());
  const cachedRequests = await cache.keys();
  const excessCount = cachedRequests.length - MAX_CACHE_ENTRIES;
  if (excessCount > 0) {
    await Promise.all(cachedRequests.slice(0, excessCount).map((cachedRequest) => cache.delete(cachedRequest)));
  }
}

async function fetchAndCachePublicPage(request) {
  const response = await fetch(request);
  if (canCachePublicReaderResponse(response)) {
    try {
      const cache = await caches.open(CACHE_NAME);
      await putInBoundedCache(cache, request, response);
    } catch {
      return response;
    }
  }
  return response;
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    (OFFLINE_ENABLED ? caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_URLS)) : Promise.resolve())
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter(
              (key) =>
                ((key.startsWith("qiraathub-") || key.startsWith("muslim-ayat-")) &&
                  key !== CACHE_NAME) ||
                (!OFFLINE_ENABLED && key === CACHE_NAME),
            )
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  if (!OFFLINE_ENABLED) return;

  const request = event.request;
  const url = new URL(request.url);

  if (request.method !== "GET" || url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    if (isPublicReaderPath(url.pathname)) {
      event.respondWith(
        fetchAndCachePublicPage(request).catch(async () => {
          return (await caches.match(request)) ?? (await offlineResponse());
        }),
      );
    } else {
      event.respondWith(fetch(request).catch(() => offlineResponse()));
    }
    return;
  }

  const isPublicStaticAsset =
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/quran-data/") ||
    url.pathname.startsWith("/icons/") ||
    url.pathname === "/manifest.webmanifest";
  const isPublicReaderData = isPublicReaderPath(url.pathname);

  if (!isPublicStaticAsset && !isPublicReaderData) return;

  event.respondWith((async () => {
    let cache;
    try {
      cache = await caches.open(CACHE_NAME);
      const cachedResponse = await cache.match(request);
      if (cachedResponse) return cachedResponse;
    } catch {
      return fetch(request);
    }

    const response = await fetch(request);
    const cacheControl = response.headers.get("Cache-Control") ?? "";
    if (
      isPublicStaticAsset &&
      response.ok &&
      !/private|no-store/i.test(cacheControl) &&
      !response.headers.has("Set-Cookie")
    ) {
      try {
        await putInBoundedCache(cache, request, response);
      } catch {
        return response;
      }
    } else if (isPublicReaderData && canCachePublicReaderResponse(response)) {
      try {
        await putInBoundedCache(cache, request, response);
      } catch {
        return response;
      }
    }
    return response;
  })());
});