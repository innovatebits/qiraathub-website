import { expect, type Page } from "@playwright/test";

/** Local Supabase only (enforced by playwright.account.config.ts). */
export const SUPABASE_URL = process.env.SUPABASE_E2E_URL ?? "http://127.0.0.1:54321";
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
  await page.waitForURL(/\/account/u);
  await expect(page.getByText(email)).toBeVisible();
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

/** Counts a user's rows in a table using the secret key (bypasses RLS; for verification only). */
export async function countRows(table: string, userId: string, column = "user_id"): Promise<number> {
  const response = await fetch(`${SUPABASE_URL}/rest/v1/${table}?${column}=eq.${userId}&select=${column}`, {
    headers: { ...adminHeaders(), Prefer: "count=exact" },
  });
  if (!response.ok) throw new Error(`Could not count ${table}: ${response.status}`);
  return ((await response.json()) as unknown[]).length;
}

/** Inserts a bookmark and a note as the user (through the public API with the user's own session). */
export async function addUserData(email: string, password: string, userId: string): Promise<void> {
  const tokenResponse = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: { apikey: PUBLISHABLE_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  if (!tokenResponse.ok) throw new Error(`Could not sign in throwaway user: ${tokenResponse.status}`);
  const { access_token: token } = (await tokenResponse.json()) as { access_token: string };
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
  if (!bookmark.ok || !note.ok) throw new Error(`Could not add throwaway data: ${bookmark.status}/${note.status}`);
}
