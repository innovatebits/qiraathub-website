/**
 * Central feature-flag registry.
 *
 * - Flags are build-time public configuration (`NEXT_PUBLIC_FEATURE_*`). Changing one requires a rebuild
 *   and redeploy. They are product availability switches, not authorization; Supabase RLS still applies.
 * - Each env var MUST be read as a static `process.env.NEXT_PUBLIC_*` member expression: Next.js only
 *   inlines statically referenced variables into client bundles. Do not build the names dynamically.
 * - Core Quran reading, Arabic text and legal pages are not flags. See `protectedCapabilities`.
 * - Never put secrets in a `NEXT_PUBLIC_*` variable.
 */

const TRUE_VALUES = new Set(["true", "1", "yes", "on"]);
const FALSE_VALUES = new Set(["false", "0", "no", "off"]);

/**
 * Parses a flag value. Unset, empty or unrecognised values fall back to the default so a typo can
 * never silently flip a capability.
 */
export function parseFlag(value: string | undefined, defaultValue: boolean): boolean {
  if (value === undefined) return defaultValue;
  const normalized = value.trim().toLowerCase();
  if (TRUE_VALUES.has(normalized)) return true;
  if (FALSE_VALUES.has(normalized)) return false;
  return defaultValue;
}

/** Capabilities that must never be switchable off (ADR-001). Used by tests and documentation. */
export const protectedCapabilities = [
  "quranReader",
  "arabicText",
  "surahNavigation",
  "juzNavigation",
  "legalPages",
] as const;

export type ProtectedCapability = (typeof protectedCapabilities)[number];

export function buildFeatureFlags(env: Record<string, string | undefined>) {
  return {
    // Optional capabilities stay off until their rights and release-readiness evidence is complete.
    translations: parseFlag(env.translations, false),
    mushafLayout: parseFlag(env.mushafLayout, false),
    surahHeaders: parseFlag(env.surahHeaders, false),
    transliteration: parseFlag(env.transliteration, false),
    tafsir: parseFlag(env.tafsir, false),
    wordByWord: parseFlag(env.wordByWord, false),
    search: parseFlag(env.search, false),
    audio: parseFlag(env.audio, false),
    offline: parseFlag(env.offline, false),

    // Interface. Visual only; enables no content capability. Default OFF; the existing design stays live.
    readerV2: parseFlag(env.readerV2, false),

    // Personalisation.
    bookmarks: parseFlag(env.bookmarks, false),
    notes: parseFlag(env.notes, false),
    readingProgress: parseFlag(env.readingProgress, false),
    readerPreferences: parseFlag(env.readerPreferences, false),
    accountProfile: parseFlag(env.accountProfile, false),

    // Authentication methods and providers.
    authEmailPassword: parseFlag(env.authEmailPassword, false),
    authPasswordReset: parseFlag(env.authPasswordReset, false),
    authEmailOtp: parseFlag(env.authEmailOtp, false),
    authMagicLink: parseFlag(env.authMagicLink, false),
    authGoogle: parseFlag(env.authGoogle, false),
    authMicrosoft: parseFlag(env.authMicrosoft, false),
    authFacebook: parseFlag(env.authFacebook, false),

    // Public site pages. Default OFF until each page ships, so navigation never links to a missing route.
    pageAbout: parseFlag(env.pageAbout, false),
    pageFaq: parseFlag(env.pageFaq, false),
    pageHelp: parseFlag(env.pageHelp, false),
    pageContact: parseFlag(env.pageContact, false),
    pageSponsor: parseFlag(env.pageSponsor, false),
    pageCareers: parseFlag(env.pageCareers, false),
    pageInternships: parseFlag(env.pageInternships, false),
    pageChangelog: parseFlag(env.pageChangelog, false),
    // Site-wide announcement banner. Default OFF; also needs an announcement in announcement-config.ts.
    announcementBanner: parseFlag(env.announcementBanner, false),

    // Optional homepage sections. OFF until the linked capability and destination are approved.
    // Core reading, surah/juz navigation and quick recitation availability are never controlled here.
    homeLearningPaths: parseFlag(env.homeLearningPaths, false),
    homeResourceDiscovery: parseFlag(env.homeResourceDiscovery, false),
    homePersonalization: parseFlag(env.homePersonalization, false),
    homeTrustContent: parseFlag(env.homeTrustContent, false),

    // Cookieless analytics. Default OFF; also requires a valid public token.
    analytics: parseFlag(env.analytics, false),
  } as const;
}

