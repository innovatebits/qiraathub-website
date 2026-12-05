import { expect, test } from "@playwright/test";

test("unknown route returns 404 and renders branded recovery links", async ({ page }) => {
  const response = await page.goto("/nonexistent-page-109");
  expect(response?.status()).toBe(404);

  const main = page.locator("#main-content");
  await expect(main.getByRole("heading", { name: "Page not found" })).toBeVisible();
  await expect(main.getByRole("link", { name: "Open the Quran" })).toHaveAttribute("href", "/quran");
  await expect(main.getByRole("link", { name: "Browse by Juz" })).toHaveAttribute("href", "/juz");
  await expect(main.getByRole("link", { name: "Go home" })).toHaveAttribute("href", "/");
});

test("invalid surah number returns 404 with contextual surah recovery", async ({ page }) => {
  const response = await page.goto("/surah/999");
  expect(response?.status()).toBe(404);

  const main = page.locator("#main-content");
  await expect(main.getByRole("heading", { name: "Surah not found" })).toBeVisible();
  await expect(main.getByRole("link", { name: "Browse all 114 surahs" })).toHaveAttribute("href", "/quran");
});
