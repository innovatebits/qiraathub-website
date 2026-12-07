import { beforeEach, describe, expect, it, vi } from "vitest";

const { createClient, exchangeCodeForSession } = vi.hoisted(() => ({
  createClient: vi.fn(),
  exchangeCodeForSession: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({ createClient }));

import { GET } from "./route";

const ORIGIN = "https://app.example.test";

async function call(query: string) {
  const response = await GET(new Request(`${ORIGIN}/auth/callback${query}`));
  return new URL(response.headers.get("location") ?? "");
}

describe("auth callback route", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "synthetic-test-key");
    exchangeCodeForSession.mockResolvedValue({ error: null });
    createClient.mockResolvedValue({ auth: { exchangeCodeForSession } });
  });

  it("exchanges a valid code and lands on /account", async () => {
    const location = await call("?code=synthetic-code");
    expect(location.href).toBe(`${ORIGIN}/account`);
    expect(exchangeCodeForSession).toHaveBeenCalledWith("synthetic-code");
  });

  it("only honours the recovery destination and ignores open-redirect attempts", async () => {
    expect((await call("?code=c&next=/reset-password")).href).toBe(`${ORIGIN}/reset-password`);
    for (const next of ["https://evil.example", "//evil.example", "/\\evil.example", "/account/../../evil"]) {
      const location = await call(`?code=c&next=${encodeURIComponent(next)}`);
      expect(location.origin).toBe(ORIGIN);
      expect(location.pathname).toBe("/account");
    }
  });

  it("rejects a missing, invalid, expired or replayed code without creating a session", async () => {
    expect((await call("")).href).toBe(`${ORIGIN}/sign-in?error=oauth`);
    expect(exchangeCodeForSession).not.toHaveBeenCalled();

    exchangeCodeForSession.mockResolvedValue({ error: { message: "invalid flow state" } });
    expect((await call("?code=replayed")).href).toBe(`${ORIGIN}/sign-in?error=oauth`);

    exchangeCodeForSession.mockRejectedValue(new Error("provider unavailable"));
    expect((await call("?code=unavailable")).href).toBe(`${ORIGIN}/sign-in?error=oauth`);
  });

  it("handles a cancelled or denied provider consent as a safe error", async () => {
    const location = await call("?error=access_denied&code=ignored");
    expect(location.href).toBe(`${ORIGIN}/sign-in?error=oauth`);
    expect(exchangeCodeForSession).not.toHaveBeenCalled();
  });

  it("fails closed when Supabase is not configured", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    expect((await call("?code=c")).href).toBe(`${ORIGIN}/sign-in?error=setup`);
    expect(createClient).not.toHaveBeenCalled();
  });
});