export const featureFlags = buildFeatureFlags({
  translations: process.env.NEXT_PUBLIC_FEATURE_TRANSLATIONS,
  mushafLayout: process.env.NEXT_PUBLIC_FEATURE_MUSHAF_LAYOUT,
  surahHeaders: process.env.NEXT_PUBLIC_FEATURE_SURAH_HEADERS,
  transliteration: process.env.NEXT_PUBLIC_FEATURE_TRANSLITERATION,
  tafsir: process.env.NEXT_PUBLIC_FEATURE_TAFSIR,
  wordByWord: process.env.NEXT_PUBLIC_FEATURE_WORD_BY_WORD,
  search: process.env.NEXT_PUBLIC_FEATURE_SEARCH,
  audio: process.env.NEXT_PUBLIC_FEATURE_AUDIO,
  offline: process.env.NEXT_PUBLIC_FEATURE_OFFLINE,
  readerV2: process.env.NEXT_PUBLIC_FEATURE_READER_V2,
  bookmarks: process.env.NEXT_PUBLIC_FEATURE_BOOKMARKS,
  notes: process.env.NEXT_PUBLIC_FEATURE_NOTES,
  readingProgress: process.env.NEXT_PUBLIC_FEATURE_READING_PROGRESS,
  readerPreferences: process.env.NEXT_PUBLIC_FEATURE_READER_PREFERENCES,
  accountProfile: process.env.NEXT_PUBLIC_FEATURE_ACCOUNT_PROFILE,
  authEmailPassword: process.env.NEXT_PUBLIC_FEATURE_AUTH_EMAIL_PASSWORD,
  authPasswordReset: process.env.NEXT_PUBLIC_FEATURE_AUTH_PASSWORD_RESET,
  authEmailOtp: process.env.NEXT_PUBLIC_FEATURE_AUTH_EMAIL_OTP,
  authMagicLink: process.env.NEXT_PUBLIC_FEATURE_AUTH_MAGIC_LINK,
  authGoogle: process.env.NEXT_PUBLIC_FEATURE_AUTH_GOOGLE,
  authMicrosoft: process.env.NEXT_PUBLIC_FEATURE_AUTH_MICROSOFT,
  authFacebook: process.env.NEXT_PUBLIC_FEATURE_AUTH_FACEBOOK,
  pageAbout: process.env.NEXT_PUBLIC_FEATURE_PAGE_ABOUT,
  pageFaq: process.env.NEXT_PUBLIC_FEATURE_PAGE_FAQ,
  pageHelp: process.env.NEXT_PUBLIC_FEATURE_PAGE_HELP,
  pageContact: process.env.NEXT_PUBLIC_FEATURE_PAGE_CONTACT,
  pageSponsor: process.env.NEXT_PUBLIC_FEATURE_PAGE_SPONSOR,
  pageCareers: process.env.NEXT_PUBLIC_FEATURE_PAGE_CAREERS,
  pageInternships: process.env.NEXT_PUBLIC_FEATURE_PAGE_INTERNSHIPS,
  pageChangelog: process.env.NEXT_PUBLIC_FEATURE_PAGE_CHANGELOG,
  announcementBanner: process.env.NEXT_PUBLIC_FEATURE_ANNOUNCEMENT_BANNER,
  homeLearningPaths: process.env.NEXT_PUBLIC_FEATURE_HOME_LEARNING_PATHS,
  homeResourceDiscovery: process.env.NEXT_PUBLIC_FEATURE_HOME_RESOURCE_DISCOVERY,
  homePersonalization: process.env.NEXT_PUBLIC_FEATURE_HOME_PERSONALIZATION,
  homeTrustContent: process.env.NEXT_PUBLIC_FEATURE_HOME_TRUST_CONTENT,
  analytics: process.env.NEXT_PUBLIC_FEATURE_ANALYTICS,
});

export type FeatureFlag = keyof typeof featureFlags;
export type FeatureFlags = typeof featureFlags;

export function hasEnabledAuthMethod(flags: FeatureFlags = featureFlags) {
  return (
    flags.authEmailPassword ||
    flags.authEmailOtp ||
    flags.authMagicLink ||
    flags.authGoogle ||
    flags.authMicrosoft ||
    flags.authFacebook
  );
}

export function isFeatureEnabled(feature: FeatureFlag) {
  return featureFlags[feature];
}
