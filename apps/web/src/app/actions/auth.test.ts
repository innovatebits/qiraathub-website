import { beforeEach, describe, expect, it, vi } from "vitest";

const { createClient, flags, clientIpHeader } = vi.hoisted(() => ({
  createClient: vi.fn(),
  flags: {} as Record<string, boolean>,
  clientIpHeader: { value: null as string | null },
}));

vi.mock("next/navigation", () => ({
  redirect: (location: string) => {
    throw new Error(`REDIRECT:${location}`);
  },
}));
vi.mock("@/lib/supabase/server", () => ({ createClient }));
vi.mock("next/headers", () => ({
  headers: async () =>
    new Headers(clientIpHeader.value ? { "cf-connecting-ip": clientIpHeader.value } : {}),
}));
vi.mock("@/lib/features/features", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/features/features")>()),
  isFeatureEnabled: (name: string) => flags[name] ?? false,
  featureFlags: new Proxy({}, { get: (_target, name: string) => flags[name] ?? false }),
}));

import { RATE_LIMITS, resetRateLimitsForTests } from "@/lib/platform/rate-limit";
import {
  sendEmailOtpAction,
  sendMagicLinkAction,
  sendPasswordResetAction,
  signInWithPasswordAction,
  signInWithProviderAction,
  signUpWithPasswordAction,
  updatePasswordAction,
  verifyEmailOtpAction,
} from "./auth";

const ALL_METHODS = [
  "authEmailPassword",
  "authPasswordReset",
  "authEmailOtp",
  "authMagicLink",
  "authGoogle",
  "authMicrosoft",
  "authFacebook",
];

