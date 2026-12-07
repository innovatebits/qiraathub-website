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

const indexablePages: Array<[string, RegExp]> = [
  ["/quran", /Quran reader/u],
  ["/juz", /Browse by Juz/u],
  ["/privacy", /Privacy Policy/u],
  ["/terms", /Terms/u],
  ["/cookies", /Cookie/u],
  ["/disclaimer", /Disclaimer/u],
];

test("every indexable public page has a unique title, description, self-canonical and social image", async ({ page }) => {
  const titles = new Set<string>();
  const descriptions = new Set<string>();
  for (const [path, title] of indexablePages) {
    await page.goto(path);
    await expect(page, path).toHaveTitle(title);
    titles.add(await page.title());

    const description = await page.locator('meta[name="description"]').getAttribute("content");
    expect(description?.length ?? 0, path).toBeGreaterThan(20);
    descriptions.add(description ?? "");

    await expect(page.locator('link[rel="canonical"]'), path).toHaveCount(1);
    await expect(page.locator('link[rel="canonical"]'), path).toHaveAttribute("href", new RegExp(`${path}$`, "u"));
    await expect(page.locator('meta[property="og:image"]'), path).toHaveCount(1);
    expect(await page.locator('meta[name="robots"]').evaluateAll((metas) => metas.map((m) => m.getAttribute("content") ?? "")), path).not.toContain("noindex");
  }
  expect(titles.size).toBe(indexablePages.length);
  expect(descriptions.size).toBe(indexablePages.length);
});

test("Juz are not separate URLs: the sitemap has no per-Juz pages and Juz links open the surah reader", async ({ page, request }) => {
  const sitemap = await (await request.get("/sitemap.xml")).text();
  expect(sitemap).toContain("/juz<");
  expect(sitemap).not.toContain("/juz/");
  expect((await request.get("/juz/1")).status()).toBe(404);

  await page.goto("/juz");
  const hrefs = await page.getByRole("list", { name: "Juz reading divisions" }).getByRole("link").evaluateAll((links) => links.map((link) => link.getAttribute("href") ?? ""));
  expect(hrefs).toHaveLength(30);
  for (const href of hrefs) expect(href.startsWith("/surah/") && href.includes("#ayah-")).toBe(true);
});

test("an unknown surah is a 404 and is not advertised", async ({ page, request }) => {
  expect((await page.goto("/surah/999"))?.status()).toBe(404);
  const sitemap = await (await request.get("/sitemap.xml")).text();
  expect(sitemap).not.toContain("/surah/115<");
});
