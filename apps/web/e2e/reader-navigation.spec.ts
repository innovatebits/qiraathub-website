import { expect, test } from "@playwright/test";

// Issue #78 acceptance rows R4/R6: previous/next surah navigation (including
// the 1 and 114 boundaries) and ayah deep-link error behaviour. These run in
// the default flag-off project, proving the core reader needs no optional
// capability, account or Supabase.

test("previous and next surah links navigate between adjacent surahs", async ({ page }) => {
  await page.goto("/surah/2");

  const nav = page.getByRole("navigation", { name: "Surah navigation" });
  await expect(nav.getByRole("link", { name: /^Previous surah:/u })).toHaveAttribute(
    "href",
    "/surah/1",
  );
  const next = nav.getByRole("link", { name: /^Next surah:/u });
  await expect(next).toHaveAttribute("href", "/surah/3");

  await next.click();
  await expect(page).toHaveURL(/\/surah\/3$/u);
  await expect(
    page
      .getByRole("navigation", { name: "Surah navigation" })
      .getByRole("link", { name: /^Previous surah:/u }),
  ).toHaveAttribute("href", "/surah/2");
});

test("the first surah has no previous link and the last has no next link", async ({ page }) => {
  await page.goto("/surah/1");
  let nav = page.getByRole("navigation", { name: "Surah navigation" });
  await expect(nav.getByRole("link", { name: /^Previous surah:/u })).toHaveCount(0);
  await expect(nav.getByRole("link", { name: /^Next surah:/u })).toHaveAttribute(
    "href",
    "/surah/2",
  );

  await page.goto("/surah/114");
  nav = page.getByRole("navigation", { name: "Surah navigation" });
  await expect(nav.getByRole("link", { name: /^Previous surah:/u })).toHaveAttribute(
    "href",
    "/surah/113",
  );
  await expect(nav.getByRole("link", { name: /^Next surah:/u })).toHaveCount(0);
});

test("an out-of-range ayah anchor still renders the surah without inventing the ayah", async ({
  page,
}) => {
  const response = await page.goto("/surah/1#ayah-999");
  expect(response?.status()).toBe(200);

  // The real ayahs render; the requested one is not fabricated and the
  // reader does not error or redirect away from the surah.
  await expect(page.locator("#ayah-1")).toBeVisible();
  await expect(page.locator("#ayah-7")).toBeAttached();
  await expect(page.locator("#ayah-999")).toHaveCount(0);
  await expect(page).toHaveURL(/\/surah\/1#ayah-999$/u);
});