function form(values: Record<string, string>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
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

function authClient(overrides: Record<string, unknown> = {}) {
  const auth = {
    signInWithPassword: vi.fn().mockResolvedValue({ error: null }),
    signUp: vi.fn().mockResolvedValue({ data: { session: null }, error: null }),
    signInWithOtp: vi.fn().mockResolvedValue({ error: null }),
    verifyOtp: vi.fn().mockResolvedValue({ error: null }),
    resetPasswordForEmail: vi.fn().mockResolvedValue({ error: null }),
    signInWithOAuth: vi.fn().mockResolvedValue({ data: { url: "https://provider.example/authorize" }, error: null }),
    getUser: vi.fn().mockResolvedValue({ data: { user: null }, error: null }),
    updateUser: vi.fn().mockResolvedValue({ error: null }),
    ...overrides,
  };
  createClient.mockResolvedValue({ auth });
  return auth;
}

describe("authentication server actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetRateLimitsForTests();
    clientIpHeader.value = null;
    for (const name of ALL_METHODS) flags[name] = false;
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "synthetic-test-key");
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://app.example.test");
  });

  it("fails closed server-side for every method whose flag is off, without calling Supabase", async () => {
    const auth = authClient();
    const data = form({
      email: "user@example.test",
      password: "synthetic-password",
      token: "123456",
      provider: "google",
    });
    const actions = [
      signInWithPasswordAction,
      signUpWithPasswordAction,
      sendEmailOtpAction,
      verifyEmailOtpAction,
      sendMagicLinkAction,
      sendPasswordResetAction,
      updatePasswordAction,
      signInWithProviderAction,
    ];

    const results = [];
    for (const action of actions) results.push(await redirectOf(() => action(data)));

    expect(results).toEqual(Array(actions.length).fill("/sign-in?error=method-disabled"));
    expect(createClient).not.toHaveBeenCalled();
    for (const fn of Object.values(auth)) expect(fn).not.toHaveBeenCalled();
  });

  it("keeps methods independent: enabling one does not enable the others", async () => {
    flags.authMagicLink = true;
    authClient();
    const data = form({ email: "user@example.test", token: "123456" });

    expect(await redirectOf(() => sendMagicLinkAction(data))).toBe("/sign-in?notice=magic-link-sent");
    expect(await redirectOf(() => sendEmailOtpAction(data))).toBe("/sign-in?error=method-disabled");
    expect(await redirectOf(() => verifyEmailOtpAction(data))).toBe("/sign-in?error=method-disabled");
  });

  it("requires both password-reset and email/password flags for recovery", async () => {
    flags.authPasswordReset = true;
    const auth = authClient();

    expect(await redirectOf(() => sendPasswordResetAction(form({ email: "user@example.test" })))).toBe(
      "/sign-in?error=method-disabled",
    );
    expect(auth.resetPasswordForEmail).not.toHaveBeenCalled();
  });

  it("rejects unknown or disabled OAuth providers and never forwards attacker-chosen providers", async () => {
    flags.authGoogle = true;
    const auth = authClient();

    expect(await redirectOf(() => signInWithProviderAction(form({ provider: "github" })))).toBe(
      "/sign-in?error=method-disabled",
    );
    expect(await redirectOf(() => signInWithProviderAction(form({ provider: "facebook" })))).toBe(
      "/sign-in?error=method-disabled",
    );
    expect(auth.signInWithOAuth).not.toHaveBeenCalled();

    expect(await redirectOf(() => signInWithProviderAction(form({ provider: "google" })))).toBe(
      "https://provider.example/authorize",
    );
    expect(auth.signInWithOAuth).toHaveBeenCalledWith({
      provider: "google",
      options: { redirectTo: "https://app.example.test/auth/callback" },
    });
  });

  it("validates input before contacting Supabase", async () => {
    flags.authEmailPassword = true;
    flags.authEmailOtp = true;
    const auth = authClient();

    expect(await redirectOf(() => signInWithPasswordAction(form({ email: "not-an-email", password: "x" })))).toBe(
      "/sign-in?error=invalid-input",
    );
    expect(
      await redirectOf(() => signUpWithPasswordAction(form({ email: "user@example.test", password: "short" }))),
    ).toBe("/sign-in?error=invalid-input");
    expect(
      await redirectOf(() => verifyEmailOtpAction(form({ email: "user@example.test", token: "12ab" }))),
    ).toBe("/sign-in?error=invalid-input");
    expect(
      await redirectOf(() => sendEmailOtpAction(form({ email: `${"a".repeat(250)}@example.test` }))),
    ).toBe("/sign-in?error=invalid-input");

    expect(auth.signInWithPassword).not.toHaveBeenCalled();
    expect(auth.signUp).not.toHaveBeenCalled();
    expect(auth.verifyOtp).not.toHaveBeenCalled();
    expect(auth.signInWithOtp).not.toHaveBeenCalled();
  });

  it("gives one non-enumerating error for wrong password and unknown email, and a safe OTP error", async () => {
    flags.authEmailPassword = true;
    flags.authEmailOtp = true;
    authClient({
      signInWithPassword: vi.fn().mockResolvedValue({ error: { message: "Invalid login credentials" } }),
      verifyOtp: vi.fn().mockResolvedValue({ error: { message: "Token has expired or is invalid" } }),
    });

    const known = await redirectOf(() =>
      signInWithPasswordAction(form({ email: "known@example.test", password: "wrong-password" })),
    );
    const unknown = await redirectOf(() =>
      signInWithPasswordAction(form({ email: "unknown@example.test", password: "wrong-password" })),
    );
    expect(known).toBe("/sign-in?error=credentials");
    expect(unknown).toBe(known);
    expect(
      await redirectOf(() => verifyEmailOtpAction(form({ email: "user@example.test", token: "123456" }))),
    ).toBe("/sign-in?error=otp");
  });

  it("fails safely when the auth provider is unavailable", async () => {
    flags.authEmailPassword = true;
    createClient.mockRejectedValue(new Error("network down"));

    expect(
      await redirectOf(() =>
        signInWithPasswordAction(form({ email: "user@example.test", password: "synthetic-password" })),
      ),
    ).toBe("/sign-in?error=credentials");
  });

  describe("rate limiting", () => {
    const rateLimit = { status: 429, code: "over_email_send_rate_limit", name: "AuthApiError", message: "user@example.test throttled" };

    it.each([
      ["sign-up", "authEmailPassword", () => signUpWithPasswordAction(form({ email: "user@example.test", password: "synthetic-password" })), { signUp: vi.fn().mockResolvedValue({ data: { session: null }, error: rateLimit }) }],
      ["email OTP", "authEmailOtp", () => sendEmailOtpAction(form({ email: "user@example.test" })), { signInWithOtp: vi.fn().mockResolvedValue({ error: rateLimit }) }],
      ["magic link", "authMagicLink", () => sendMagicLinkAction(form({ email: "user@example.test" })), { signInWithOtp: vi.fn().mockResolvedValue({ error: rateLimit }) }],
      ["password reset", "authPasswordReset", () => sendPasswordResetAction(form({ email: "user@example.test" })), { resetPasswordForEmail: vi.fn().mockResolvedValue({ error: rateLimit }) }],
      ["password sign-in", "authEmailPassword", () => signInWithPasswordAction(form({ email: "user@example.test", password: "synthetic-password" })), { signInWithPassword: vi.fn().mockResolvedValue({ error: rateLimit }) }],
    ])("shows a distinct message when %s is rate limited, and logs only the code", async (_name, flag, action, overrides) => {
      flags[flag] = true;
      flags.authEmailPassword = true;
      authClient(overrides);
      const log = vi.spyOn(console, "error").mockImplementation(() => undefined);

      expect(await redirectOf(action)).toBe("/sign-in?error=rate-limit");

      expect(log).toHaveBeenCalledOnce();
      const logged = JSON.stringify(log.mock.calls[0]);
      expect(logged).toContain("over_email_send_rate_limit");
      expect(logged).not.toContain("user@example.test");
      expect(logged).not.toContain("synthetic-password");
      log.mockRestore();
    });

    it("keeps the original error code for ordinary failures", async () => {
      flags.authEmailPassword = true;
      authClient({ signUp: vi.fn().mockResolvedValue({ data: { session: null }, error: { status: 422, code: "weak_password" } }) });
      const log = vi.spyOn(console, "error").mockImplementation(() => undefined);

      expect(
        await redirectOf(() => signUpWithPasswordAction(form({ email: "user@example.test", password: "synthetic-password" }))),
      ).toBe("/sign-in?error=signup");
      log.mockRestore();
    });
  });

  it("uses the configured callback origin and never an attacker-supplied redirect", async () => {
    flags.authMagicLink = true;
    const auth = authClient();

    await redirectOf(() =>
      sendMagicLinkAction(
        form({ email: "user@example.test", redirectTo: "https://evil.example", next: "https://evil.example" }),
      ),
    );

    expect(auth.signInWithOtp).toHaveBeenCalledWith({
      email: "user@example.test",
      options: { emailRedirectTo: "https://app.example.test/auth/callback", shouldCreateUser: true },
    });
  });

  it("refuses a password update without a verified session", async () => {
    flags.authEmailPassword = true;
    flags.authPasswordReset = true;
    const auth = authClient();

    expect(await redirectOf(() => updatePasswordAction(form({ password: "a-new-password" })))).toBe(
      "/sign-in?error=auth",
    );
    expect(auth.updateUser).not.toHaveBeenCalled();
  });

  it("updates the password for a verified recovery session", async () => {
    flags.authEmailPassword = true;
    flags.authPasswordReset = true;
    const auth = authClient({
      getUser: vi.fn().mockResolvedValue({ data: { user: { id: "synthetic" } }, error: null }),
    });

    expect(await redirectOf(() => updatePasswordAction(form({ password: "a-new-password" })))).toBe(
      "/account?notice=password-updated",
    );
    expect(auth.updateUser).toHaveBeenCalledWith({ password: "a-new-password" });
  });
});

