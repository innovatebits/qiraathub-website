import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

/**
 * Accessibility scan of the live shell (`readerV2` on). The default suite pins every flag off, so it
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
