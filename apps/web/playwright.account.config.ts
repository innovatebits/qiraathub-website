import { defineConfig, devices } from "@playwright/test";
import { featureFlagEnv } from "./playwright.flags";

/**
 * Signed-in account flow tests (#26): sign-in, data export and account deletion against a REAL local
 * Supabase stack (Docker, `bun run supabase:start`) seeded by `supabase/seed.sql`.
 *
 * LOCAL STACK ONLY. The configuration refuses any Supabase URL that is not a loopback address so these
 * destructive tests can never run against a hosted project.
 *
 * Required environment (values come from `bun run supabase:status`; never use hosted keys):
 *   SUPABASE_E2E_PUBLISHABLE_KEY  local publishable key
 *   SUPABASE_E2E_SECRET_KEY       local secret key (used only to create and verify throwaway users)
 * Optional: SUPABASE_E2E_URL (default http://127.0.0.1:54421), PLAYWRIGHT_ACCOUNT_PORT (default 3102).
 */
const supabaseUrl = process.env.SUPABASE_E2E_URL ?? "http://127.0.0.1:54421";
const loopback = new Set(["127.0.0.1", "localhost", "[::1]"]);
if (!loopback.has(new URL(supabaseUrl).hostname)) {
  throw new Error("SUPABASE_E2E_URL must be a loopback address: account e2e tests run against local Supabase only.");
}
const publishableKey = process.env.SUPABASE_E2E_PUBLISHABLE_KEY;
if (!publishableKey || !process.env.SUPABASE_E2E_SECRET_KEY) {
  throw new Error(
    "Set SUPABASE_E2E_PUBLISHABLE_KEY and SUPABASE_E2E_SECRET_KEY from `bun run supabase:status` (local stack).",
  );
}

const portValue = process.env.PLAYWRIGHT_ACCOUNT_PORT ?? "3102";
if (!/^\d{1,5}$/u.test(portValue) || Number(portValue) < 1024 || Number(portValue) > 65535) {
  throw new Error("PLAYWRIGHT_ACCOUNT_PORT must be a valid TCP port from 1024 through 65535.");
}
const baseURL = `http://127.0.0.1:${portValue}`;

export default defineConfig({
  testDir: "./e2e-account",
  // Tests share one database and one deletes data, so run them one at a time.
  fullyParallel: false,
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL,
    // Retries are off for this suite (shared database, destructive tests), so keep a trace of any failure.
    trace: "retain-on-failure",
    ...devices["Desktop Chrome"],
  },
  webServer: {
    command: "bun run build && bun run start",
    url: baseURL,
    reuseExistingServer: process.env.PLAYWRIGHT_REUSE_SERVER === "1",
    env: {
      ...featureFlagEnv(["AUTH_EMAIL_PASSWORD", "ACCOUNT_PROFILE", "BOOKMARKS", "NOTES", "READING_PROGRESS", "ACCOUNT_HUB", "READING_HISTORY", "LEARNING_PLANS"]),
      NEXT_PUBLIC_APP_URL: baseURL,
      NEXT_PUBLIC_SUPABASE_URL: supabaseUrl,
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: publishableKey,
      NEXT_PUBLIC_CF_ANALYTICS_TOKEN: "",
      TURNSTILE_SECRET_KEY: "",
      PLAYWRIGHT_NEXT_DIST_DIR: ".next-playwright-account",
      PORT: portValue,
    },
    timeout: 180_000,
  },
});