describe("credential rate limiting is failure-counted (ADR-025 amendment)", () => {
  beforeEach(() => {
    resetRateLimitsForTests();
    clientIpHeader.value = "203.0.113.7";
    flags.authEmailPassword = true;
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "synthetic-test-key");
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://app.example.test");
  });

  const credentials = () =>
    form({ email: "user@example.test", password: "synthetic-password" });

  it("allows many successful sign-ins from one IP", async () => {
    const auth = authClient();
    for (let attempt = 0; attempt < 25; attempt += 1) {
      expect(await redirectOf(() => signInWithPasswordAction(credentials()))).toBe("/account");
    }
    expect(auth.signInWithPassword).toHaveBeenCalledTimes(25);
  });

  it("blocks after repeated failures, before calling Supabase again", async () => {
    const auth = authClient({
      signInWithPassword: vi
        .fn()
        .mockResolvedValue({ error: { message: "Invalid login credentials" } }),
    });
    for (let failure = 0; failure < RATE_LIMITS.authPassword.limit; failure += 1) {
      expect(await redirectOf(() => signInWithPasswordAction(credentials()))).toBe(
        "/sign-in?error=credentials",
      );
    }
    expect(await redirectOf(() => signInWithPasswordAction(credentials()))).toBe(
      "/sign-in?error=rate-limit",
    );
    expect(auth.signInWithPassword).toHaveBeenCalledTimes(RATE_LIMITS.authPassword.limit);
  });

  it("a success clears earlier failures", async () => {
    const signIn = vi
      .fn()
      .mockResolvedValue({ error: { message: "Invalid login credentials" } });
    authClient({ signInWithPassword: signIn });
    for (let failure = 0; failure < RATE_LIMITS.authPassword.limit - 1; failure += 1) {
      await redirectOf(() => signInWithPasswordAction(credentials()));
    }
    signIn.mockResolvedValue({ error: null });
    expect(await redirectOf(() => signInWithPasswordAction(credentials()))).toBe("/account");
    signIn.mockResolvedValue({ error: { message: "Invalid login credentials" } });
    for (let failure = 0; failure < RATE_LIMITS.authPassword.limit - 1; failure += 1) {
      expect(await redirectOf(() => signInWithPasswordAction(credentials()))).toBe(
        "/sign-in?error=credentials",
      );
    }
  });
});
