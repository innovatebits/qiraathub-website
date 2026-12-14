import { expect, test } from "@playwright/test";

test("no analytics beacon is loaded by default", async ({ page }) => {
  const requests: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes("cloudflareinsights"))
      requests.push(request.url());
  });
  for (const path of ["/", "/surah/1", "/sign-in", "/account"])
    await page.goto(path, { waitUntil: "networkidle" });
  expect(requests).toEqual([]);
  await expect(page.locator("script[data-cf-beacon]")).toHaveCount(0);
});

test("cookies and privacy pages state that analytics are not used when disabled", async ({
  page,
}) => {
  await page.goto("/cookies");
  await expect(
    page.getByText(
      /we do not use advertising cookies or cross-site tracking, and we do not currently use analytics/i,
    ),
  ).toBeVisible();
  await page.goto("/privacy");
  await expect(
    page
      .getByText("We do not currently use analytics or advertising trackers.")
      .first(),
  ).toBeVisible();
});
