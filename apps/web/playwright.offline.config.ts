import { defineConfig, devices } from "@playwright/test";
import { featureFlagEnv } from "./playwright.flags";

/**
 * Offline end-to-end tests (issue #11).
 *
 * The offline flag is build-time (ADR-005), so this needs its own build and server on a separate port and dist
 * directory; it never collides with the default flag-off run. Supabase is pointed at a closed loopback port so no
 * test can reach a real project, and the "Supabase unavailable" scenario is real. Nothing leaves the machine.
 * Local behavior only: these tests do not replace a check in a normal browser with real network loss.
 */
const portValue = process.env.PLAYWRIGHT_OFFLINE_PORT ?? "3103";
if (!/^\d{1,5}$/u.test(portValue) || Number(portValue) < 1024 || Number(portValue) > 65535) {
  throw new Error("PLAYWRIGHT_OFFLINE_PORT must be a valid TCP port from 1024 through 65535.");
}
const baseURL = `http://127.0.0.1:${portValue}`;

export default defineConfig({
  testDir: "./e2e-offline",
  // Each test gets its own browser context, so service workers and caches are isolated.
  fullyParallel: true,
  workers: process.env.CI ? 2 : 4,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL,
    trace: "on-first-retry",
    ...devices["Desktop Chrome"],
    serviceWorkers: "allow",
  },
  webServer: {
    command: "bun run build && bun run start",
    url: baseURL,
    reuseExistingServer: process.env.PLAYWRIGHT_REUSE_SERVER === "1",
    env: {
      ...featureFlagEnv(["OFFLINE", "BOOKMARKS", "AUTH_EMAIL_PASSWORD"]),
      NEXT_PUBLIC_APP_URL: baseURL,
      NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:9",
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "synthetic-offline-test-key",
      NEXT_PUBLIC_CF_ANALYTICS_TOKEN: "",
      TURNSTILE_SECRET_KEY: "",
      PLAYWRIGHT_NEXT_DIST_DIR: ".next-playwright-offline",
      PORT: portValue,
    },
    timeout: 120_000,
  },
});
