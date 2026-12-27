import { beforeEach, describe, expect, it, vi } from "vitest";

const { createClient, flags } = vi.hoisted(() => ({
  createClient: vi.fn(),
  flags: { accountProfile: true, bookmarks: true, notes: true } as Record<string, boolean>,
}));

vi.mock("next/navigation", () => ({
  redirect: (location: string) => {
    throw new Error(`REDIRECT:${location}`);
  },
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({ createClient }));
vi.mock("@/lib/features/features", () => ({ isFeatureEnabled: (name: string) => flags[name] ?? false }));

import { deleteBookmarkAction, deleteNoteAction, updateProfileAction } from "./personal-data";

const OWNER = "00000000-0000-4000-8000-0000000000a1";
const OTHER = "00000000-0000-4000-8000-0000000000b1";
const RECORD = "00000000-0000-4000-8000-0000000000c1";

function form(values: Record<string, string>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
}

/** Fake Supabase client whose lookup honours the `.eq("user_id", ...)` owner filter, like RLS would. */
function fakeClient(options: {
  user: { id: string } | null;
  rows?: Array<Record<string, unknown>>;
  authError?: unknown;
}) {
  const eqCalls: Array<[string, unknown]> = [];
  const rpc = vi.fn().mockResolvedValue({ error: null });
  const upsert = vi.fn().mockResolvedValue({ error: null });
  const query = {
    select: () => query,
    eq: (column: string, value: unknown) => {
      eqCalls.push([column, value]);
      return query;
    },
    maybeSingle: async () => {
      const filters = Object.fromEntries(eqCalls);
      const row = (options.rows ?? []).find((candidate) =>
        Object.entries(filters).every(([column, value]) => candidate[column] === value),
      );
      return { data: row ?? null, error: null };
    },
  };
  const client = {
    auth: {
      getUser: vi.fn().mockResolvedValue({ data: { user: options.user }, error: options.authError ?? null }),
    },
    from: vi.fn(() => ({ ...query, upsert })),
    rpc,
  };
  createClient.mockResolvedValue(client);
  return { client, rpc, upsert, eqCalls };
}

async function redirectOf(action: () => Promise<unknown>) {
  try {
    await action();
  } catch (error) {
    if (error instanceof Error && error.message.startsWith("REDIRECT:")) return error.message.slice(9);
    throw error;
  }
  return null;
}

describe("personal-data server actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "synthetic-test-key");
    Object.assign(flags, { accountProfile: true, bookmarks: true, notes: true });
  });

  it("rejects anonymous callers before touching personal data", async () => {
    const { client, rpc, upsert } = fakeClient({ user: null });

    expect(await redirectOf(() => deleteBookmarkAction(form({ id: RECORD })))).toBe("/sign-in?error=auth");
    expect(await redirectOf(() => deleteNoteAction(form({ id: RECORD })))).toBe("/sign-in?error=auth");
    expect(await redirectOf(() => updateProfileAction(form({ preferredLanguage: "en" })))).toBe(
      "/sign-in?error=auth",
    );

    expect(client.from).not.toHaveBeenCalled();
    expect(rpc).not.toHaveBeenCalled();
    expect(upsert).not.toHaveBeenCalled();
  });

  it("treats a failed session verification (expired or revoked) as signed out", async () => {
    const { client, rpc } = fakeClient({ user: { id: OWNER }, authError: new Error("session revoked") });

    expect(await redirectOf(() => deleteBookmarkAction(form({ id: RECORD })))).toBe("/sign-in?error=auth");

    expect(client.from).not.toHaveBeenCalled();
    expect(rpc).not.toHaveBeenCalled();
  });

  it("fails closed when Supabase is not configured", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    const { client } = fakeClient({ user: { id: OWNER } });

    expect(await redirectOf(() => deleteBookmarkAction(form({ id: RECORD })))).toBe("/sign-in?error=setup");
    expect(client.auth.getUser).not.toHaveBeenCalled();
  });

  it.each([
    ["bookmarks", () => deleteBookmarkAction(form({ id: RECORD })), "/bookmarks?error=feature-disabled"],
    ["notes", () => deleteNoteAction(form({ id: RECORD })), "/bookmarks?error=feature-disabled"],
    [
      "accountProfile",
      () => updateProfileAction(form({ preferredLanguage: "en" })),
      "/account?error=feature-disabled",
    ],
  ])("rejects direct %s action calls when the capability flag is off", async (flag, action, destination) => {
    flags[flag] = false;
    const { client } = fakeClient({ user: { id: OWNER }, rows: [{ id: RECORD, user_id: OWNER }] });

    expect(await redirectOf(action)).toBe(destination);
    expect(client.auth.getUser).not.toHaveBeenCalled();
    expect(client.from).not.toHaveBeenCalled();
  });

  it("rejects malformed record IDs and unsupported languages at the boundary", async () => {
    const { client, rpc } = fakeClient({ user: { id: OWNER } });

    expect(await redirectOf(() => deleteBookmarkAction(form({ id: "1 or 1=1" })))).toBe("/bookmarks?error=invalid");
    expect(await redirectOf(() => deleteNoteAction(form({ id: "x".repeat(5000) })))).toBe("/account?error=invalid");
    expect(await redirectOf(() => updateProfileAction(form({ preferredLanguage: "<script>" })))).toBe(
      "/account?error=profile",
    );

    expect(client.from).not.toHaveBeenCalled();
    expect(rpc).not.toHaveBeenCalled();
  });

  it("derives the owner from the verified session and ignores forged owner fields", async () => {
    const { rpc, eqCalls } = fakeClient({
      user: { id: OWNER },
      rows: [{ id: RECORD, user_id: OWNER, surah_number: 1, ayah_number: 2 }],
    });

    await deleteBookmarkAction(form({ id: RECORD, user_id: OTHER, owner_id: OTHER, p_owner_id: OTHER }));

    expect(eqCalls).toContainEqual(["user_id", OWNER]);
    expect(eqCalls).not.toContainEqual(["user_id", OTHER]);
    expect(rpc).toHaveBeenCalledOnce();
    expect(rpc.mock.calls[0]?.[1]).toMatchObject({ p_owner_id: OWNER, p_is_deleted: true });
  });

  it("does not reveal or mutate another user's bookmark or note", async () => {
    const owned = fakeClient({
      user: { id: OWNER },
      rows: [{ id: RECORD, user_id: OWNER, surah_number: 1, ayah_number: 1 }],
    });
    const ownedResult = await redirectOf(() => deleteBookmarkAction(form({ id: RECORD })));

    const foreign = fakeClient({
      user: { id: OWNER },
      rows: [{ id: RECORD, user_id: OTHER, surah_number: 1, ayah_number: 1 }],
    });
    const foreignResult = await redirectOf(() => deleteBookmarkAction(form({ id: RECORD })));
    const foreignNote = await redirectOf(() => deleteNoteAction(form({ id: RECORD })));

    expect(owned.rpc).toHaveBeenCalledOnce();
    expect(foreign.rpc).not.toHaveBeenCalled();
    // Same observable outcome for "not yours" and "does not exist": no enumeration signal.
    expect(foreignResult).toBe(ownedResult);
    expect(foreignNote).toBeNull();
  });

  it("writes the profile only under the session user's ID", async () => {
    const { upsert } = fakeClient({ user: { id: OWNER } });

    await updateProfileAction(form({ preferredLanguage: "en", id: OTHER, user_id: OTHER }));

    expect(upsert).toHaveBeenCalledOnce();
    expect(upsert.mock.calls[0]?.[0]).toMatchObject({ id: OWNER });
    expect(JSON.stringify(upsert.mock.calls[0]?.[0])).not.toContain(OTHER);
  });
});
