import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

/**
 * SEARCH and AUDIO flags ON (issues #14 and #9). The audio CDN is never contacted: its requests are intercepted.
 * The flag-OFF side (404 search page, no recitation controls) is in e2e/home.spec.ts.
 */
const CDN = "https://cdn.islamic.network/**";

test.describe("search", () => {
  test("finds an ayah from Arabic text with or without marks and links to it", async ({ page }) => {
    for (const query of ["بسم الله الرحمن الرحيم", "بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ"]) {
      await page.goto(`/search?q=${encodeURIComponent(query)}`);
      await expect(page.getByRole("heading", { level: 2, name: /results? for/u })).toBeVisible();
      const first = page.locator(".search-result").first();
      await expect(first.getByRole("link", { name: /Ayah 1$/u })).toHaveAttribute("href", "/surah/1#ayah-1");
    }
  });

  test("submitting the form from the page runs the search", async ({ page }) => {
    await page.goto("/search");
    await page.getByLabel(/^Search Arabic/u).fill("Entirely Merciful");
    await page.getByRole("main").getByRole("button", { name: "Search", exact: true }).click();
    await expect(page).toHaveURL(/\/search\?q=Entirely\+Merciful$/u);
    await expect(page.locator(".search-result").first()).toBeVisible();
  });

  test("says so when nothing matches, and shows nothing for an empty or symbol-only query", async ({ page }) => {
    await page.goto("/search?q=zzzzqx");
    await expect(page.getByText("0 results for")).toBeVisible();
    await expect(page.getByText("No matching ayahs found.")).toBeVisible();

    for (const q of ["", "%20%20", "!!!"]) {
      await page.goto(`/search?q=${q}`);
      await expect(page.locator(".search-result")).toHaveCount(0);
    }
  });

  test("shows at most 50 results, one per ayah, and escapes the query text", async ({ page }) => {
    await page.goto("/search?q=" + encodeURIComponent("الله"));
    await expect(page.locator(".search-result")).toHaveCount(50);

    const attack = '<img src=x onerror="window.__xss=1">';
    await page.goto("/search?q=" + encodeURIComponent(attack));
    await expect(page.getByText("0 results for")).toBeVisible();
    expect(await page.evaluate(() => (window as unknown as { __xss?: number }).__xss)).toBeUndefined();
    await expect(page.locator("main img")).toHaveCount(0);
  });

  test("a repeated or array q parameter does not break the page", async ({ page }) => {
    const response = await page.goto("/search?q=a&q=b");
    expect(response?.status()).toBe(200);
    await expect(page.getByRole("heading", { name: "Search the Quran" })).toBeVisible();
  });

  test("the results page keeps a noindex robots tag and has no detectable accessibility violations", async ({ page }) => {
    await page.goto("/search?q=" + encodeURIComponent("الحمد لله"));
    await expect(page.getByRole("heading", { level: 1, name: "Search the Quran" })).toBeVisible();
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/u);
    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations).toEqual([]);
  });
});

test.describe("audio", () => {
  test("offers reciters, speed and ayah stepping, and streams from the recorded source only", async ({ page }) => {
    const requested: string[] = [];
    await page.route(CDN, (route) => {
      requested.push(route.request().url());
      return route.fulfill({ status: 200, contentType: "audio/mpeg", body: Buffer.alloc(64) });
    });
    await page.goto("/surah/1");

    const player = page.getByRole("region", { name: "Ayah recitation" });
    await expect(player).toBeVisible();
    await player.getByLabel("Playback options").click();
    await expect(player.getByLabel("Reciter")).toBeVisible();
    expect(await player.getByLabel("Reciter").locator("option").count()).toBe(16);
    await expect(player.getByRole("radio", { name: "1×" })).toBeChecked();
    await expect(player.getByRole("link", { name: "AlQuran Cloud source details" })).toHaveAttribute(
      "href",
      "https://alquran.cloud/cdn",
    );
    await expect(player.getByRole("status")).toContainText("streamed from AlQuran Cloud");

    const audio = player.locator("audio");
    await expect(audio).toHaveAttribute("src", /^https:\/\/cdn\.islamic\.network\/quran\/audio\/128\/ar\.alafasy\/1\.mp3$/u);
    await player.getByRole("button", { name: "Next ayah" }).click();
    await expect(audio).toHaveAttribute("src", /\/ar\.alafasy\/2\.mp3$/u);
    await expect(player.getByRole("button", { name: "Previous ayah" })).toBeEnabled();

    if (!(await player.getByLabel("Reciter").isVisible())) {
      await player.getByLabel("Playback options").click();
    }
    await player.getByLabel("Reciter").selectOption("ar.abdurrahmaansudais");
    await expect(audio).toHaveAttribute("src", /\/audio\/192\/ar\.abdurrahmaansudais\/2\.mp3$/u);
    // Nothing is fetched until the reader presses play (preload is none).
    expect(requested).toEqual([]);
  });

  test("the ayah number maps to the right recording across a surah boundary", async ({ page }) => {
    await page.route(CDN, (route) => route.abort());
    await page.goto("/surah/2#ayah-1");
    const audio = page.getByRole("region", { name: "Ayah recitation" }).locator("audio");
    // Al-Fatihah has 7 ayahs, so Al-Baqarah 2:1 is global ayah 8.
    await expect(audio).toHaveAttribute("src", /\/ar\.alafasy\/8\.mp3$/u);
  });

  test("says the stream is unavailable when the source fails, and reading continues", async ({ page }) => {
    await page.route(CDN, (route) => route.abort());
    await page.goto("/surah/1");
    const player = page.getByRole("region", { name: "Ayah recitation" });
    await player.locator("audio").evaluate((el: HTMLAudioElement) => {
      el.load();
    });
    await expect(player).toContainText("Stream unavailable. Try another reciter", { timeout: 15_000 });
    await expect(page.locator(".surah-reader__arabic").first()).not.toBeEmpty();
  });

  test("says audio needs a connection when the browser is offline", async ({ page, context }) => {
    await page.route(CDN, (route) => route.abort());
    await page.goto("/surah/1");
    await expect(page.getByRole("region", { name: "Ayah recitation" })).toBeVisible();
    await context.setOffline(true);
    await expect(page.getByRole("region", { name: "Ayah recitation" }).getByRole("status")).toContainText(
      "needs an internet connection",
    );
    await expect(page.locator("audio")).toHaveCount(0);
    await context.setOffline(false);
  });

  test("the player has no detectable accessibility violations", async ({ page }) => {
    await page.route(CDN, (route) => route.abort());
    await page.goto("/surah/1");
    await expect(page.getByRole("region", { name: "Ayah recitation" })).toBeVisible();
    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations).toEqual([]);
  });
});
