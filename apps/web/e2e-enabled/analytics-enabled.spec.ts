import { expect, test } from "@playwright/test";

/** Analytics ON (flag + valid synthetic token). The beacon must stay cookieless and public-only. */

const BEACON = "static.cloudflareinsights.com";

test.beforeEach(async ({ page }) => {
  // Never contact Cloudflare from tests; record attempts instead.
  await page.route(`**/${BEACON}/**`, (route) => route.fulfill({ status: 200, contentType: "text/javascript", body: "" }));
});

test("the beacon loads on public pages and sets no cookies or storage", async ({ page, context }) => {
  const requests: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes(BEACON)) requests.push(request.url());
  });

  await page.goto("/", { waitUntil: "networkidle" });

  await expect(page.locator("script[data-cf-beacon]")).toHaveCount(1);
  expect(requests.length).toBeGreaterThan(0);
  expect(await context.cookies()).toEqual([]);
  expect(await page.evaluate(() => window.localStorage.length)).toBe(0);
});

test("the beacon never loads on sign-in, account or other private routes", async ({ page }) => {
  const requests: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes(BEACON)) requests.push(request.url());
  });
  for (const path of ["/sign-in", "/account", "/reset-password"]) {
    await page.goto(path, { waitUntil: "networkidle" });
    await expect(page.locator("script[data-cf-beacon]"), path).toHaveCount(0);
  }
  expect(requests).toEqual([]);
});

test("a visitor sending Global Privacy Control is not tracked", async ({ browser }) => {
  const context = await browser.newContext();
  await context.addInitScript(() => {
    Object.defineProperty(Navigator.prototype, "globalPrivacyControl", { get: () => true });
  });
  const page = await context.newPage();
  await page.route(`**/${BEACON}/**`, (route) => route.fulfill({ status: 200, body: "" }));

  await page.goto("/", { waitUntil: "networkidle" });

  await expect(page.locator("script[data-cf-beacon]")).toHaveCount(0);
  await context.close();
});

test("cookie and privacy pages describe analytics when it is enabled", async ({ page }) => {
  await page.goto("/cookies");
  await expect(page.getByText("We do not currently use advertising or analytics cookies.")).toHaveCount(0);
  await page.goto("/privacy");
  await expect(page.getByText("We do not currently use analytics or advertising trackers.")).toHaveCount(0);
});
