import { expect, test } from "@playwright/test";
import {
  createThrowawayUser,
  openUserApi,
  queuedChanges,
  removeThrowawayUser,
  seedUsers,
  signInThroughUi,
  waitForApi,
} from "./helpers";

/**
 * ADR-020, step 2, end to end against the local Supabase stack: a note that another device changed is not removed or
 * overwritten by a stale offline edit. The real client, the real PostgREST and the real `sync_note` function; the
 * "other device" is a direct call to `sync_note` with the user's own session. Throwaway user only.
 */
test.beforeAll(async () => {
  await waitForApi(seedUsers.a.email, seedUsers.a.password);
});

interface NoteRow {
  client_id: string;
  surah_number: number;
  ayah_number: number;
  content: string;
  sync_operation_id: string;
  is_deleted: boolean;
}

test.describe("note conflicts", () => {
  const stamp = Date.now();
  const user = { email: `conflict-${stamp}@example.test`, password: `Conflict-${stamp}-pw!` };
  let userId = "";

  test.beforeEach(async () => {
    userId = await createThrowawayUser(user.email, user.password);
  });

  test.afterEach(async () => {
    await removeThrowawayUser(userId);
  });

  test("a delete made offline does not remove a note another device edited meanwhile", async ({ page }) => {
    const api = await openUserApi(user.email, user.password);
    await signInThroughUi(page, user.email, user.password);
    await page.goto("/surah/1");
    await page.getByRole("button", { name: /^Notes \(/u }).first().click();
    await page.getByLabel("Add a private note").first().fill("written here");
    await page.getByRole("button", { name: "Save note" }).first().click();
    await expect.poll(async () => (await api.rows<NoteRow>("user_notes")).length, { timeout: 15_000 }).toBe(1);
    await expect.poll(() => queuedChanges(page, userId), { timeout: 15_000 }).toBe(0);
    const [created] = await api.rows<NoteRow>("user_notes");
    expect(created?.content).toBe("written here");

    // This device goes offline and deletes the note; the delete is based on the version it last saw.
    await page.context().setOffline(true);
    await page.getByRole("button", { name: "Delete note" }).first().click();
    await expect.poll(() => queuedChanges(page, userId), { timeout: 15_000 }).toBe(1);

    // Meanwhile another device edits that same version.
    await api.rpc("sync_note", {
      p_owner_id: userId,
      p_client_id: created?.client_id,
      p_surah_number: created?.surah_number,
      p_ayah_number: created?.ayah_number,
      p_content: "edited on another device",
      p_client_updated_at: new Date().toISOString(),
      p_sync_operation_id: crypto.randomUUID(),
      p_is_deleted: false,
      p_base_operation_id: created?.sync_operation_id,
    });

    await page.context().setOffline(false);
    await page.reload();
    await expect.poll(() => queuedChanges(page, userId), { timeout: 15_000 }).toBe(0);

    // The server version survived: the stale delete was not applied.
    const rows = await api.rows<NoteRow>("user_notes");
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ content: "edited on another device", is_deleted: false });

    // And the device shows it, instead of the note it deleted.
    await page.getByRole("button", { name: /^Notes \(/u }).first().click();
    await expect(page.getByText("edited on another device").first()).toBeVisible();

    // The reader is told, on the account page, and can dismiss it.
    await page.goto("/account");
    const section = page.getByRole("region", { name: "Needs your attention" });
    await expect(section).toBeVisible();
    await section.getByRole("button", { name: "Dismiss" }).click();
    await expect(section).toBeHidden();
  });
});
