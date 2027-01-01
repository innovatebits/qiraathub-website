/**
 * Guest locale suggestion (#17, ADR-016): deterministic, pure policy.
 * Browser language is a suggestion signal only — never country, never
 * geolocation, never persisted. Explicit saved choice always wins.
 */
export interface TranslationOption {
  id: string;
  name: string;
  language: string;
}

/** ISO 639-1 code -> catalogue display language (shipped editions only). */
const LANGUAGE_BY_CODE: Record<string, string> = {
  sq: "Albanian",
  am: "Amharic",
  as: "Assamese",
  az: "Azeri",
  bm: "Bambara",
  dv: "Divehi, Dhivehi, Maldivian",
  en: "English",
  fr: "French",
  de: "German",
  ha: "Hausa",
  hi: "Hindi",
  id: "Indonesian",
  it: "Italian",
  rw: "Kinyarwanda",
  lt: "Lithuanian",
  mk: "Macedonian",
  ms: "Malay",
  ml: "Malayalam",
  ne: "Nepali",
  fa: "Persian",
  ro: "Romanian",
  ru: "Russian",
  so: "Somali",
  es: "Spanish",
  sw: "Swahili",
  tg: "Tajik",
  ta: "Tamil",
  ur: "Urdu",
  uz: "Uzbek",
  vi: "Vietnamese",
  yo: "Yoruba",
};

export type LocaleSuggestion =
  | { kind: "suggested"; translationId: string; language: string; browserLanguage: string }
  | { kind: "english-fallback"; translationId: string }
  | { kind: "arabic-only" };

export function suggestTranslation(
  browserLanguages: readonly string[],
  catalogue: readonly TranslationOption[],
): LocaleSuggestion {
  for (const tag of browserLanguages) {
    const code = tag.toLowerCase().split("-")[0];
    const language = code ? LANGUAGE_BY_CODE[code] : undefined;
    if (!language || language === "English") continue;
    const edition = catalogue.find((e) => e.language === language);
    if (edition)
      return { kind: "suggested", translationId: edition.id, language, browserLanguage: tag };
  }
  const english = catalogue.find((e) => e.language === "English");
  return english
    ? { kind: "english-fallback", translationId: english.id }
    : { kind: "arabic-only" };
}

/** Precedence: explicit saved > locale suggestion > English fallback > Arabic-only. */
export function resolveTranslationChoice(input: {
  savedTranslationId: string | null;
  browserLanguages: readonly string[];
  catalogue: readonly TranslationOption[];
}): { translationId: string; source: "saved" | "suggestion" | "fallback" | "arabic-only" } {
  const { savedTranslationId, browserLanguages, catalogue } = input;
  if (savedTranslationId === "none") return { translationId: "none", source: "saved" };
  if (savedTranslationId && catalogue.some((e) => e.id === savedTranslationId)) {
    return { translationId: savedTranslationId, source: "saved" };
  }
  const suggestion = suggestTranslation(browserLanguages, catalogue);
  if (suggestion.kind === "suggested")
    return { translationId: suggestion.translationId, source: "suggestion" };
  if (suggestion.kind === "english-fallback")
    return { translationId: suggestion.translationId, source: "fallback" };
  return { translationId: "none", source: "arabic-only" };
}
