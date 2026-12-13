/**
 * Feature flags live in code (src/lib/features.ts). Playwright builds flip them through the test-only
 * `NEXT_PUBLIC_TEST_FEATURES` hook, which next.config.ts forwards only when PLAYWRIGHT_NEXT_DIST_DIR is set.
 */
export const featureFlagNames = [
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
  "ACCOUNT_HUB",
  "READING_HISTORY",
  "LEARNING_PLANS",
  "READER_V2",
  "AUTH_EMAIL_PASSWORD",
  "AUTH_PASSWORD_RESET",
  "AUTH_EMAIL_OTP",
  "AUTH_MAGIC_LINK",
  "AUTH_GOOGLE",
  "AUTH_MICROSOFT",
  "AUTH_FACEBOOK",
  "PAGE_ABOUT",
  "PAGE_FAQ",
  "PAGE_HELP",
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
] as const;

const toCamel = (name: string) =>
  name.toLowerCase().replace(/_([a-z])/gu, (_, letter: string) => letter.toUpperCase());

/** Pins EVERY flag explicitly: those named in `enabled` on, all others off, independent of the code defaults. */
export function featureFlagEnv(enabled: readonly string[] = []): Record<string, string> {
  const unknown = enabled.filter((flag) => !(featureFlagNames as readonly string[]).includes(flag));
  if (unknown.length > 0) throw new Error(`Unknown feature flag(s): ${unknown.join(", ")}`);
  return {
    NEXT_PUBLIC_TEST_FEATURES: featureFlagNames
      .map((flag) => (enabled.includes(flag) ? toCamel(flag) : `-${toCamel(flag)}`))
      .join(","),
  };
}
