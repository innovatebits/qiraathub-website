/** Every optional NEXT_PUBLIC_FEATURE_* flag, shared by the default and enabled-state Playwright configs. */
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
] as const;

/** All flags off. Pass overrides to turn specific flags on. */
export function featureFlagEnv(enabled: readonly string[] = []): Record<string, string> {
  return Object.fromEntries(featureFlagNames.map((flag) => [`NEXT_PUBLIC_FEATURE_${flag}`, String(enabled.includes(flag))]));
}
