import { expect, test } from "@playwright/test";

test("about and FAQ pages are hidden (404) until their feature flags are enabled", async ({ page }) => {
  for (const path of ["/about", "/about/sources-and-attributions", "/faq"]) {
    const response = await page.goto(path);
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
  }
  const footer = page.getByRole("navigation", { name: "Footer" });
  await expect(footer.locator('a[href="/about"]')).toHaveCount(0);
  await expect(footer.locator('a[href="/about/sources-and-attributions"]')).toHaveCount(0);
  await expect(footer.locator('a[href="/faq"]')).toHaveCount(0);
});
