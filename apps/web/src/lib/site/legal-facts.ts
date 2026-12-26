import { analyticsEnabled } from "../platform/analytics-env";
import { getFeatureAvailability } from "../features/feature-availability";
import { featureFlags, hasEnabledAuthMethod, type FeatureFlags } from "../features/features";

/**
 * What the service actually does right now, derived from the feature flags.
 *
 * All four legal pages (privacy, terms, cookies, disclaimer) read their conditional statements from this one
 * object so they cannot contradict each other or the product. If a capability is off, no page describes it as
 * live; if it is on, every page that must mention it does.
 */
export type LegalFacts = Readonly<{
  /** Any sign-in method can be used, so accounts, a session cookie and account data exist. */
  accounts: boolean;
  /** A social identity provider (Google, Microsoft or Facebook) can be used to sign in. */
  socialSignIn: boolean;
  /** Email-based sign-in (password, one-time code or magic link) can be used. */
  emailSignIn: boolean;
  /** Signed-in people can save bookmarks. */
  bookmarks: boolean;
  /** Signed-in people can write private notes. */
  notes: boolean;
  /** Signed-in people can sync reading progress. */
  readingProgress: boolean;
  /** Server-side reading history (daily date, ayah count, time spent) for signed-in people. */
  readingHistory: boolean;
  /** Learning-plan enrolment and progress for signed-in people. */
  learningPlans: boolean;
  /** Any saved-to-account personal reading feature (bookmarks, notes or progress) is on. */
  personalReading: boolean;
  /** Reader preferences can sync to a signed-in account (requires accounts). */
  preferenceSync: boolean;
  /** Redesigned reader keeps theme, last position and daily goal in local storage. */
  readerLocalState: boolean;
  /** Public Quran pages are cached for offline use. */
  offline: boolean;
  /** Ayah recitation audio is streamed from a third-party provider. */
  audio: boolean;
  /** Cookieless Cloudflare Web Analytics is loaded on public pages. */
  analytics: boolean;
  /** The contact and feedback form (with Cloudflare Turnstile) is available. */
  contactForm: boolean;
  /** Careers or internship applications are accepted. */
  applications: boolean;
  /** Donation or sponsorship page is available. */
  support: boolean;
  /** Translations, transliteration, glosses or tafsir are shown beside the Arabic text. */
  companionTexts: boolean;
  tafsir: boolean;
  /** Search is available (runs on our servers). */
  search: boolean;
  /** Informational About page (credits) is available to link to. */
  aboutPage: boolean;
}>;

export function getLegalFacts(
  flags: FeatureFlags = featureFlags,
  analytics: boolean = analyticsEnabled,
): LegalFacts {
  const available = getFeatureAvailability(flags);
  const accounts = hasEnabledAuthMethod(available);
  return {
    accounts,
    socialSignIn: available.authGoogle || available.authMicrosoft || available.authFacebook,
    emailSignIn: available.authEmailPassword || available.authEmailOtp || available.authMagicLink,
    bookmarks: accounts && available.bookmarks,
    notes: accounts && available.notes,
    readingProgress: accounts && available.readingProgress,
    readingHistory: accounts && available.readingHistory,
    learningPlans: accounts && available.learningPlans,
    personalReading:
      accounts &&
      (available.bookmarks ||
        available.notes ||
        available.readingProgress ||
        available.readingHistory ||
        available.learningPlans),
    preferenceSync: accounts && available.readerPreferences && available.accountProfile,
    readerLocalState: true,
    offline: available.offline,
    audio: available.audio,
    analytics,
    contactForm: available.pageContact,
    applications: available.pageCareers || available.pageInternships,
    support: available.pageSponsor,
    companionTexts:
      available.translations || available.transliteration || available.wordByWord || available.tafsir,
    tafsir: available.tafsir,
    search: available.search,
    aboutPage: available.pageAbout,
  };
}
