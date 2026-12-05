import { expect, test } from "@playwright/test";

test("home page leads with guest Quran reading", async ({ page }) => {
  await page.goto("/");

  await expect(page).toHaveTitle(/Qiraat Hub/);
  await expect(page.locator('meta[name="description"]')).toHaveAttribute(
    "content",
    "Read the Quran in Arabic without an account. Browse by Surah or Juz.",
  );
  await expect(page.locator('meta[property="og:description"]')).toHaveAttribute(
    "content",
    "Read the Quran in Arabic without an account. Browse by Surah or Juz.",
  );
  const canonicalHref = await page.locator('link[rel="canonical"]').getAttribute("href");
  expect(canonicalHref).not.toBeNull();
  expect(new URL(canonicalHref ?? "", page.url()).pathname).toBe("/");
  await expect(page.getByRole("heading", { name: "Read the Quran. Learn at your own pace." })).toBeVisible();
  await expect(page.getByText("No account required. Start reading immediately.")).toBeVisible();
  await expect(page.getByRole("link", { name: "Read the Quran" })).toHaveAttribute("href", "/quran");
  await expect(page.getByRole("heading", { name: "Choose a Surah" })).toBeVisible();
  await expect(page.locator('a[href="/surah/1"]')).toBeVisible();
  await expect(page.getByRole("link", { name: "Surah 1: Al-Fātiĥah 7 ayahs" })).toBeVisible();
  await expect(page.getByRole("link", { name: "All 114 surahs" })).toHaveAttribute("href", "/quran");
  await expect(page.getByRole("link", { name: "Explore the 30 Juz" })).toHaveAttribute("href", "/juz");
  await expect(page.getByRole("heading", { name: "Explore the Quran" })).toBeVisible();

  await page.getByRole("link", { name: "Read the Quran" }).click();
  await expect(page).toHaveURL(/\/quran$/);
  await expect(page.getByRole("heading", { name: "The Quran" })).toBeVisible();

  await page.goto("/");
  await page.locator('a[href="/surah/1"]').click();
  await expect(page).toHaveURL(/\/surah\/1$/);
  await expect(page.getByRole("heading", { name: "Al-Fātiĥah" })).toBeVisible();

  await page.goto("/");
  await page.getByRole("link", { name: "Explore the 30 Juz" }).click();
  await expect(page).toHaveURL(/\/juz$/);
});

test("home page keeps optional sections hidden until their flags and dependencies are approved", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByRole("link", { name: "Start learning" })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Learn at your own pace", exact: true })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Arabic first. Meaning alongside." })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Continue reading" })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Read first. Add only what is ready." })).toHaveCount(0);
});

test("home page reflows at narrow mobile width and keeps keyboard focus visible", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");

  await expect(page.getByRole("heading", { name: "Read the Quran. Learn at your own pace." })).toBeVisible();
  const stackedIndex = await page.evaluate(() => {
    const copy = document.querySelector(".home-hero__copy")?.getBoundingClientRect();
    const index = document.querySelector(".home-hero__index")?.getBoundingClientRect();
    return { copyBottom: copy?.bottom ?? 0, indexTop: index?.top ?? 0 };
  });
  expect(stackedIndex.indexTop).toBeGreaterThanOrEqual(stackedIndex.copyBottom);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior)).toBe("auto");

  await page.keyboard.press("Tab");
  const focusState = await page.evaluate(() => ({
    href: document.activeElement?.getAttribute("href"),
    outlineStyle: document.activeElement ? getComputedStyle(document.activeElement).outlineStyle : "none",
  }));
  expect(focusState.href).toBe("#main-content");
  expect(focusState.outlineStyle).not.toBe("none");
});

test("home page hides recitation until its flag and rights are cleared", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("region", { name: "Ayah recitation" })).toHaveCount(0);
  await expect(page.getByText("Recitation is not available right now.")).toHaveCount(0);
});

