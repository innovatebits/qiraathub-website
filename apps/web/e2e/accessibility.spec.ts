import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

/**
 * Automated accessibility scan (axe-core, WCAG 2.0/2.1 A and AA rules) of the key public and error states.
 * Automated checks find only part of the issues (commonly cited as roughly a third); they do not replace
 * keyboard, screen-reader, RTL and manual contrast review (#35).
 */
const pages: Array<[string, string]> = [
  ["home", "/"],
  ["Quran index", "/quran"],
  ["Juz index", "/juz"],
  ["surah reader", "/surah/1"],
  ["search", "/search"],
  ["sign-in", "/sign-in"],
  ["settings", "/settings"],
  ["reset password", "/reset-password"],
  ["search results", "/search?q=mercy"],
  ["privacy", "/privacy"],
  ["terms", "/terms"],
  ["404 page", "/nonexistent-page-a11y"],
  ["invalid surah 404", "/surah/999"],
  ["error boundary", "/account"],
];

async function expectNoViolations(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  const summary = results.violations.map((violation) => ({
    rule: violation.id,
    impact: violation.impact,
    help: violation.help,
    nodes: violation.nodes.slice(0, 3).map((node) => node.target.join(" ")),
  }));
  expect(summary, JSON.stringify(summary, null, 2)).toEqual([]);
}

for (const [name, path] of pages) {
  test(`no detectable WCAG A/AA violations on ${name}`, async ({ page }) => {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    await expectNoViolations(page);
  });
}
