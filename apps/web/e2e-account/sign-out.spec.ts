import { expect, test, type Page } from "@playwright/test";
import {
  addUserData,
  countOwnRows,
  createThrowawayUser,
  removeThrowawayUser,
  signInThroughUi,
  waitForApi,
  seedUsers,
} from "./helpers";

/**
 * Sign-out and this device's copy of the user's personal data (ADR-019, decision 3, sign-out), in a real browser
 * against the local Supabase stack. Throwaway users only, so the seed users' data is never changed.
 */
test.beforeAll(async () => {
  await waitForApi(seedUsers.a.email, seedUsers.a.password);
});

async function localCounts(page: Page, ownerId: string) {
  return page.evaluate(async (owner) => {
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("qiraathub-offline-v1");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const count = (store: string) =>
      new Promise<number>((resolve, reject) => {
        const objectStore = database.transaction(store, "readonly").objectStore(store);
        const request = store === "progress" ? objectStore.count(owner) : objectStore.index("byOwnerId").count(owner);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
    const counts = {
      bookmarks: await count("bookmarks"),
      notes: await count("notes"),
      progress: await count("progress"),
      outbox: await count("outbox"),
    };
    database.close();
    return counts;
  }, ownerId);
}

/** Saves a bookmark on ayah 1 while the sync RPC is blocked, so it stays queued on the device. */
async function queueOneChange(page: Page) {
  await page.route("**/rest/v1/rpc/sync_bookmark*", (route) => route.abort());
  await page.goto("/surah/1");
  const save = page.getByRole("button", { name: "Bookmark ayah 1" });
  await expect(save).toBeEnabled();
  await save.click();
  const remove = page.getByRole("button", { name: "Remove bookmark from ayah 1" });
  await expect(remove).toBeVisible();
  await expect(remove).toHaveAttribute("aria-pressed", "true");
}

test.describe("sign-out and local data", () => {
  const stamp = Date.now();
  const user = { email: `signout-${stamp}@example.test`, password: `SignOut-${stamp}-pw!` };
  let userId = "";

  test.beforeEach(async () => {
    userId = await createThrowawayUser(user.email, user.password);
  });

  test.afterEach(async () => {
    await removeThrowawayUser(userId);
  });

  test("clears this device's copy when nothing is waiting to sync", async ({ page }) => {
    await addUserData(user.email, user.password, userId);
    await signInThroughUi(page, user.email, user.password);
    await page.goto("/surah/1");
    await expect.poll(async () => (await localCounts(page, userId)).bookmarks, { timeout: 15_000 }).toBeGreaterThan(0);
    expect((await localCounts(page, userId)).outbox).toBe(0);

    await page.goto("/account");
    await page.getByRole("button", { name: "Sign out" }).click();
    await page.waitForURL((url) => url.pathname.startsWith("/sign-in"));

    expect(await localCounts(page, userId)).toEqual({ bookmarks: 0, notes: 0, progress: 0, outbox: 0 });
  });

  test("asks before signing out with changes waiting, and Cancel changes nothing", async ({ page }) => {
    await signInThroughUi(page, user.email, user.password);
    await queueOneChange(page);
    await page.goto("/account");

    await page.getByRole("button", { name: "Sign out" }).click();

    await expect(page.getByText(/1 change hasn.t been saved to your account/u)).toBeVisible();
    await page.getByRole("button", { name: "Cancel" }).click();
    await expect(page.getByRole("button", { name: "Sign out", exact: true })).toBeVisible();
    expect(page.url()).toContain("/profile");
    expect((await localCounts(page, userId)).outbox).toBe(1);
  });

  test("keeping the change signs out, leaves it on the device, and it syncs at the next sign-in", async ({ page }) => {
    await signInThroughUi(page, user.email, user.password);
    await queueOneChange(page);
    await page.goto("/account");

    await page.getByRole("button", { name: "Sign out" }).click();
    await page.getByRole("button", { name: /Sign out and keep it on this device/u }).click();
    await page.waitForURL((url) => url.pathname.startsWith("/sign-in"));

    expect(await localCounts(page, userId)).toMatchObject({ bookmarks: 1, outbox: 1 });
    expect(await countOwnRows(user.email, user.password, "bookmarks")).toBe(0);

    await page.unroute("**/rest/v1/rpc/sync_bookmark*");
    await signInThroughUi(page, user.email, user.password);
    await page.goto("/surah/1");
    await expect.poll(async () => (await localCounts(page, userId)).outbox, { timeout: 15_000 }).toBe(0);
    expect(await countOwnRows(user.email, user.password, "bookmarks")).toBe(1);
  });

  test("discarding needs a second confirmation, then signs out and removes the change everywhere", async ({ page }) => {
    await signInThroughUi(page, user.email, user.password);
    await queueOneChange(page);
    await page.goto("/account");

    await page.getByRole("button", { name: "Sign out" }).click();
    await page.getByRole("button", { name: /Sign out and discard it/u }).click();
    await expect(page.getByText("Discard 1 change?")).toBeVisible();
    await page.getByRole("button", { name: "Back" }).click();
    expect((await localCounts(page, userId)).outbox).toBe(1);

    await page.getByRole("button", { name: /Sign out and discard it/u }).click();
    await page.getByRole("button", { name: "Yes, discard and sign out" }).click();
    await page.waitForURL((url) => url.pathname.startsWith("/sign-in"));

    expect(await localCounts(page, userId)).toEqual({ bookmarks: 0, notes: 0, progress: 0, outbox: 0 });
    expect(await countOwnRows(user.email, user.password, "bookmarks")).toBe(0);
  });

  test("sync now, then sign out saves the change to the account and clears the device", async ({ page }) => {
    await signInThroughUi(page, user.email, user.password);
    await queueOneChange(page);
    await page.goto("/account");
    await page.unroute("**/rest/v1/rpc/sync_bookmark*");

    await page.getByRole("button", { name: "Sign out" }).click();
    await page.getByRole("button", { name: "Sync now, then sign out" }).click();
    await page.waitForURL((url) => url.pathname.startsWith("/sign-in"));

    expect(await localCounts(page, userId)).toEqual({ bookmarks: 0, notes: 0, progress: 0, outbox: 0 });
    expect(await countOwnRows(user.email, user.password, "bookmarks")).toBe(1);
  });

  test("a failed sync keeps the user signed in with the change still queued", async ({ page }) => {
    await signInThroughUi(page, user.email, user.password);
    await queueOneChange(page);
    await page.goto("/account");
    // The RPC route from queueOneChange does not persist across navigation in every case; block it again.
    await page.route("**/rest/v1/rpc/sync_bookmark*", (route) => route.abort());

    await page.getByRole("button", { name: "Sign out" }).click();
    await page.getByRole("button", { name: "Sync now, then sign out" }).click();

    await expect(page.getByText("We couldn’t save everything right now. Nothing was lost.")).toBeVisible();
    expect(page.url()).toContain("/profile");
    expect((await localCounts(page, userId)).outbox).toBe(1);
  });

  test("offline: says sign-out needs a connection, keeps the change, stays signed in, and works once back online", async ({ page, context }) => {
    await signInThroughUi(page, user.email, user.password);
    await queueOneChange(page);
    await page.goto("/account");
    await context.setOffline(true);

    await page.getByRole("button", { name: "Sign out" }).click();

    await expect(page.getByText("You’re offline, so you can’t sign out right now.")).toBeVisible();
    await expect(page.getByText(/safe on this device and will sync when you.re back online/u)).toBeVisible();
    await page.getByRole("button", { name: "OK" }).click();
    expect(page.url()).toContain("/profile");
    expect((await localCounts(page, userId)).outbox).toBe(1);

    // Back online the same button works, and the change is offered as usual.
    await context.setOffline(false);
    await page.getByRole("button", { name: "Sign out" }).click();
    await expect(page.getByText(/1 change hasn.t been saved to your account/u)).toBeVisible();
  });
});
