import { expect, test } from "@playwright/test";
import { seedUsers, signInThroughUi } from "./helpers";

test.describe("account menu and pages", () => {
  test("the header menu lists every account page and each one opens", async ({ page }) => {
    await signInThroughUi(page, seedUsers.a.email, seedUsers.a.password);

    const pages: Array<[string, RegExp, string]> = [
      ["Profile", /\/profile/u, "My Profile"],
      ["My Quran", /\/my-quran/u, "My Quran"],
      ["Reading History", /\/reading-history/u, "Reading History"],
      ["My Learning Plans", /\/learning-plans/u, "My Learning Plans"],
    ];
    for (const [label, url, heading] of pages) {
      await page.getByRole("button", { name: "Account menu" }).click();
      const menu = page.getByRole("navigation", { name: "Account" }).first();
      await expect(menu.getByRole("link")).toHaveCount(4);
      await menu.getByRole("link", { name: label, exact: true }).click();
      await page.waitForURL(url);
      await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
    }
  });

  test("Log out from the menu signs the user out", async ({ page }) => {
    await signInThroughUi(page, seedUsers.a.email, seedUsers.a.password);
    await page.getByRole("button", { name: "Account menu" }).click();
    await page.getByRole("button", { name: "Log out" }).click();
    await page.waitForURL((url) => url.pathname.startsWith("/sign-in"));
    expect((await page.request.get("/account/export")).status()).toBe(401);
  });

  test("a learning plan can be joined, advanced and left", async ({ page }) => {
    await signInThroughUi(page, seedUsers.b.email, seedUsers.b.password);
    await page.goto("/learning-plans");
    await expect(page.getByText("You are not enrolled in any learning plans yet.")).toBeVisible();

    await page
      .getByRole("listitem")
      .filter({ hasText: "Read the Quran in 30 days" })
      .getByRole("button", { name: "Start plan" })
      .click();
    await expect(page.getByText("Day 1 of 30")).toBeVisible();
    await page.getByRole("button", { name: "Mark day done" }).click();
    await expect(page.getByText("Day 2 of 30")).toBeVisible();
    await page.getByRole("button", { name: "Leave plan" }).click();
    await expect(page.getByText("You are not enrolled in any learning plans yet.")).toBeVisible();
  });

  test("reading history shows an empty streak for a new reader and a signed-out visitor is asked to sign in", async ({ page, browser }) => {
    await signInThroughUi(page, seedUsers.b.email, seedUsers.b.password);
    await page.goto("/reading-history");
    await expect(page.getByRole("heading", { name: /\d+ day streak/u })).toBeVisible();

    const guest = await browser.newContext();
    const guestPage = await guest.newPage();
    await guestPage.goto(new URL("/reading-history", page.url()).toString());
    await expect(guestPage.getByRole("link", { name: "Sign in" }).last()).toBeVisible();
    await guest.close();
  });
});