test("PWA manifest exposes the required install icons", async ({ page }) => {
  await page.goto("/");
  const response = await page.request.get("/manifest.webmanifest");
  expect(response.ok()).toBe(true);
  const manifest = await response.json();
  expect(manifest.icons).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }),
      expect.objectContaining({ src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" }),
      expect.objectContaining({
        src: "/icons/icon-512-maskable.png",
        sizes: "512x512",
        purpose: "maskable",
      }),
    ]),
  );

  const dimensions = await page.evaluate(async () => {
    return Promise.all(["/icons/icon-192.png", "/icons/icon-512.png", "/icons/icon-512-maskable.png"].map(async (src) => {
      const image = new Image();
      image.src = src;
      await image.decode();
      return { src, width: image.naturalWidth, height: image.naturalHeight };
    }));
  });
  expect(dimensions).toEqual([
    { src: "/icons/icon-192.png", width: 192, height: 192 },
    { src: "/icons/icon-512.png", width: 512, height: 512 },
    { src: "/icons/icon-512-maskable.png", width: 512, height: 512 },
  ]);
});

test("reader remains navigable at mobile width with visible keyboard focus", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/surah/2");

  await expect(page.getByRole("heading", { name: "Al-Baqarah" })).toBeVisible();
  await expect(page.getByLabel("Jump to ayah")).toBeVisible();
  await expect(page.getByLabel("Reciter")).toHaveCount(0);
  await expect(page.locator(".surah-reader__arabic").first()).not.toBeEmpty();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

  await page.keyboard.press("Tab");
  const focusedOutline = await page.evaluate(() => {
    const activeElement = document.activeElement;
    return activeElement ? getComputedStyle(activeElement).outlineStyle : "none";
  });
  expect(focusedOutline).not.toBe("none");
});

test("reader lists surahs and guides users to future resources", async ({ page }) => {
  await page.goto("/quran");

  await expect(page.getByRole("heading", { name: "The Quran" })).toBeVisible();
  await expect(page.locator('a[href="/surah/1"]')).toBeVisible();
  await expect(page.getByRole("heading", { name: "Study resources and future additions" })).toBeVisible();
  await page.getByText("Content editions and sources", { exact: true }).click();
  const sourceLinks = page.getByRole("link", { name: "View source catalogue" });
  await expect(sourceLinks).toHaveCount(1);
  const quranSource = sourceLinks.first().locator("xpath=..");
  await expect(quranSource).toContainText("QUL Uthmani Simple");
  await expect(quranSource).not.toContainText(/rights review|unreviewed|unknown/iu);
});

test("surah reader keeps Arabic available while unapproved companions stay hidden", async ({ page }) => {
  await page.goto("/surah/1");

  await expect(page.getByRole("heading", { name: "Al-Fātiĥah" })).toBeVisible();
  await expect(page.locator(".surah-reader__arabic").first()).not.toBeEmpty();
  await expect(page.getByText("In the name of Allāh, the Entirely Merciful, the Especially Merciful.")).toHaveCount(0);
  await expect(page.getByText("Bismil laahir Rahmaanir Raheem")).toHaveCount(0);
  await expect(page.getByLabel("Jump to ayah")).toBeVisible();
});

test("account routes keep signed-out personal data private", async ({ page }) => {
  await page.goto("/account");

  await expect(page.getByRole("heading", { name: "Your account" })).toBeVisible();
  const bookmarksResponse = await page.goto("/bookmarks");
  expect(bookmarksResponse?.status()).toBe(404);
  await page.goto("/sign-in");
  await expect(page.getByRole("button", { name: /^Continue with / })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Email and password" })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Email one-time code" })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Email magic link" })).toHaveCount(0);
  await expect(page.getByText(/Sign-in is not available right now|All sign-in methods are disabled/)).toBeVisible();
});

test("blocks direct Surah-header requests while their rights are unknown", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      "qiraathub-reader-preferences-v1",
      JSON.stringify({
        readingMode: "mushaf",
        translationId: "saheeh-international",
        showTransliteration: true,
        arabicFontSize: "comfortable",
      }),
    );
  });
  await page.goto("/surah/2");

  await expect(page.getByRole("heading", { name: "Al-Baqarah" })).toBeVisible();
  await expect(page.locator('img[src="/surah-headers/surah-002.svg"]')).toHaveCount(0);
  const response = await page.request.get("/surah-headers/surah-002.svg");
  expect(response.status()).toBe(404);
});

