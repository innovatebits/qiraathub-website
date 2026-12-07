import { expect, test, type Page } from "@playwright/test";

/**
 * Browser-level offline behavior of the public-content service worker (issue #11, docs/OFFLINE_AND_SYNC.md).
 * Offline is simulated with the browser context's offline switch. These tests do not cover real network loss,
 * storage eviction or browsers other than Chromium.
 */
const CACHE_NAME = "qiraathub-public-v3";

async function waitForControlledWorker(page: Page) {
  // The worker registers asynchronously after the page loads, so poll until it is active, controls this page
  // and has finished precaching (the cache exists only after install completes).
  await expect
    .poll(
      () =>
        page.evaluate(async (cacheName) => {
          const registration = await navigator.serviceWorker.getRegistration();
          return (
            Boolean(registration?.active) &&
            Boolean(navigator.serviceWorker.controller) &&
            (await caches.keys()).includes(cacheName)
          );
        }, CACHE_NAME),
      { timeout: 20_000, message: "service worker did not take control and precache" },
    )
    .toBe(true);
}

async function cachedPaths(page: Page): Promise<string[]> {
  return page.evaluate(async () => {
    const paths: string[] = [];
    for (const name of await caches.keys()) {
      const cache = await caches.open(name);
      for (const request of await cache.keys()) {
        const url = new URL(request.url);
        paths.push(url.pathname + url.search);
      }
    }
    return paths;
  });
}

async function startControlled(page: Page) {
  await page.goto("/");
  await waitForControlledWorker(page);
}

test("installs the worker and precaches only the public shell", async ({ page }) => {
  await startControlled(page);

  expect(await page.evaluate(() => caches.keys())).toEqual([CACHE_NAME]);
  const paths = await cachedPaths(page);
  for (const expected of ["/offline.html", "/icons/icon.svg", "/manifest.webmanifest", "/quran", "/surah/1"]) {
    expect(paths).toContain(expected);
  }
});

test("serves a surah that was read online, and the Quran index, while offline", async ({ page, context }) => {
  await startControlled(page);
  await page.goto("/surah/2");
  await expect(page.getByRole("heading", { name: "Al-Baqarah" })).toBeVisible();
  expect(await cachedPaths(page)).toContain("/surah/2");

  await context.setOffline(true);

  await page.goto("/surah/2");
  await expect(page.getByRole("heading", { name: "Al-Baqarah" })).toBeVisible();
  await page.goto("/quran");
  await expect(page.getByRole("heading", { name: "The Quran" })).toBeVisible();
});

test("shows the offline page, not a broken reader, for a surah that was never read", async ({ page, context }) => {
  await startControlled(page);
  expect(await cachedPaths(page)).not.toContain("/surah/3");

  await context.setOffline(true);
  await page.goto("/surah/3");

  await expect(page.getByRole("heading", { name: /offline right now/u })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Al-Imran" })).toHaveCount(0);
});

test("never stores account, sign-in, API or auth responses", async ({ page, context }) => {
  await startControlled(page);
  await page.goto("/sign-in");
  await page.goto("/account");
  await page.evaluate(() => fetch("/api/offline-availability").then((response) => response.status));
  await page.evaluate(() => fetch("/account/export").then((response) => response.status));

  const paths = await cachedPaths(page);
  for (const privatePrefix of ["/sign-in", "/account", "/api", "/auth"]) {
    expect(paths.filter((path) => path.startsWith(privatePrefix))).toEqual([]);
  }

  await context.setOffline(true);
  await page.goto("/account");
  await expect(page.getByRole("heading", { name: /offline right now/u })).toBeVisible();
});

test("recovers from the offline page once the connection returns", async ({ page, context }) => {
  await startControlled(page);
  await context.setOffline(true);
  await page.goto("/surah/3");
  await expect(page.getByRole("heading", { name: /offline right now/u })).toBeVisible();

  await context.setOffline(false);
  await page.getByRole("link", { name: "Try again" }).click();

  await expect(page).toHaveURL(/\/$/u);
  await expect(page.getByRole("heading", { name: "Read the Quran. Learn at your own pace." })).toBeVisible();
});

test("removes obsolete app caches on activation and leaves unrelated caches alone", async ({ page }) => {
  await startControlled(page);
  await page.evaluate(async () => {
    await (await caches.open("qiraathub-public-v1")).put("/obsolete", new Response("old"));
    await (await caches.open("unrelated-cache")).put("/keep", new Response("keep"));
    const registration = await navigator.serviceWorker.getRegistration();
    await registration?.unregister();
  });

  await page.reload();
  await waitForControlledWorker(page);

  const names = await page.evaluate(() => caches.keys());
  expect(names).toContain(CACHE_NAME);
  expect(names).toContain("unrelated-cache");
  expect(names).not.toContain("qiraathub-public-v1");
});

test("keeps reading when the Supabase endpoint is unreachable", async ({ page }) => {
  const pageErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));

  await page.goto("/surah/1");
  await expect(page.getByRole("heading", { name: "Al-Fātiĥah" })).toBeVisible();
  await expect(page.locator(".surah-reader__arabic").first()).not.toBeEmpty();
  await page.goto("/surah/2");
  await expect(page.getByRole("heading", { name: "Al-Baqarah" })).toBeVisible();

  expect(pageErrors).toEqual([]);
});
