import { expect, test } from "@playwright/test";
import { createThrowawayUser, openUserApi, queuedChanges, removeThrowawayUser, seedUsers, signInThroughUi, waitForApi } from "./helpers";

/**
 * ADR-020 step 2c, end to end against the local Supabase stack: the account page shows what the server would not
 * accept, and the user can try it again or discard it. The wording is placeholder text (attention-copy.ts), so these
 * tests look for the section and the actions, not for sentences. Throwaway user only.
 */
test.beforeAll(async () => {
  await waitForApi(seedUsers.a.email, seedUsers.a.password);
});

interface BookmarkRow {
  is_deleted: boolean;
}

test.describe("changes that need attention", () => {
  const stamp = Date.now();
  const user = { email: `attention-${stamp}@example.test`, password: `Attention-${stamp}-pw!` };
  let userId = "";

  test.beforeEach(async () => {
    userId = await createThrowawayUser(user.email, user.password);
  });

  test.afterEach(async () => {
    await removeThrowawayUser(userId);
  });

  /** Makes the server refuse every bookmark sync the way a failed check constraint does (SQLSTATE 23514). */
  async function rejectBookmarkSyncs(page: import("@playwright/test").Page) {
    await page.route("**/rest/v1/rpc/sync_bookmark*", (route) =>
      route.fulfill({
        status: 400,
        contentType: "application/json",
        body: JSON.stringify({ code: "23514", message: "check constraint failed", details: null, hint: null }),
      }),
    );
  }

  async function saveARejectedBookmark(page: import("@playwright/test").Page) {
    await rejectBookmarkSyncs(page);
    await signInThroughUi(page, user.email, user.password);
    await page.goto("/surah/1");
    await page.getByRole("button", { name: "Save bookmark" }).first().click();
    // The refused change is set aside: nothing is left queued, and the reader is pointed to the account page.
    await expect.poll(() => queuedChanges(page, userId), { timeout: 15_000 }).toBe(0);
    await expect(page.getByRole("link", { name: "See what happened" }).first()).toBeVisible();
  }

  test("a change the server refuses is listed on the account page and can be tried again", async ({ page }) => {
    const api = await openUserApi(user.email, user.password);
    await saveARejectedBookmark(page);
    expect(await api.rows<BookmarkRow>("bookmarks")).toHaveLength(0);

    await page.getByRole("link", { name: "See what happened" }).first().click();
    await page.waitForURL(/\/account/u);
    const section = page.getByRole("region", { name: "Needs your attention" });
    await expect(section).toBeVisible();
    await expect(section.getByRole("button", { name: "Try again" })).toBeVisible();

    // The server accepts it now: trying again delivers the change and the section goes away.
    await page.unroute("**/rest/v1/rpc/sync_bookmark*");
    await section.getByRole("button", { name: "Try again" }).click();
    await expect(section).toBeHidden({ timeout: 15_000 });
    await expect.poll(async () => (await api.rows<BookmarkRow>("bookmarks")).length, { timeout: 15_000 }).toBe(1);
  });

  test("a change the server refuses can be discarded, after a confirmation", async ({ page }) => {
    const api = await openUserApi(user.email, user.password);
    await saveARejectedBookmark(page);

    await page.goto("/account");
    const section = page.getByRole("region", { name: "Needs your attention" });
    await section.getByRole("button", { name: "Discard" }).click();
    await expect(section.getByRole("button", { name: "Yes, discard" })).toBeVisible();
    // Backing out keeps it.
    await section.getByRole("button", { name: "Keep it" }).click();
    await expect(section.getByRole("button", { name: "Try again" })).toBeVisible();

    await section.getByRole("button", { name: "Discard" }).click();
    await section.getByRole("button", { name: "Yes, discard" }).click();
    await expect(section).toBeHidden({ timeout: 15_000 });
    expect(await api.rows<BookmarkRow>("bookmarks")).toHaveLength(0);
  });

  test("a device with nothing to report shows no section at all", async ({ page }) => {
    await signInThroughUi(page, user.email, user.password);
    await page.goto("/account");
    await expect(page.getByRole("heading", { name: "Profile preferences" })).toBeVisible();
    await expect(page.getByRole("region", { name: "Needs your attention" })).toHaveCount(0);
  });
});