test("does not expose recitation controls while audio rights are unknown", async ({ page }) => {
  await page.goto("/surah/2");
  await expect(page.getByRole("region", { name: "Ayah recitation" })).toHaveCount(0);
  await expect(page.getByLabel("Reciter")).toHaveCount(0);
  await expect(page.locator("audio")).toHaveCount(0);
});

test("keeps rights-unknown study text out of the reader and study API", async ({ page }) => {
  await page.goto("/surah/2");
  await expect(page.getByRole("button", { name: /Tafsir and word-by-word study/ })).toHaveCount(0);
  const response = await page.request.get("/api/study/2/181");
  expect(response.status()).toBe(404);
});

test("keeps search hidden until its feature flag is enabled", async ({ page }) => {
  const response = await page.goto("/search?q=Bismil%20laahir");
  expect(response?.status()).toBe(404);
});

test("cookie notice does not claim offline caching is enabled", async ({ page }) => {
  await page.goto("/cookies");
  await expect(page.getByText(/Offline page caching: currently disabled/)).toBeVisible();
});

test("hides optional reader settings while preserving guest Arabic reading", async ({ page }) => {
  await page.goto("/settings");
  await expect(page.getByRole("heading", { name: "Reading preferences" })).toHaveCount(0);
  await expect(page.getByLabel("Mushaf-style page")).toHaveCount(0);
  await expect(page.getByLabel("Show English transliteration")).toHaveCount(0);
  await expect(page.getByLabel("Translation", { exact: true })).toHaveCount(0);

  await page.goto("/surah/1");
  await expect(page.locator('[data-reading-mode="continuous"]')).toBeVisible();
  await expect(page.locator('img[src*="/surah-headers/"]')).toHaveCount(0);
  await expect(page.locator(".surah-reader__arabic").first()).not.toBeEmpty();
  await expect(page.getByText("Bismil laahir Rahmaanir Raheem")).toHaveCount(0);
  await expect(
    page.getByText("In the name of Allāh, the Entirely Merciful, the Especially Merciful."),
  ).toHaveCount(0);
});

test("guest Arabic reading remains available while offline and personal features are disabled", async ({ page }) => {
  await page.goto("/surah/1");
  await expect(page.getByRole("heading", { name: "Al-Fātiĥah" })).toBeVisible();
  await expect(page.locator(".surah-reader__arabic").first()).not.toBeEmpty();
  await expect(page.getByRole("button", { name: "Save bookmark" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /study/ })).toHaveCount(0);
  const publicStudyResponse = await page.request.get("/api/study/2/181");
  expect(publicStudyResponse.status()).toBe(404);
  const hasAppWorker = await page.evaluate(async () =>
    (await navigator.serviceWorker.getRegistrations()).some((registration) =>
      [registration.active, registration.installing, registration.waiting].some(
        (worker) => worker !== null && new URL(worker.scriptURL).pathname === "/sw.js",
      ),
    ),
  );
  expect(hasAppWorker).toBe(false);

  await page.goto("/surah/2");
  await expect(page.getByRole("heading", { name: "Al-Baqarah" })).toBeVisible();
});

test("does not register or cache the public shell while offline rights are unresolved", async ({ page }) => {
  await page.goto("/");
  const appWorkerRegistered = await page.evaluate(async () => {
    const registrations = await navigator.serviceWorker.getRegistrations();
    return registrations.some((registration) =>
      [registration.active, registration.installing, registration.waiting].some(
        (worker) => worker !== null && new URL(worker.scriptURL).pathname === "/sw.js",
      ),
    );
  });
  expect(appWorkerRegistered).toBe(false);
  const appCacheExists = await page.evaluate(async () =>
    (await caches.keys()).includes("qiraathub-public-v3"),
  );
  expect(appCacheExists).toBe(false);
});