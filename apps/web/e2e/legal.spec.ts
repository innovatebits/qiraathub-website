import { expect, test } from "@playwright/test";

const pages = [
  { path: "/privacy", heading: "Privacy Policy" },
  { path: "/terms", heading: "Terms of Use" },
  { path: "/cookies", heading: "Cookies and Storage Notice" },
  { path: "/disclaimer", heading: "Content Disclaimer" },
];

for (const { path, heading } of pages) {
  test(`${path} is public and shows its heading`, async ({ page }) => {
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
    await expect(page.getByText(/draft|pending legal review|to be confirmed/i)).toHaveCount(0);
  });
}

test("footer links to every legal page from the home page", async ({ page }) => {
  await page.goto("/");
  const footer = page.getByRole("navigation", { name: "Footer" });
  for (const { path } of pages) {
    await expect(footer.locator(`a[href="${path}"]`)).toBeVisible();
  }
});
