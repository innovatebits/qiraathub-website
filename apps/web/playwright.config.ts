import { defineConfig, devices } from "@playwright/test";

const portValue = process.env.PLAYWRIGHT_PORT ?? "3100";
if (!/^\d{1,5}$/u.test(portValue) || Number(portValue) < 1024 || Number(portValue) > 65535) {
  throw new Error("PLAYWRIGHT_PORT must be a valid TCP port from 1024 through 65535.");
}
const baseURL = `http://127.0.0.1:${portValue}`;
const disabledFeatureFlags = Object.fromEntries(
  [
    "TRANSLATIONS",
    "MUSHAF_LAYOUT",
    "SURAH_HEADERS",
    "TRANSLITERATION",
    "TAFSIR",
    "WORD_BY_WORD",
    "SEARCH",
    "AUDIO",
    "OFFLINE",
    "BOOKMARKS",
    "NOTES",
    "READING_PROGRESS",
    "READER_PREFERENCES",
    "ACCOUNT_PROFILE",
    "AUTH_EMAIL_PASSWORD",
    "AUTH_PASSWORD_RESET",
    "AUTH_EMAIL_OTP",
    "AUTH_MAGIC_LINK",
    "AUTH_GOOGLE",
    "AUTH_MICROSOFT",
    "AUTH_FACEBOOK",
    "PAGE_ABOUT",
    "PAGE_FAQ",
    "PAGE_CONTACT",
    "PAGE_SPONSOR",
    "PAGE_CAREERS",
    "PAGE_INTERNSHIPS",
    "PAGE_CHANGELOG",
    "ANNOUNCEMENT_BANNER",
    "HOME_LEARNING_PATHS",
    "HOME_RESOURCE_DISCOVERY",
    "HOME_PERSONALIZATION",
    "HOME_TRUST_CONTENT",
    "ANALYTICS",
  ].map((flag) => [`NEXT_PUBLIC_FEATURE_${flag}`, "false"]),
);

export default defineConfig({
  testDir: "./e2e",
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
      ...disabledFeatureFlags,
      NEXT_PUBLIC_APP_URL: baseURL,
      NEXT_PUBLIC_SUPABASE_URL: "",
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "",
      NEXT_PUBLIC_CF_ANALYTICS_TOKEN: "",
      TURNSTILE_SECRET_KEY: "",
      PLAYWRIGHT_NEXT_DIST_DIR: ".next-playwright",
      PORT: portValue,
    },
    timeout: 120_000,
  },
});