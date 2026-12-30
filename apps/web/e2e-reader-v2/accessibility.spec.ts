import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

/**
 * Accessibility scan of the live shell. The default suite pins every flag off, so it
 * scans the pre-v2 interface; this file scans what production runs, in both themes.
 *
 * Automated checks find only part of the issues. They do not replace keyboard, screen-reader, RTL and
 * manual contrast review.
 */
const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

const pages: Array<[string, string]> = [
  ["home", "/"],
  ["Quran index", "/quran"],
  ["Juz index", "/juz"],
  ["surah reader", "/surah/2"],
  ["search", "/search?q=Merciful"],
  ["settings", "/settings"],
  ["404 page", "/nonexistent-page-reader-v2"],
  ["sign-in", "/sign-in"],
  ["about", "/about"],
  ["sources and attributions", "/about/sources-and-attributions"],
  ["search with no matches", "/search?q=zzzznope"],
  ["privacy", "/privacy"],
];

/**
 * Wait for the page to be ready to scan without relying on the network going quiet: the reader keeps
 * fetching fonts and resources, so `networkidle` is timing dependent. The document has loaded after
 * `goto`; here we wait for the main landmark and for web fonts, which change layout and contrast.
 */
async function settle(page: import("@playwright/test").Page) {
  await expect(page.locator("main").first()).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}

async function scan(page: import("@playwright/test").Page) {
  const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  return results.violations.map((violation) => ({
    rule: violation.id,
    impact: violation.impact,
    help: violation.help,
    nodes: violation.nodes.slice(0, 3).map((node) => node.target.join(" ")),
  }));
}

for (const [name, path] of pages) {
  test(`no detectable WCAG A/AA violations on ${name} (light)`, async ({
    page,
  }) => {
    // The surah pages are very large (up to ~290 verses), so axe needs longer on a slow runner.
    if (path.startsWith("/surah/")) test.slow();
    await page.goto(path);
    await settle(page);

    const summary = await scan(page);
    expect(summary, JSON.stringify(summary, null, 2)).toEqual([]);
  });
}

for (const [name, path] of [
  ["home", "/"],
  ["surah reader", "/surah/1"],
  ["Quran index", "/quran"],
] as const) {
  test(`no detectable WCAG A/AA violations on ${name} (dark)`, async ({
    page,
  }) => {
    await page.addInitScript(() =>
      localStorage.setItem("reader-theme", "dark"),
    );
    if (path.startsWith("/surah/")) test.slow();
    await page.goto(path);
    await settle(page);
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

    const summary = await scan(page);
    expect(summary, JSON.stringify(summary, null, 2)).toEqual([]);
  });
}

test("skip link is first tab stop and moves focus to main content", async ({ page }) => {
  await page.goto("/");
  await settle(page);
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Skip to content" });
  await expect(skip).toBeFocused();
  await expect(skip).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#main-content$/);
  await expect(page.locator("#main-content")).toBeVisible();
});

test("key routes expose exactly one h1 and a main landmark", async ({ page }) => {
  for (const path of ["/", "/quran", "/surah/1", "/about/sources-and-attributions", "/sign-in"]) {
    await page.goto(path);
    await settle(page);
    await expect(page.locator("h1"), path).toHaveCount(1);
    await expect(page.locator("main#main-content"), path).toHaveCount(1);
  }
});

test("Arabic ayah text carries lang=ar and dir=rtl", async ({ page }) => {
  await page.goto("/surah/1");
  await settle(page);
  const arabic = page.locator('main [lang="ar"][dir="rtl"]:visible').first();
  await expect(arabic).toBeVisible();
  expect((await arabic.textContent())?.trim().length).toBeGreaterThan(0);
});

test("no horizontal overflow at 320px reflow width", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  for (const path of ["/", "/quran", "/about/sources-and-attributions"]) {
    await page.goto(path);
    await settle(page);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow, path).toBeLessThanOrEqual(0);
  }
});

test("reduced-motion preference is honoured and page stays usable", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await settle(page);
  expect(
    await page.evaluate(() => matchMedia("(prefers-reduced-motion: reduce)").matches),
  ).toBe(true);
  const summary = await scan(page);
  expect(summary, JSON.stringify(summary, null, 2)).toEqual([]);
});
