import { defineConfig, devices } from "@playwright/test";
import { featureFlagEnv } from "./playwright.flags";

/**
 * Enabled-state end-to-end tests (issues #29-#33, #38).
 *
 * Feature flags are build-time (ADR-005), so the "flag on" behaviour needs its own build and server. This
 * config builds with the optional public-page flags and analytics ON, on a different port and dist directory,
 * so it never collides with the default flag-off run (`playwright.config.ts`).
 * The analytics token below is a syntactically valid, synthetic token; nothing is sent to Cloudflare because
 * the beacon request is blocked in the tests.
 */
const portValue = process.env.PLAYWRIGHT_ENABLED_PORT ?? "3101";
if (!/^\d{1,5}$/u.test(portValue) || Number(portValue) < 1024 || Number(portValue) > 65535) {
  throw new Error("PLAYWRIGHT_ENABLED_PORT must be a valid TCP port from 1024 through 65535.");
}
const baseURL = `http://127.0.0.1:${portValue}`;

export default defineConfig({
  testDir: "./e2e-enabled",
  fullyParallel: true,
  workers: process.env.CI ? 2 : 4,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL,
    trace: "on-first-retry",
    ...devices["Desktop Chrome"],
  },
  webServer: {
    command: "bun run build && bun run start",
    url: baseURL,
    reuseExistingServer: process.env.PLAYWRIGHT_REUSE_SERVER === "1",
    env: {
      ...featureFlagEnv([
        "PAGE_ABOUT",
        "PAGE_FAQ",
        "PAGE_CONTACT",
        "PAGE_SPONSOR",
        "PAGE_CAREERS",
        "PAGE_INTERNSHIPS",
        "PAGE_CHANGELOG",
        "ANNOUNCEMENT_BANNER",
        "ANALYTICS",
      ]),
      NEXT_PUBLIC_APP_URL: baseURL,
      NEXT_PUBLIC_SUPABASE_URL: "",
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "",
      NEXT_PUBLIC_CF_ANALYTICS_TOKEN: "0123456789abcdef0123456789abcdef",
      TURNSTILE_SECRET_KEY: "",
      PLAYWRIGHT_NEXT_DIST_DIR: ".next-playwright-enabled",
      PORT: portValue,
    },
    timeout: 120_000,
  },
});
