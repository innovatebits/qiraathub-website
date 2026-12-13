import { defineConfig, devices } from "@playwright/test";
import { featureFlagEnv } from "./playwright.flags";

/**
 * Reader-area flag end-to-end tests (issues #78, #14, #9): reader preferences, Mushaf layout, translations,
 * transliteration, search and audio.
 *
 * Feature flags are build-time (ADR-005), so the "flag on" behaviour needs its own build and server. This config
 * turns only these flags ON, on its own port and dist directory, so it never collides with the default
 * flag-off run or the other enabled-state runs. SURAH_HEADERS stays off on purpose: the header artwork's rights are
 * unknown. Supabase is not configured, so these tests cover the device-only behaviour; account sync of preferences
 * needs the local Supabase stack and is not covered here. Nothing leaves the machine.
 */
const portValue = process.env.PLAYWRIGHT_READER_PORT ?? "3104";
if (!/^\d{1,5}$/u.test(portValue) || Number(portValue) < 1024 || Number(portValue) > 65535) {
  throw new Error("PLAYWRIGHT_READER_PORT must be a valid TCP port from 1024 through 65535.");
}
const baseURL = `http://127.0.0.1:${portValue}`;

export default defineConfig({
  testDir: "./e2e-reader",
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
      // PAGE_ABOUT carries the source credits that the translation and transliteration tests check (ADR-018).
      ...featureFlagEnv([
        "PAGE_ABOUT",
        "READER_PREFERENCES",
        "MUSHAF_LAYOUT",
        "TRANSLATIONS",
        "TRANSLITERATION",
        "SEARCH",
        "AUDIO",
      ]),
      NEXT_PUBLIC_APP_URL: baseURL,
      NEXT_PUBLIC_SUPABASE_URL: "",
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "",
      TURNSTILE_SECRET_KEY: "",
      PLAYWRIGHT_NEXT_DIST_DIR: ".next-playwright-reader",
      PORT: portValue,
    },
    timeout: 120_000,
  },
});
