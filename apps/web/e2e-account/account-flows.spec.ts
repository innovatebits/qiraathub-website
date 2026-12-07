import { expect, test } from "@playwright/test";
import {
  addUserData,
  countOwnRows,
  waitForApi,
  createThrowawayUser,
  removeThrowawayUser,
  seedUsers,
  signInThroughUi,
  userExists,
} from "./helpers";

test.beforeAll(async () => {
  await waitForApi(seedUsers.a.email, seedUsers.a.password);
});

test.describe("signed-in account export", () => {
  test("exports exactly the signed-in user's own data as a private download", async ({ page }) => {
    await signInThroughUi(page, seedUsers.a.email, seedUsers.a.password);

    const response = await page.request.get("/account/export");

    expect(response.status()).toBe(200);
    expect(response.headers()["content-disposition"]).toContain("attachment");
    expect(response.headers()["cache-control"]).toContain("no-store");
    const text = await response.text();
    expect(text).toContain(seedUsers.a.email);
    expect(text).toContain("Synthetic seed note for user A.");
    expect(text).not.toContain(seedUsers.b.email);

    const body = JSON.parse(text) as { bookmarks: Array<{ surah: number }>; notes: unknown[] };
    expect(body.bookmarks.map((bookmark) => bookmark.surah).sort((x, y) => x - y)).toEqual([1, 2, 36]);
    expect(body.notes).toHaveLength(1);
  });

  test("a different user's export contains none of the first user's data", async ({ page }) => {
    await signInThroughUi(page, seedUsers.b.email, seedUsers.b.password);

    const text = await (await page.request.get("/account/export")).text();

    expect(text).toContain(seedUsers.b.email);
    expect(text).not.toContain(seedUsers.a.email);
    expect(text).not.toContain("Synthetic seed note for user A.");
    const body = JSON.parse(text) as { bookmarks: Array<{ surah: number }>; notes: unknown[] };
    expect(body.bookmarks.map((bookmark) => bookmark.surah)).toEqual([112]);
    expect(body.notes).toHaveLength(0);
  });

  test("the export is refused again after signing out", async ({ page }) => {
    await signInThroughUi(page, seedUsers.a.email, seedUsers.a.password);
    await page.getByRole("button", { name: "Sign out" }).click();
    await page.waitForURL((url) => !url.pathname.startsWith("/account"));

    const response = await page.request.get("/account/export");

    expect(response.status()).toBe(401);
    expect(response.headers()["content-disposition"]).toBeUndefined();
  });
});

test.describe("account deletion", () => {
  const stamp = Date.now();
  const throwaway = { email: `throwaway-${stamp}@example.test`, password: `Throwaway-${stamp}-pw!` };
  let userId = "";

  test.beforeEach(async () => {
    userId = await createThrowawayUser(throwaway.email, throwaway.password);
    await addUserData(throwaway.email, throwaway.password, userId);
  });

  test.afterEach(async () => {
    await removeThrowawayUser(userId);
  });

  test("a wrong confirmation word deletes nothing", async ({ page }) => {
    await signInThroughUi(page, throwaway.email, throwaway.password);

    await page.getByLabel(/Type DELETE to confirm/u).fill("delete me");
    await page.getByRole("button", { name: "Permanently delete my account" }).click();

    await expect(page.getByText("Type DELETE exactly to confirm.")).toBeVisible();
    expect(await userExists(userId)).toBe(true);
    expect(await countOwnRows(throwaway.email, throwaway.password, "bookmarks")).toBe(1);
  });

  test("confirmed deletion removes the account and all of its personal data and signs the user out", async ({ page }) => {
    await signInThroughUi(page, throwaway.email, throwaway.password);
    expect(await countOwnRows(throwaway.email, throwaway.password, "bookmarks")).toBe(1);
    expect(await countOwnRows(throwaway.email, throwaway.password, "user_notes")).toBe(1);

    await page.getByLabel(/Type DELETE to confirm/u).fill("DELETE");
    await page.getByRole("button", { name: "Permanently delete my account" }).click();

    await page.waitForURL(/\/sign-in\?notice=account-deleted/u);
    expect(await userExists(userId)).toBe(false);
    // Row removal (bookmarks, notes, profile) is covered by the pgTAP delete-account test; here the account must be gone.

    // The session is gone and the credentials no longer work.
    expect((await page.request.get("/account/export")).status()).toBe(401);
    await page.goto("/sign-in");
    await page.getByLabel("Email", { exact: true }).first().fill(throwaway.email);
    await page.getByLabel("Password", { exact: true }).first().fill(throwaway.password);
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(page).toHaveURL(/error=credentials/u);
  });

  test("deleting one account leaves other users' data untouched", async ({ page }) => {
    const a = seedUsers.a;
    const aBookmarksBefore = await countOwnRows(a.email, a.password, "bookmarks");
    await signInThroughUi(page, throwaway.email, throwaway.password);

    await page.getByLabel(/Type DELETE to confirm/u).fill("DELETE");
    await page.getByRole("button", { name: "Permanently delete my account" }).click();
    await page.waitForURL(/\/sign-in\?notice=account-deleted/u);

    expect(await countOwnRows(a.email, a.password, "bookmarks")).toBe(aBookmarksBefore);
    expect(aBookmarksBefore).toBe(3);
  });
});
