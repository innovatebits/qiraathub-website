import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

/**
 * Interactive-state accessibility scans (Phase 3E), run in the reader config where
 * READER_PREFERENCES and SEARCH are on: overlays are where focus, labelling and
 * contrast regressions hide, so scan them open, not only their host pages.
 * Page-level scans live in e2e/accessibility.spec.ts (flag-off config).
 */
async function expectNoViolations(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  const summary = results.violations.map((violation) => ({
    rule: violation.id,
    impact: violation.impact,
    help: violation.help,
    nodes: violation.nodes.slice(0, 3).map((node) => node.target.join(" ")),
  }));
  expect(summary, JSON.stringify(summary, null, 2)).toEqual([]);
}

test("no detectable WCAG A/AA violations with reader settings open", async ({ page }) => {
  await page.goto("/surah/1");
  await page.getByRole("button", { name: "Reading settings" }).first().click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expectNoViolations(page);
});

test("no detectable WCAG A/AA violations with search dialog open", async ({ page }) => {
  await page.goto("/");
  await page
    .getByRole("link", { name: /search/i })
    .first()
    .click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expectNoViolations(page);
});
