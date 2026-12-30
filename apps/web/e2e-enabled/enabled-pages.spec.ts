import { expect, test } from "@playwright/test";

/**
 * These run against a build with the optional public-page flags ON (see playwright.enabled.config.ts).
 * Content ships empty by design, so pages that need real content must stay hidden even when their flag is on.
 */

test("about, FAQ, sponsor and contact render when their flags are on", async ({ page }) => {
  const expected: Array<[string, RegExp]> = [
    ["/about", /^About /u],
    ["/about/sources-and-attributions", /^Sources & Attributions$/u],
    ["/faq", /Frequently asked questions/u],
    ["/sponsor", /^Help keep .* free$/u],
    ["/contact", /Contact and report an error/u],
  ];
  for (const [path, heading] of expected) {
    const response = await page.goto(path);
    expect(response?.status(), path).toBe(200);
    await expect(page.getByRole("heading", { level: 1, name: heading }), path).toBeVisible();
  }
});

test("enabled pages are linked from the footer and listed in the sitemap", async ({ page, request }) => {
  await page.goto("/");
  const footer = page.getByRole("navigation", { name: "Footer" });
  for (const href of ["/about", "/about/sources-and-attributions", "/faq", "/sponsor", "/contact"]) {
    await expect(footer.locator(`a[href="${href}"]`), href).toHaveCount(1);
  }
  const sitemap = await (await request.get("/sitemap.xml")).text();
  for (const path of ["/about", "/about/sources-and-attributions", "/faq", "/sponsor", "/contact"]) expect(sitemap, path).toContain(path);
});

test("pages that need real content stay hidden while their content is empty, even with the flag on", async ({ page, request }) => {
  for (const path of ["/careers", "/internships", "/changelog"]) {
    const response = await page.goto(path);
    expect(response?.status(), path).toBe(404);
  }
  const footer = page.getByRole("navigation", { name: "Footer" });
  for (const href of ["/careers", "/internships", "/changelog"]) {
    await expect(footer.locator(`a[href="${href}"]`), href).toHaveCount(0);
  }
  const sitemap = await (await request.get("/sitemap.xml")).text();
  for (const path of ["/careers", "/internships", "/changelog"]) expect(sitemap, path).not.toContain(path);
});

test("sponsor page makes no payment promises and shows no invented supporters while content is empty", async ({ page }) => {
  await page.goto("/sponsor");
  await expect(page.getByText(/Support is voluntary and never changes what you can read/)).toBeVisible();
  await expect(page.getByRole("heading", { name: "Technology we need" })).toBeVisible();
  await expect(page.locator('a[href^="mailto:support@"]').first()).toBeVisible();
  await expect(page.locator('a[target="_blank"]')).toHaveCount(0);
  await expect(page.locator("form")).toHaveCount(0);
});

test("no announcement banner appears when the flag is on but no announcement is configured", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("region", { name: "Announcement" })).toHaveCount(0);
});

test("contact form validates input and fails closed when Supabase and Turnstile are not configured", async ({ page }) => {
  await page.goto("/contact");
  const submit = page.locator("form").getByRole("button").last();

  await submit.click();
  await expect(page.getByText("Please fix the highlighted fields.")).toBeVisible();
  await expect(page.getByText("Choose a topic.")).toBeVisible();
  await expect(page.getByText("Please write at least 10 characters.")).toBeVisible();

  await page.locator("#contact-category").selectOption({ index: 1 });
  await page.locator("#contact-message").fill("Synthetic test report: please check the spelling of this verse in the reader.");
  await submit.click();
  await expect(page.getByText("The contact form is temporarily unavailable. Please try again later.")).toBeVisible();
});

test("sources and attributions page has no detectable WCAG A/AA violations", async ({ page }) => {
  const { default: AxeBuilder } = await import("@axe-core/playwright");
  await page.goto("/about/sources-and-attributions");
  await page.waitForLoadState("networkidle");
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(results.violations.map((violation) => violation.id)).toEqual([]);
  // This harness enables page flags only, so companion families follow their own flags.
  await expect(page.getByRole("heading", { name: "Arabic Quran text and script" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Figtree typeface" })).toBeVisible();
});
