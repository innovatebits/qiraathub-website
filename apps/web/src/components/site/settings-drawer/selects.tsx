"use client";

import { useReaderPreferences } from "@/components/quran/ReaderPreferences";
import {
  setExtraTransliterationId,
  setExtraTranslationId,
  useExtraTransliterationId,
  useExtraTranslationId,
} from "@/lib/reader/extra-translation";
import type { DrawerTranslation } from "./types";

/** The translation choice: the bundled Saheeh International, Arabic only, and the downloaded translations by language. */
export function TranslationSelect({
  id,
  translations,
}: Readonly<{ id: string; translations: readonly DrawerTranslation[] }>) {
  const { preferences, updatePreference } = useReaderPreferences();
  const extraTranslation = useExtraTranslationId();
  const languages = [...new Set(translations.map((item) => item.language))];
  const value =
    preferences.translationId === "none"
      ? "none"
      : (translations.find((item) => item.id === extraTranslation)?.id ?? "saheeh-international");
  return (
    <select
      className="qr-pill qr-pill--select settings-drawer__select"
      id={id}
      onChange={(event) => {
        const next = event.currentTarget.value;
        if (next === "none" || next === "saheeh-international") {
          setExtraTranslationId(null);
          updatePreference("translationId", next);
        } else {
          // Other translations are device-local; keep the synced choice on a value the database allows.
          setExtraTranslationId(next);
          updatePreference("translationId", "saheeh-international");
        }
      }}
      value={value}
    >
      <option value="saheeh-international">Saheeh International (English)</option>
      {languages.map((language) => (
        <optgroup key={language} label={language}>
          {translations
            .filter((item) => item.language === language)
            .map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
        </optgroup>
      ))}
      <option value="none">Arabic only</option>
    </select>
  );
}

/** The transliteration choice: the bundled English (tajweed) one, plus the downloaded ones. */
export function TransliterationSelect({
  id,
  transliterations,
}: Readonly<{ id: string; transliterations: readonly DrawerTranslation[] }>) {
  const chosen = useExtraTransliterationId();
  const value = transliterations.find((item) => item.id === chosen)?.id ?? "default";
  return (
    <select
      className="qr-pill qr-pill--select settings-drawer__select"
      id={id}
      onChange={(event) =>
        setExtraTransliterationId(
          event.currentTarget.value === "default" ? null : event.currentTarget.value,
        )
      }
      value={value}
    >
      <option value="default">English (tajweed)</option>
      {transliterations.map((item) => (
        <option key={item.id} value={item.id}>
          {item.name}
        </option>
      ))}
    </select>
  );
}
