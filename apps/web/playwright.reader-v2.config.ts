import { defineConfig, devices } from "@playwright/test";
import { featureFlagEnv } from "./playwright.flags";

/**
 * Live shell end-to-end tests (`readerV2` on).
 *
 * The default config pins every flag off, so it scans the pre-v2 interface. This config builds and
 * serves the shell that production actually runs, on its own port and dist directory, so the two
 * runs never collide. Supabase is not configured, so only guest, device-local behaviour is covered.
 */
const portValue = process.env.PLAYWRIGHT_READER_V2_PORT ?? "3106";
if (
  !/^\d{1,5}$/u.test(portValue) ||
  Number(portValue) < 1024 ||
  Number(portValue) > 65535
) {
  throw new Error(
    "PLAYWRIGHT_READER_V2_PORT must be a valid TCP port from 1024 through 65535.",
  );
}
const baseURL = `http://127.0.0.1:${portValue}`;

export default defineConfig({
  testDir: "./e2e-reader-v2",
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
        "READER_V2",
        "SEARCH",
        "TRANSLATIONS",
        "TRANSLITERATION",
        "AUDIO",
        "READER_PREFERENCES",
        "MUSHAF_LAYOUT",
        "PAGE_ABOUT",
        "PAGE_FAQ",
        "PAGE_HELP",
        "PAGE_CONTACT",
      ]),
      NEXT_PUBLIC_APP_URL: baseURL,
      NEXT_PUBLIC_SUPABASE_URL: "",
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "",
      NEXT_PUBLIC_CF_ANALYTICS_TOKEN: "",
      TURNSTILE_SECRET_KEY: "",
      PLAYWRIGHT_NEXT_DIST_DIR: ".next-playwright-reader-v2",
      PORT: portValue,
    },
    timeout: 120_000,
  },
});
