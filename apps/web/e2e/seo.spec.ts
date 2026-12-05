import { expect, test } from "@playwright/test";

test("robots.txt blocks private routes and links the sitemap", async ({ request }) => {
  const response = await request.get("/robots.txt");
  expect(response.ok()).toBe(true);
  const body = await response.text();
  expect(body).toContain("Allow: /");
  for (const route of ["/account", "/bookmarks", "/settings", "/sign-in"]) expect(body).toContain(`Disallow: ${route}`);
  expect(body).toMatch(/Sitemap: https?:\/\/[^\s]+\/sitemap\.xml/u);
});

test("sitemap lists surahs and legal pages but no private or disabled routes", async ({ request }) => {
  const response = await request.get("/sitemap.xml");
  expect(response.ok()).toBe(true);
  const body = await response.text();
  expect(body).toContain("/surah/1<");
  expect(body).toContain("/surah/114<");
  expect(body).toContain("/privacy<");
  expect(body).not.toContain("/account<");
  expect(body).not.toContain("/contact<");
});

test("home and surah pages expose canonical and social metadata", async ({ page }) => {
  await page.goto("/surah/1");
  await expect(page).toHaveTitle(/Al-Fātiĥah.*Surah 1/u);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/surah\/1$/u);
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", /og-image\.png$/u);
  await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute("content", "summary_large_image");

  await page.goto("/");
  await expect(page.locator('link[rel="canonical"]')).toHaveCount(1);
  await expect(page.locator('meta[property="og:image"]')).toHaveCount(1);
});

test("private pages are marked noindex", async ({ page }) => {
  for (const path of ["/account", "/settings", "/sign-in", "/search"]) {
    await page.goto(path);
    const robotsDirectives = await page.locator('meta[name="robots"]').evaluateAll((metas) =>
      metas.map((meta) => meta.getAttribute("content") ?? ""),
    );
    expect(robotsDirectives.length).toBeGreaterThan(0);
    expect(robotsDirectives.every((directives) => /noindex/u.test(directives))).toBe(true);
  }
});

test("the social preview image is served", async ({ request }) => {
  const response = await request.get("/og-image.png");
  expect(response.ok()).toBe(true);
  expect(response.headers()["content-type"]).toContain("image/png");
});
