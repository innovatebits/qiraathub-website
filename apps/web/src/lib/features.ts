/**
 * Central feature-flag registry.
 *
 * - Flags are managed IN CODE, in `featureConfig` below. Set a flag to `true` when the capability is fully
 *   functional and approved for release (see docs/FEATURE_READINESS.md); keep it `false` otherwise.
 *   Changing a flag is a normal reviewed code change that ships with the next build and deploy.
 * - Flags are NOT environment variables. Environment variables are for secrets and per-environment
 *   configuration (Supabase keys, Turnstile secret, analytics token, app URL).
 * - Flags are product availability switches, not authorization; Supabase RLS still applies.
 * - Core Quran reading, Arabic text and legal pages are not flags. See `protectedCapabilities`.
 * - The only environment hook is `NEXT_PUBLIC_TEST_FEATURES`, used by the Playwright harness and unit tests
 *   to flip flags without editing code. It is a comma-separated list of flag names: `audio` turns a flag on and
 *   `-audio` turns it off. next.config.ts only forwards it into Playwright builds, so deploys ignore it.
 */

const TRUE_VALUES = new Set(["true", "1", "yes", "on"]);
const FALSE_VALUES = new Set(["false", "0", "no", "off"]);

/**
 * Parses a flag value. Unset, empty or unrecognised values fall back to the default so a typo can
 * never silently flip a capability.
 */
export function parseFlag(value: string | boolean | undefined, defaultValue: boolean): boolean {
  if (typeof value === "boolean") return value;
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

/**
 * THE source of truth for which optional capabilities are live. Edit this table to enable or disable a
 * feature. Every optional capability stays `false` until its readiness evidence is complete.
 */
export const featureConfig = {
  // Optional capabilities stay off until their rights and release-readiness evidence is complete.
  translations: true,
  mushafLayout: true,
  surahHeaders: true,
  transliteration: true,
  tafsir: false,
  wordByWord: true,
  // Tafsirs / Lessons / Reflections / Answers / Hadith / Related Content tabs under each verse. Each tab says
  // "not imported yet" until its data file exists.
  verseResources: false,
  // Translated surah name and introduction in the surah card; needs editorial review of the imported text.
  surahDescriptions: false,
  // QPC V2 per-page glyph script for the Arabic. Needs the font files and a recorded licence; the reader
  // falls back to Unicode Uthmani when either is missing.
  glyphScript: false,
  search: true,
  // Microphone button in search. Uses the browser speech API, so the browser vendor may process the audio.
  searchVoice: false,
  audio: true,
  offline: false,

  // Interface. Visual only; enables no content capability. Default OFF; the existing design stays live.
  readerV2: true,

  // Personalisation.
  bookmarks: false,
  notes: false,
  readingProgress: false,
  readerPreferences: true,
  accountProfile: false,
  // Account hub: header account menu and the /profile and /my-quran pages.
  accountHub: false,
  // Server-side reading history (/reading-history) and learning plans (/learning-plans). Online-only.
  readingHistory: false,
  learningPlans: false,

  // Authentication methods and providers.
  authEmailPassword: false,
  authPasswordReset: false,
  authEmailOtp: false,
  authMagicLink: false,
  authGoogle: false,
  authMicrosoft: false,
  authFacebook: false,

  // Public site pages. Default OFF until each page ships, so navigation never links to a missing route.
  pageAbout: true,
  pageFaq: true,
  pageHelp: true,
  pageContact: true,
  pageSponsor: true,
  pageCareers: true,
  pageInternships: true,
  pageChangelog: true,
  // Site-wide announcement banner. Default OFF; also needs an announcement in announcement-config.ts.
  announcementBanner: true,

  // Optional homepage sections. OFF until the linked capability and destination are approved.
  // Core reading, surah/juz navigation and quick recitation availability are never controlled here.
  homeLearningPaths: true,
  homeResourceDiscovery: true,
  homePersonalization: false,
  homeTrustContent: true,

  // Cookieless analytics. Default OFF; also requires a valid public token.
  analytics: false,
} as const satisfies Record<string, boolean>;

export type FeatureFlag = keyof typeof featureConfig;
export type FeatureFlags = { readonly [K in FeatureFlag]: boolean };

/**
 * Builds a flag set from an ALL-OFF baseline plus explicit overrides ("true"/"false" strings or booleans).
 * It deliberately ignores `featureConfig`, so tests that call it stay stable when a flag is enabled in code.
 */
export function buildFeatureFlags(
  overrides: Partial<Record<FeatureFlag, string | boolean | undefined>> = {},
): FeatureFlags {
  const flags = {} as Record<FeatureFlag, boolean>;
  for (const key of Object.keys(featureConfig) as FeatureFlag[]) {
    flags[key] = parseFlag(overrides[key], false);
  }
  return flags;
}

/** Parses `NEXT_PUBLIC_TEST_FEATURES` ("audio,-search"). Unknown names are ignored. */
export function parseTestFeatureOverrides(value: string | undefined): Partial<Record<FeatureFlag, boolean>> {
  const overrides: Partial<Record<FeatureFlag, boolean>> = {};
  for (const token of (value ?? "").split(",")) {
    const trimmed = token.trim();
    if (!trimmed) continue;
    const enabled = !trimmed.startsWith("-");
    const name = (enabled ? trimmed : trimmed.slice(1)) as FeatureFlag;
    if (name in featureConfig) overrides[name] = enabled;
  }
  return overrides;
}

// Static member expression so Next.js can inline it into client bundles (Playwright builds only).
export const featureFlags: FeatureFlags = buildFeatureFlags({
  ...featureConfig,
  ...parseTestFeatureOverrides(process.env.NEXT_PUBLIC_TEST_FEATURES),
});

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
