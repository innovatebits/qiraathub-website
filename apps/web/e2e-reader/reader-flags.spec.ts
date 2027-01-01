import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

/**
 * Reader flags ON (READER_PREFERENCES, MUSHAF_LAYOUT, TRANSLATIONS, TRANSLITERATION), issue #78.
 * Guest, device-only: Supabase is not configured in this run. The flag-OFF behaviour is in e2e/home.spec.ts.
 */
const KEY = "qiraathub-reader-preferences-v1";
const TRANSLITERATION = "Bismil laahir Rahmaanir Raheem";
const TRANSLATION = "In the name of Allāh, the Entirely Merciful, the Especially Merciful.";

async function storedPreferences(page: import("@playwright/test").Page) {
  return page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? "null"), KEY);
}

test("shows every reading preference to a guest and says they stay on this device", async ({ page }) => {
  await page.goto("/settings");
  await expect(page.getByRole("heading", { name: "Reading preferences" })).toBeVisible();
  await expect(page.getByRole("radio", { name: /Continuous/ })).toBeChecked();
  await expect(page.getByRole("radio", { name: /Mushaf-style page/ })).not.toBeChecked();
  await expect(page.getByLabel("Translation", { exact: true })).toHaveValue("saheeh-international");
  await expect(page.getByLabel("Show English transliteration")).toBeChecked();
  await expect(page.getByRole("button", { name: "Increase Arabic font size" })).toBeVisible();
  await expect(page.getByRole("radio", { name: "Match device" })).toBeChecked();
  await expect(page.getByRole("button", { name: "Reset to defaults" })).toBeVisible();
  await expect(page.getByRole("status").filter({ hasText: "save automatically in this browser" })).toBeVisible();
});

test("reading settings button on a surah page opens the settings drawer", async ({ page }) => {
  await page.goto("/surah/1");
  await page.locator("#main-content").getByRole("button", { name: "Reading settings" }).click();
  await expect(page.getByRole("dialog", { name: "Reading settings" })).toBeVisible();
});

test("a text size choice is stored on the device, applied to the reader and kept after a reload", async ({ page }) => {
  await page.goto("/surah/1");
  const beforeSize = await page
    .locator(".surah-reader__arabic")
    .first()
    .evaluate((node) => Number.parseFloat(getComputedStyle(node).fontSize));

  await page.goto("/settings");
  await page.getByRole("button", { name: "Increase Arabic font size" }).click();
  await page.getByRole("button", { name: "Increase Arabic font size" }).click();
  const display = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("qiraathub-reader-display-v1") ?? "null"),
  );
  expect(display.arabicScale).toBe(6);

  await page.goto("/surah/1");
  const largeSize = await page
    .locator(".surah-reader__arabic")
    .first()
    .evaluate((node) => Number.parseFloat(getComputedStyle(node).fontSize));
  await page.reload();
  const reloadedSize = await page
    .locator(".surah-reader__arabic")
    .first()
    .evaluate((node) => Number.parseFloat(getComputedStyle(node).fontSize));
  expect(reloadedSize).toBe(largeSize);
  // Two steps up from the default scale must be visibly larger, not merely above a floor.
  expect(largeSize).toBeGreaterThan(beforeSize);
});

test("the colour theme choice applies immediately and is kept after a reload", async ({ page }) => {
  await page.goto("/settings");
  await page.getByRole("radio", { name: "Dark" }).check();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.getByRole("radio", { name: "Dark" })).toBeChecked();
});

test("Mushaf layout switches the reader mode, and switching back restores the continuous list", async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto("/settings");
  await page.getByRole("radio", { name: /Mushaf-style page/ }).check();
  await page.goto("/surah/2");
  await expect(page.locator('[data-reading-mode="mushaf"]')).toBeVisible({ timeout: 30_000 });
  // SURAH_HEADERS is off, so no header artwork is shown even in Mushaf mode and its files stay unreachable.
  await expect(page.locator('img[src*="/surah-headers/"]')).toHaveCount(0);
  expect((await page.request.get("/surah-headers/surah-002.svg")).status()).toBe(404);

  await page.goto("/settings");
  await page.getByRole("radio", { name: /Continuous/ }).check();
  await page.goto("/surah/2");
  await expect(page.locator('[data-reading-mode="continuous"]')).toBeVisible({ timeout: 30_000 });
});

test("transliteration and translation can each be hidden without hiding the Arabic text", async ({ page }) => {
  await page.goto("/surah/1");
  await expect(page.locator(".surah-reader__transliteration").first()).toHaveText(TRANSLITERATION);
  await expect(page.locator(".surah-reader__translation").first()).toHaveText(TRANSLATION);

  await page.goto("/settings");
  await page.getByLabel("Show English transliteration").uncheck();
  await page.goto("/surah/1");
  await expect(page.locator(".surah-reader__transliteration")).toHaveCount(0);
  await expect(page.locator(".surah-reader__translation").first()).toHaveText(TRANSLATION);

  await page.goto("/settings");
  await page.getByLabel("Translation", { exact: true }).selectOption("none");
  await page.goto("/surah/1");
  await expect(page.locator(".surah-reader__translation")).toHaveCount(0);
  await expect(page.locator(".surah-reader__arabic").first()).not.toBeEmpty();
});

for (const [name, stored] of [
  ["not valid JSON", "{not json"],
  ["values outside the allowed set", JSON.stringify({ readingMode: "poster", arabicFontSize: 9 })],
] as const) {
  test(`stored preferences that are ${name} fall back to the defaults`, async ({ page }) => {
    await page.addInitScript(([key, value]) => localStorage.setItem(key, value), [KEY, stored] as const);
    await page.goto("/settings");
    await expect(page.getByRole("radio", { name: /Continuous/ })).toBeChecked();
    await expect(page.getByRole("button", { name: "Increase Arabic font size" })).toBeVisible();
  await expect(page.getByRole("radio", { name: "Match device" })).toBeChecked();
  await expect(page.getByRole("button", { name: "Reset to defaults" })).toBeVisible();
    await page.goto("/surah/1");
    await expect(page.locator(".surah-reader__arabic").first()).not.toBeEmpty();
  });
}

test("the layout choice can be made with the keyboard alone", async ({ page }) => {
  await page.goto("/settings");
  await page.getByRole("radio", { name: /Continuous/ }).focus();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("radio", { name: /Mushaf-style page/ })).toBeChecked();
  expect((await storedPreferences(page)).readingMode).toBe("mushaf");
});

test("with no Supabase configured the settings page makes no account request", async ({ page }) => {
  const accountRequests: string[] = [];
  page.on("request", (request) => {
    if (/supabase|\/rest\/v1\/|\/auth\/v1\//u.test(request.url())) accountRequests.push(request.url());
  });
  await page.goto("/settings");
  await page.getByRole("button", { name: "Increase Arabic font size" }).click();
  await page.waitForLoadState("networkidle");
  expect(accountRequests).toEqual([]);
});

test("the settings page and a Mushaf-mode surah page have no detectable accessibility violations", async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto("/settings");
  await page.getByRole("radio", { name: /Mushaf-style page/ }).check();
  const settings = await new AxeBuilder({ page }).analyze();
  expect(settings.violations).toEqual([]);

  await page.goto("/surah/2");
  await expect(page.locator('[data-reading-mode="mushaf"]')).toBeVisible({ timeout: 30_000 });
  const reader = await new AxeBuilder({ page }).analyze();
  expect(reader.violations).toEqual([]);
});
