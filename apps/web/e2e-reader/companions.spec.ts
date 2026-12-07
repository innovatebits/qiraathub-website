import { expect, test } from "@playwright/test";

/**
 * TRANSLATIONS and TRANSLITERATION flags ON (#9, #81, #17). Data completeness for all 6,236 ayahs is proven in
 * packages/quran-data/src/companion-coverage.test.ts; these tests show it reaches the page, with its source listed.
 */
const SURAHS: [number, number][] = [
  [1, 7],
  [2, 286],
  [36, 83],
  [114, 6],
];

for (const [surah, ayahCount] of SURAHS) {
  test(`surah ${surah} shows a translation and a transliteration for each of its ${ayahCount} ayahs`, async ({ page }) => {
    await page.goto(`/surah/${surah}`);
    await expect(page.locator(".surah-reader__arabic")).toHaveCount(ayahCount);
    await expect(page.locator(".surah-reader__translation")).toHaveCount(ayahCount);
    await expect(page.locator(".surah-reader__transliteration")).toHaveCount(ayahCount);
    const empty = await page
      .locator(".surah-reader__translation, .surah-reader__transliteration")
      .evaluateAll((nodes) => nodes.filter((node) => !node.textContent?.trim()).length);
    expect(empty).toBe(0);
  });
}

test("the transliteration is marked as English in Latin script, the Arabic as Arabic", async ({ page }) => {
  await page.goto("/surah/1");
  await expect(page.locator(".surah-reader__transliteration").first()).toHaveAttribute("lang", "en-Latn");
  await expect(page.locator(".surah-reader__arabic").first()).toHaveAttribute("lang", "ar");
});

test("the sources list names both editions with a link to the catalogue record", async ({ page }) => {
  await page.goto("/settings");
  const sources = page.locator("details.source-collection");
  await sources.locator("summary").click();
  for (const name of ["Saheeh International", "English Transliteration (Tajweed)"]) {
    await expect(sources.getByText(name, { exact: false }).first()).toBeVisible();
  }
  const links = sources.getByRole("link", { name: "View source catalogue" });
  expect(await links.count()).toBeGreaterThanOrEqual(3);
  for (const href of await links.evaluateAll((nodes) => nodes.map((node) => node.getAttribute("href")))) {
    expect(href).toMatch(/^https:\/\//u);
  }
});

test("the study API and unrelated optional text stay unavailable", async ({ page }) => {
  expect((await page.request.get("/api/study/2/181")).status()).toBe(404);
});
