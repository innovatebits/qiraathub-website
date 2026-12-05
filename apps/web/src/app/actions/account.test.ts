import { afterEach, describe, expect, it, vi } from "vitest";

const { createClient } = vi.hoisted(() => ({ createClient: vi.fn() }));

vi.mock("../../lib/supabase/server", () => ({ createClient }));

import { deleteAccountAction } from "./account";

describe("account deletion", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.clearAllMocks();
  });

  it("keeps authenticated deletion available when optional profile preferences are disabled", async () => {
    vi.stubEnv("NEXT_PUBLIC_FEATURE_ACCOUNT_PROFILE", "false");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "synthetic-test-key");
    const rpc = vi.fn().mockResolvedValue({ error: null });
    const signOut = vi.fn().mockResolvedValue({ error: null });
    createClient.mockResolvedValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({ data: { user: { id: "synthetic-user" } }, error: null }),
        signOut,
      },
      rpc,
    });
    const formData = new FormData();
    formData.set("confirmation", "DELETE");

    const result = await deleteAccountAction({ status: "idle" }, formData);

    expect(result).toEqual({ status: "deleted" });
    expect(rpc).toHaveBeenCalledWith("delete_my_account");
    expect(signOut).toHaveBeenCalledOnce();
  });

  it("still requires a signed-in user before deleting account data", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "synthetic-test-key");
    createClient.mockResolvedValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({ data: { user: null }, error: null }),
      },
    });
    const formData = new FormData();
    formData.set("confirmation", "DELETE");

    const result = await deleteAccountAction({ status: "idle" }, formData);

    expect(result.status).toBe("error");
    expect(result.message).toMatch(/Sign in again/u);
  });
});