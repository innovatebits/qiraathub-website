import { expect, type Page } from "@playwright/test";

/** Local Supabase only (enforced by playwright.account.config.ts). */
export const SUPABASE_URL = process.env.SUPABASE_E2E_URL ?? "http://127.0.0.1:54421";
const PUBLISHABLE_KEY = process.env.SUPABASE_E2E_PUBLISHABLE_KEY ?? "";
const SECRET_KEY = process.env.SUPABASE_E2E_SECRET_KEY ?? "";

/** Synthetic users from supabase/seed.sql. The passwords are published there and valid only on the local stack. */
export const seedUsers = {
  a: { email: "seed-a@example.test", password: "LocalSeed-A-2026!" },
  b: { email: "seed-b@example.test", password: "LocalSeed-B-2026!" },
} as const;

export async function signInThroughUi(page: Page, email: string, password: string) {
  await page.goto("/sign-in");
  await page.getByLabel("Email", { exact: true }).first().fill(email);
  await page.getByLabel("Password", { exact: true }).first().fill(password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page.waitForURL(/\/profile/u);
  await expect(page.getByRole("main").getByText(email)).toBeVisible();
}

function adminHeaders() {
  return { apikey: SECRET_KEY, Authorization: `Bearer ${SECRET_KEY}`, "Content-Type": "application/json" };
}

/** Creates a confirmed throwaway user through the local admin API. Returns the user id. */
export async function createThrowawayUser(email: string, password: string): Promise<string> {
  const response = await fetch(`${SUPABASE_URL}/auth/v1/admin/users`, {
    method: "POST",
    headers: adminHeaders(),
    body: JSON.stringify({ email, password, email_confirm: true }),
  });
  if (!response.ok) throw new Error(`Could not create throwaway user: ${response.status}`);
  const user = (await response.json()) as { id: string };
  return user.id;
}

export async function userExists(userId: string): Promise<boolean> {
  const response = await fetch(`${SUPABASE_URL}/auth/v1/admin/users/${userId}`, { headers: adminHeaders() });
  return response.ok;
}

/** Deletes a throwaway user if it is still there (clean-up for tests that fail before deleting it). */
export async function removeThrowawayUser(userId: string): Promise<void> {
  await fetch(`${SUPABASE_URL}/auth/v1/admin/users/${userId}`, { method: "DELETE", headers: adminHeaders() });
}

async function sessionToken(email: string, password: string): Promise<string> {
  const response = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: { apikey: PUBLISHABLE_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  if (!response.ok) throw new Error(`Could not sign in ${email}: ${response.status} ${await response.text()}`);
  return ((await response.json()) as { access_token: string }).access_token;
}

/**
 * Counts the user's own rows through the public API with the user's own session (the same path the app uses).
 * The secret key is deliberately not used for table access: privileges for service_role on application tables
 * differ between Supabase CLI versions, and the app itself never relies on them.
 */
export async function countOwnRows(email: string, password: string, table: string): Promise<number> {
  const token = await sessionToken(email, password);
  const response = await fetch(`${SUPABASE_URL}/rest/v1/${table}?select=*`, {
    headers: { apikey: PUBLISHABLE_KEY, Authorization: `Bearer ${token}` },
  });
  if (!response.ok) throw new Error(`Could not count ${table}: ${response.status} ${await response.text()}`);
  return ((await response.json()) as unknown[]).length;
}

/** Waits until the local API answers authenticated table queries (PostgREST can lag right after `supabase start`). */
export async function waitForApi(email: string, password: string): Promise<void> {
  const deadline = Date.now() + 60_000;
  let last = "";
  while (Date.now() < deadline) {
    try {
      await countOwnRows(email, password, "bookmarks");
      return;
    } catch (error) {
      last = error instanceof Error ? error.message : String(error);
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
  }
  throw new Error(`Local Supabase API was not ready within 60s: ${last}`);
}
/** Inserts a bookmark and a note as the user (through the public API with the user's own session). */
export async function addUserData(email: string, password: string, userId: string): Promise<void> {
  const token = await sessionToken(email, password);
  const headers = { apikey: PUBLISHABLE_KEY, Authorization: `Bearer ${token}`, "Content-Type": "application/json" };

  const bookmark = await fetch(`${SUPABASE_URL}/rest/v1/bookmarks`, {
    method: "POST",
    headers,
    body: JSON.stringify({ user_id: userId, surah_number: 1, ayah_number: 1 }),
  });
  const note = await fetch(`${SUPABASE_URL}/rest/v1/user_notes`, {
    method: "POST",
    headers,
    body: JSON.stringify({ user_id: userId, surah_number: 1, ayah_number: 2, content: "Throwaway synthetic note." }),
  });
  if (!bookmark.ok || !note.ok) throw new Error(`Could not add throwaway data: ${bookmark.status} ${await bookmark.text()} / ${note.status} ${await note.text()}`);
}

/**
 * Reads and calls the API as one signed-in user with ONE password grant, for specs that poll. The local auth server
 * rate-limits sign-ins, and a poll that signed in on every attempt used up the allowance and made later specs flaky.
 */
export async function openUserApi(email: string, password: string) {
  const token = await sessionToken(email, password);
  const headers = { apikey: PUBLISHABLE_KEY, Authorization: `Bearer ${token}`, "Content-Type": "application/json" };
  return {
    async rows<Row = Record<string, unknown>>(table: string): Promise<Row[]> {
      const response = await fetch(`${SUPABASE_URL}/rest/v1/${table}?select=*`, { headers });
      if (!response.ok) throw new Error(`Could not read ${table}: ${response.status} ${await response.text()}`);
      return (await response.json()) as Row[];
    },
    /** What "another device" does in a test: call a database function with the user's own session. */
    async rpc<Result = unknown>(fn: string, args: Record<string, unknown>): Promise<Result> {
      const response = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}`, { method: "POST", headers, body: JSON.stringify(args) });
      if (!response.ok) throw new Error(`Could not call ${fn}: ${response.status} ${await response.text()}`);
      return (await response.json()) as Result;
    },
  };
}

/** Number of queued changes on this device for the owner (the outbox of the page's offline database). */
export async function queuedChanges(page: Page, ownerId: string) {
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
