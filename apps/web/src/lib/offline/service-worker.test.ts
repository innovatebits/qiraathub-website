import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { describe, expect, it, vi } from "vitest";

const serviceWorkerSource = readFileSync(new URL("../../../public/sw.js", import.meta.url), "utf8");

describe("public reader service worker", () => {
  it("keeps serving fresh responses when Cache Storage operations fail", async () => {
    const listeners = new Map<string, (event: unknown) => void>();
    const cache = {
      addAll: vi.fn(),
      match: vi.fn().mockResolvedValue(undefined),
      put: vi.fn().mockRejectedValue(new Error("Storage quota exceeded")),
    };
    const caches = {
      delete: vi.fn(),
      keys: vi.fn().mockResolvedValue([]),
      match: vi.fn().mockResolvedValue(new Response("offline copy")),
      open: vi
        .fn()
        .mockResolvedValueOnce(cache)
        .mockResolvedValueOnce(cache)
        .mockRejectedValueOnce(new Error("Cache Storage unavailable")),
    };
    const fetchedResponses = [
      new Response("fresh page", { headers: { "X-Qiraathub-Cache": "public" } }),
      new Response("fresh asset"),
      new Response("network after cache open failure"),
    ];
    const fetch = vi.fn().mockImplementation(() => Promise.resolve(fetchedResponses.shift()));
    const self = {
      addEventListener: (type: string, listener: (event: unknown) => void) => listeners.set(type, listener),
      clients: { claim: vi.fn() },
      location: { href: "https://example.test/sw.js?offline=true", origin: "https://example.test" },
      skipWaiting: vi.fn(),
    };

    runInNewContext(serviceWorkerSource, { caches, fetch, Promise, Response, self, URL });

    const fetchListener = listeners.get("fetch") as
      | ((event: {
          request: { method: string; mode: string; url: string };
          respondWith: (response: Promise<Response>) => void;
        }) => void)
      | undefined;
    if (!fetchListener) throw new Error("Service worker did not register a fetch listener.");

    const requests = [
      {
        request: { method: "GET", mode: "navigate", url: "https://example.test/surah/2" },
        expectedBody: "fresh page",
      },
      {
        request: { method: "GET", mode: "cors", url: "https://example.test/_next/static/app.js" },
        expectedBody: "fresh asset",
      },
      {
        request: { method: "GET", mode: "cors", url: "https://example.test/_next/static/chunk.js" },
        expectedBody: "network after cache open failure",
      },
    ];

    for (const { request, expectedBody } of requests) {
      let responsePromise: Promise<Response> | undefined;
      fetchListener({
        request,
        respondWith: (response) => {
          responsePromise = response;
        },
      });
      if (!responsePromise) throw new Error("Service worker did not provide a fetch response.");

      expect(await (await responsePromise).text()).toBe(expectedBody);
    }

    expect(cache.put).toHaveBeenCalledTimes(2);
    expect(fetch).toHaveBeenCalledTimes(3);
  });

  it("evicts the oldest entry when the public cache exceeds its size limit", async () => {
    const listeners = new Map<string, (event: unknown) => void>();
    const cachedRequests = Array.from({ length: 257 }, (_, index) => ({
      url: `https://example.test/old-${index}`,
    }));
    const cache = {
      delete: vi.fn().mockResolvedValue(true),
      keys: vi.fn().mockResolvedValue(cachedRequests),
      match: vi.fn().mockResolvedValue(undefined),
      put: vi.fn().mockResolvedValue(undefined),
    };
    const caches = {
      delete: vi.fn(),
      keys: vi.fn().mockResolvedValue([]),
      match: vi.fn(),
      open: vi.fn().mockResolvedValue(cache),
    };
    const fetch = vi.fn().mockResolvedValue(new Response("fresh asset"));
    const self = {
      addEventListener: (type: string, listener: (event: unknown) => void) => listeners.set(type, listener),
      clients: { claim: vi.fn() },
      location: { href: "https://example.test/sw.js?offline=true", origin: "https://example.test" },
      skipWaiting: vi.fn(),
    };

    runInNewContext(serviceWorkerSource, { caches, fetch, Promise, Response, self, URL });

    const fetchListener = listeners.get("fetch") as
      | ((event: {
          request: { method: string; mode: string; url: string };
          respondWith: (response: Promise<Response>) => void;
        }) => void)
      | undefined;
    if (!fetchListener) throw new Error("Service worker did not register a fetch listener.");

    let responsePromise: Promise<Response> | undefined;
    fetchListener({
      request: { method: "GET", mode: "cors", url: "https://example.test/_next/static/app.js" },
      respondWith: (response) => {
        responsePromise = response;
      },
    });
    if (!responsePromise) throw new Error("Service worker did not provide a fetch response.");

    expect(await (await responsePromise).text()).toBe("fresh asset");
    expect(cache.delete).toHaveBeenCalledTimes(1);
    expect(cache.delete).toHaveBeenCalledWith(cachedRequests[0]);
  });

  it("clears existing public cache data and does not intercept requests when offline is disabled", async () => {
    const listeners = new Map<string, (event: unknown) => void>();
    const caches = {
      delete: vi.fn().mockResolvedValue(true),
      keys: vi.fn().mockResolvedValue(["qiraathub-public-v3"]),
      open: vi.fn(),
    };
    const self = {
      addEventListener: (type: string, listener: (event: unknown) => void) => listeners.set(type, listener),
      clients: { claim: vi.fn() },
      location: { href: "https://example.test/sw.js?offline=false", origin: "https://example.test" },
      skipWaiting: vi.fn(),
    };

    runInNewContext(serviceWorkerSource, { caches, Promise, self, URL });

    let installPromise: Promise<void> | undefined;
    (listeners.get("install") as ((event: { waitUntil: (promise: Promise<void>) => void }) => void) | undefined)?.({
      waitUntil: (promise) => (installPromise = promise),
    });
    await installPromise;
    expect(caches.open).not.toHaveBeenCalled();

    let activatePromise: Promise<void> | undefined;
    (listeners.get("activate") as ((event: { waitUntil: (promise: Promise<void>) => void }) => void) | undefined)?.({
      waitUntil: (promise) => (activatePromise = promise),
    });
    await activatePromise;
    expect(caches.delete).toHaveBeenCalledWith("qiraathub-public-v3");

    let responded = false;
    (listeners.get("fetch") as ((event: { request: Request; respondWith: () => void }) => void) | undefined)?.({
      request: new Request("https://example.test/surah/1"),
      respondWith: () => (responded = true),
    });
    expect(responded).toBe(false);
  });

  it("names the cache from the ?v= release version and deletes the previous release cache on activation", async () => {
    const listeners = new Map<string, (event: unknown) => void>();
    const cache = { add: vi.fn().mockResolvedValue(undefined) };
    const caches = {
      delete: vi.fn().mockResolvedValue(true),
      keys: vi
        .fn()
        .mockResolvedValue(["qiraathub-public-v3", "qiraathub-public-0.4.0", "unrelated-cache"]),
      match: vi.fn(),
      open: vi.fn().mockResolvedValue(cache),
    };
    const self = {
      addEventListener: (type: string, listener: (event: unknown) => void) => listeners.set(type, listener),
      clients: { claim: vi.fn().mockResolvedValue(undefined) },
      location: {
        href: "https://example.test/sw.js?offline=true&v=0.4.0",
        origin: "https://example.test",
      },
      skipWaiting: vi.fn().mockResolvedValue(undefined),
    };

    runInNewContext(serviceWorkerSource, { caches, Promise, Response, self, URL });

    let installPromise: Promise<void> | undefined;
    (listeners.get("install") as ((event: { waitUntil: (promise: Promise<void>) => void }) => void) | undefined)?.({
      waitUntil: (promise) => (installPromise = promise),
    });
    await installPromise;
    expect(caches.open).toHaveBeenCalledWith("qiraathub-public-0.4.0");
    expect(cache.add.mock.calls.map(([url]) => url)).toEqual([
      "/offline.html",
      "/icons/icon.svg",
      "/manifest.webmanifest",
      "/quran",
      "/surah/1",
    ]);
    expect(self.skipWaiting).toHaveBeenCalled();

    let activatePromise: Promise<void> | undefined;
    (listeners.get("activate") as ((event: { waitUntil: (promise: Promise<void>) => void }) => void) | undefined)?.({
      waitUntil: (promise) => (activatePromise = promise),
    });
    await activatePromise;
    expect(caches.delete).toHaveBeenCalledTimes(1);
    expect(caches.delete).toHaveBeenCalledWith("qiraathub-public-v3");
    expect(self.clients.claim).toHaveBeenCalled();
  });

  it("still installs when one precache fetch fails (no atomic addAll)", async () => {
    const listeners = new Map<string, (event: unknown) => void>();
    const cache = {
      add: vi.fn().mockImplementation((url: string) =>
        url === "/surah/1" ? Promise.reject(new Error("quota")) : Promise.resolve(undefined),
      ),
    };
    const caches = { delete: vi.fn(), keys: vi.fn().mockResolvedValue([]), match: vi.fn(), open: vi.fn().mockResolvedValue(cache) };
    const self = {
      addEventListener: (type: string, listener: (event: unknown) => void) => listeners.set(type, listener),
      clients: { claim: vi.fn() },
      location: { href: "https://example.test/sw.js?offline=true&v=0.4.0", origin: "https://example.test" },
      skipWaiting: vi.fn().mockResolvedValue(undefined),
    };
    runInNewContext(serviceWorkerSource, { caches, Promise, Response, self, URL });
    let installPromise: Promise<void> | undefined;
    (listeners.get("install") as ((event: { waitUntil: (p: Promise<void>) => void }) => void) | undefined)?.({
      waitUntil: (p) => (installPromise = p),
    });
    await expect(installPromise).resolves.toBeUndefined();
    expect(cache.add).toHaveBeenCalledTimes(5);
    expect(self.skipWaiting).toHaveBeenCalled();
  });

  it("does not store a private/no-store response from the stale-while-revalidate refresh", async () => {
    const listeners = new Map<string, (event: unknown) => void>();
    const cache = {
      delete: vi.fn().mockResolvedValue(true),
      keys: vi.fn().mockResolvedValue([]),
      match: vi.fn().mockResolvedValue(new Response("stale translation")),
      put: vi.fn().mockResolvedValue(undefined),
    };
    const caches = { delete: vi.fn(), keys: vi.fn().mockResolvedValue([]), match: vi.fn(), open: vi.fn().mockResolvedValue(cache) };
    const fetch = vi
      .fn()
      .mockResolvedValue(new Response("private", { headers: { "Cache-Control": "private, no-store" } }));
    const self = {
      addEventListener: (type: string, listener: (event: unknown) => void) => listeners.set(type, listener),
      clients: { claim: vi.fn() },
      location: { href: "https://example.test/sw.js?offline=true", origin: "https://example.test" },
      skipWaiting: vi.fn(),
    };
    runInNewContext(serviceWorkerSource, { caches, fetch, Promise, Response, self, URL });
    let responsePromise: Promise<Response> | undefined;
    let background: Promise<unknown> | undefined;
    (listeners.get("fetch") as ((event: unknown) => void) | undefined)?.({
      request: { method: "GET", mode: "cors", url: "https://example.test/translations/en.json" },
      respondWith: (p: Promise<Response>) => (responsePromise = p),
      waitUntil: (p: Promise<unknown>) => (background = p),
    });
    expect(await (await responsePromise!).text()).toBe("stale translation");
    await background;
    expect(cache.put).not.toHaveBeenCalled();
  });
});
