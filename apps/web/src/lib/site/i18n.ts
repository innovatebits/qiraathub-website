/**
 * Interface-localization foundation (ADR-030, issue #84).
 *
 * Boundary: this declares the supported interface locales, the resolution
 * precedence, and the message-key registry shape. It does NOT translate the
 * UI, add locale routing, or advertise any locale beyond English — a locale
 * joins SUPPORTED_INTERFACE_LOCALES only when its strings and QA are complete
 * (#84 acceptance). Interface locale is independent of Quran translation
 * choice (#81) and learning language (ADR-016); Arabic Quran text is never
 * localized.
 */
export const SUPPORTED_INTERFACE_LOCALES = ["en"] as const;
export type InterfaceLocale = (typeof SUPPORTED_INTERFACE_LOCALES)[number];
export const DEFAULT_INTERFACE_LOCALE: InterfaceLocale = "en";

const RTL_LOCALES = new Set(["ar", "fa", "ur", "ps", "sd", "dv"]);

export function interfaceDirection(locale: string): "ltr" | "rtl" {
  return RTL_LOCALES.has(locale.split("-")[0]!.toLowerCase()) ? "rtl" : "ltr";
}

function matchSupported(candidate: string | null | undefined): InterfaceLocale | null {
  if (!candidate) return null;
  const base = candidate.trim().toLowerCase().split("-")[0];
  return (SUPPORTED_INTERFACE_LOCALES as readonly string[]).includes(base!)
    ? (base as InterfaceLocale)
    : null;
}

/**
 * Resolution precedence (#84/#17): explicit saved user choice wins, then a
 * browser-language suggestion, then the default. Country/region is never an
 * input and is never persisted as a preference.
 */
export function resolveInterfaceLocale(input: {
  explicit?: string | null;
  browserLanguages?: readonly string[];
}): InterfaceLocale {
  return (
    matchSupported(input.explicit) ??
    input.browserLanguages?.map(matchSupported).find(Boolean) ??
    DEFAULT_INTERFACE_LOCALE
  );
}

/** Message keys are added here as strings are extracted; `en` is the source. */
export const interfaceMessages = {
  en: {
    "nav.home": "Home",
    "nav.read": "Read",
    "nav.search": "Search",
    "nav.settings": "Settings",
  },
} as const satisfies Record<InterfaceLocale, Record<string, string>>;

export type InterfaceMessageKey = keyof (typeof interfaceMessages)["en"];

export function interfaceMessage(locale: InterfaceLocale, key: InterfaceMessageKey): string {
  return interfaceMessages[locale][key] ?? interfaceMessages[DEFAULT_INTERFACE_LOCALE][key];
}
