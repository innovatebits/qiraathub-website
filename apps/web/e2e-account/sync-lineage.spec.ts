import { expect, test, type Page } from "@playwright/test";
import { createThrowawayUser, getOwnRows, removeThrowawayUser, seedUsers, signInThroughUi, waitForApi } from "./helpers";

/**
 * ADR-020, step 1, end to end against the local Supabase stack: an edit of a record the server already holds is sent
 * with the version it was based on, through the real client and the real PostgREST, and the server still applies it.
 * Throwaway user only, so the seed users' data is never changed.
 */
test.beforeAll(async () => {
  await waitForApi(seedUsers.a.email, seedUsers.a.password);
});

/** Number of queued changes on this device for the owner. */
async function queuedChanges(page: Page, ownerId: string) {
  return page.evaluate(async (owner) => {
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("qiraathub-offline-v1");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const count = await new Promise<number>((resolve, reject) => {
      const request = database.transaction("outbox", "readonly").objectStore("outbox").index("byOwnerId").count(owner);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    database.close();
    return count;
  }, ownerId);
}

interface BookmarkRow {
  sync_operation_id: string;
  is_deleted: boolean;
}

test.describe("lineage of edits", () => {
  const stamp = Date.now();
  const user = { email: `lineage-${stamp}@example.test`, password: `Lineage-${stamp}-pw!` };
  let userId = "";

  test.beforeEach(async () => {
    userId = await createThrowawayUser(user.email, user.password);
  });

  test.afterEach(async () => {
    await removeThrowawayUser(userId);
  });

  test("a later edit of a synced bookmark carries the version it was based on and is applied", async ({ page }) => {
    const sent: Record<string, unknown>[] = [];
    await page.route("**/rest/v1/rpc/sync_bookmark*", async (route) => {
      sent.push(route.request().postDataJSON() as Record<string, unknown>);
      await route.continue();
    });

    await signInThroughUi(page, user.email, user.password);
    await page.goto("/surah/1");
    await page.getByRole("button", { name: "Save bookmark" }).first().click();
    await expect.poll(async () => (await getOwnRows<BookmarkRow>(user.email, user.password, "bookmarks")).length, { timeout: 15_000 }).toBe(1);
    const [created] = await getOwnRows<BookmarkRow>(user.email, user.password, "bookmarks");
    expect(created?.is_deleted).toBe(false);
    // The device must have processed the server reply too, or the next edit would still be based on the create.
    await expect.poll(() => queuedChanges(page, userId), { timeout: 15_000 }).toBe(0);
    expect(sent[0]).not.toHaveProperty("p_base_operation_id"); // a create has no base

    // Offline, the app saves locally and sends nothing; this is deterministic, unlike aborting one request.
    await page.context().setOffline(true);
    await page.getByRole("button", { name: "Remove bookmark" }).first().click();
    // The status text appears before the write finishes, so wait for the change to be in the device queue.
    await expect.poll(() => queuedChanges(page, userId), { timeout: 15_000 }).toBe(1);
    await page.context().setOffline(false);
    await page.reload();

    await expect.poll(async () => (await getOwnRows<BookmarkRow>(user.email, user.password, "bookmarks"))[0]?.is_deleted, { timeout: 15_000 }).toBe(true);
    const edit = sent.at(-1);
    expect(edit).toMatchObject({ p_base_operation_id: created?.sync_operation_id, p_is_deleted: true });
  });
});
