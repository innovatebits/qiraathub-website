import { expect, test } from "@playwright/test";

/** Every optional public page must be a real 404 with no navigation or sitemap trace while its flag is off (#29). */
const gatedPages = ["/about", "/about/sources-and-attributions", "/faq", "/contact", "/sponsor", "/careers", "/internships", "/changelog"];

test("every flag-gated public page returns 404 when its flag is off", async ({ page }) => {
  for (const path of gatedPages) {
    const response = await page.goto(path);
    expect(response?.status(), path).toBe(404);
    await expect(page.getByRole("heading", { name: "Page not found" }), path).toBeVisible();
  }
});

test("disabled pages leave no trace in the footer, header or sitemap", async ({ page, request }) => {
  await page.goto("/");
  for (const path of gatedPages) {
    await expect(page.locator(`header a[href="${path}"], nav a[href="${path}"], footer a[href="${path}"]`), path).toHaveCount(0);
  }
  const sitemap = await (await request.get("/sitemap.xml")).text();
  for (const path of gatedPages) expect(sitemap, path).not.toContain(path);
});
