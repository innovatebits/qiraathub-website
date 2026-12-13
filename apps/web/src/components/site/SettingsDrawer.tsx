"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import type { ReaderPreferences } from "@qiraathub/shared";
import { useReaderPreferences } from "@/components/quran/ReaderPreferences";
import {
  setThemePreference,
  THEME_PREFERENCES,
  type ThemePreference,
} from "@/lib/theme";
import { useThemePreference } from "@/lib/use-theme";
import {
  setExtraTransliterationId,
  setExtraTranslationId,
  useExtraTransliterationId,
  useExtraTranslationId,
} from "@/lib/extra-translation";

export const OPEN_SETTINGS_EVENT = "reader-settings:open";

export type DrawerTranslation = Readonly<{
  id: string;
  name: string;
  language: string;
}>;

type DrawerFeatures = Readonly<{
  translations: boolean;
  transliteration: boolean;
  mushafLayout: boolean;
}>;

type TabId = "arabic" | "translation" | "reading" | "theme";

const THEME_LABEL: Record<ThemePreference, string> = {
  light: "Light",
  dark: "Dark",
  system: "Match device",
};

const FONT_SIZES: readonly ReaderPreferences["arabicFontSize"][] = [
  "comfortable",
  "large",
];
const FONT_SIZE_LABEL = { comfortable: "Comfortable", large: "Large" } as const;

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
      : (translations.find((item) => item.id === extraTranslation)?.id ??
        "saheeh-international");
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
      <option value="saheeh-international">
        Saheeh International (English)
      </option>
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
  const value =
    transliterations.find((item) => item.id === chosen)?.id ?? "default";
  return (
    <select
      className="qr-pill qr-pill--select settings-drawer__select"
      id={id}
      onChange={(event) =>
        setExtraTransliterationId(
          event.currentTarget.value === "default"
            ? null
            : event.currentTarget.value,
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

/**
 * Reader settings drawer (feature flag `readerV2`). Changes apply immediately to the page behind the
 * drawer and are stored with the existing reader preferences (device-local, synced when signed in).
 * Native modal <dialog>: focus trap, Escape and inert background come from the platform.
 */
export function SettingsDrawer({
  features,
  translations = [],
  transliterations = [],
}: Readonly<{
  features: DrawerFeatures;
  translations?: readonly DrawerTranslation[];
  transliterations?: readonly DrawerTranslation[];
}>) {
  const { preferences, updatePreference, resetPreferences } =
    useReaderPreferences();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const baseId = useId();
  const tabs: { id: TabId; label: string }[] = [
    { id: "arabic", label: "Arabic" },
  ];
  if (features.translations || features.transliteration)
    tabs.push({ id: "translation", label: "Translation" });
  if (features.mushafLayout) tabs.push({ id: "reading", label: "Reading" });
  tabs.push({ id: "theme", label: "Theme" });
  const theme = useThemePreference();
  const [activeTab, setActiveTab] = useState<TabId>("arabic");

  useEffect(() => {
    const open = () => dialogRef.current?.showModal();
    window.addEventListener(OPEN_SETTINGS_EVENT, open);
    return () => window.removeEventListener(OPEN_SETTINGS_EVENT, open);
  }, []);

  function close() {
    dialogRef.current?.close();
  }

  function onTabKeyDown(
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) {
    const offset =
      event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (offset === 0) return;
    event.preventDefault();
    const next = tabs[(index + offset + tabs.length) % tabs.length]!;
    setActiveTab(next.id);
    document.getElementById(`${baseId}-tab-${next.id}`)?.focus();
  }

  const sizeIndex = FONT_SIZES.indexOf(preferences.arabicFontSize);

  return (
    <>
      <button
        aria-controls={`${baseId}-dialog`}
        aria-haspopup="dialog"
        aria-label="Reading settings"
        className="qh-icon-button"
        onClick={() => dialogRef.current?.showModal()}
        type="button"
      >
        <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
          <path
            d="M5 7h9m4 0h1M5 17h1m4 0h9M14 7a2 2 0 1 0 4 0 2 2 0 0 0-4 0ZM6 17a2 2 0 1 0 4 0 2 2 0 0 0-4 0Z"
            stroke="currentColor"
            strokeLinecap="round"
            strokeWidth="1.8"
          />
        </svg>
      </button>
      <dialog
        aria-label="Reading settings"
        className="nav-drawer settings-drawer"
        id={`${baseId}-dialog`}
        onClick={(event) => {
          if (event.target === event.currentTarget) close();
        }}
        ref={dialogRef}
      >
        <div className="nav-drawer__header">
          <div
            aria-label="Settings sections"
            className="settings-drawer__tabs"
            role="tablist"
          >
            {tabs.map((tab, index) => (
              <button
                aria-controls={`${baseId}-panel-${tab.id}`}
                aria-selected={activeTab === tab.id}
                className="settings-drawer__tab"
                id={`${baseId}-tab-${tab.id}`}
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                onKeyDown={(event) => onTabKeyDown(event, index)}
                role="tab"
                tabIndex={activeTab === tab.id ? 0 : -1}
                type="button"
              >
                {tab.label}
              </button>
            ))}
          </div>
          <button
            aria-label="Close reading settings"
            className="qh-icon-button"
            onClick={close}
            type="button"
          >
            <svg aria-hidden="true" fill="none" viewBox="0 0 24 24">
              <path
                d="m6 6 12 12M18 6 6 18"
                stroke="currentColor"
                strokeLinecap="round"
                strokeWidth="1.8"
              />
            </svg>
          </button>
        </div>

        <div className="settings-drawer__body">
          {activeTab === "arabic" ? (
            <section
              aria-labelledby={`${baseId}-tab-arabic`}
              id={`${baseId}-panel-arabic`}
              role="tabpanel"
            >
              <h2 className="settings-drawer__label">Font size</h2>
              <div className="settings-drawer__stepper">
                <button
                  aria-label="Decrease font size"
                  className="qr-pill"
                  disabled={sizeIndex <= 0}
                  onClick={() =>
                    updatePreference(
                      "arabicFontSize",
                      FONT_SIZES[sizeIndex - 1]!,
                    )
                  }
                  type="button"
                >
                  −
                </button>
                <span aria-live="polite" className="settings-drawer__value">
                  {FONT_SIZE_LABEL[preferences.arabicFontSize]}
                </span>
                <button
                  aria-label="Increase font size"
                  className="qr-pill"
                  disabled={sizeIndex >= FONT_SIZES.length - 1}
                  onClick={() =>
                    updatePreference(
                      "arabicFontSize",
                      FONT_SIZES[sizeIndex + 1]!,
                    )
                  }
                  type="button"
                >
                  +
                </button>
              </div>
              <p className="settings-drawer__hint">
                Script style (Uthmani, IndoPak, Tajweed) and the glyph font are
                not available yet.
              </p>
            </section>
          ) : null}

          {activeTab === "translation" ? (
            <section
              aria-labelledby={`${baseId}-tab-translation`}
              id={`${baseId}-panel-translation`}
              role="tabpanel"
            >
              {features.transliteration ? (
                <>
                  <label className="settings-drawer__check">
                    <input
                      checked={preferences.showTransliteration}
                      onChange={(event) =>
                        updatePreference(
                          "showTransliteration",
                          event.currentTarget.checked,
                        )
                      }
                      type="checkbox"
                    />
                    <span>Show transliteration</span>
                  </label>
                  {transliterations.length > 0 ? (
                    <>
                      <label
                        className="settings-drawer__label"
                        htmlFor={`${baseId}-transliteration`}
                      >
                        Transliteration style
                      </label>
                      <TransliterationSelect
                        id={`${baseId}-transliteration`}
                        transliterations={transliterations}
                      />
                    </>
                  ) : null}
                </>
              ) : null}
              {features.translations ? (
                <>
                  <label
                    className="settings-drawer__label"
                    htmlFor={`${baseId}-translation`}
                  >
                    Translation
                  </label>
                  <TranslationSelect
                    id={`${baseId}-translation`}
                    translations={translations}
                  />
                </>
              ) : null}
            </section>
          ) : null}

          {activeTab === "reading" ? (
            <section
              aria-labelledby={`${baseId}-tab-reading`}
              id={`${baseId}-panel-reading`}
              role="tabpanel"
            >
              <fieldset className="settings-drawer__fieldset">
                <legend className="settings-drawer__label">
                  Reading layout
                </legend>
                <label className="settings-drawer__check">
                  <input
                    checked={preferences.readingMode === "continuous"}
                    name={`${baseId}-mode`}
                    onChange={() =>
                      updatePreference("readingMode", "continuous")
                    }
                    type="radio"
                  />
                  <span>Verse by Verse</span>
                </label>
                <label className="settings-drawer__check">
                  <input
                    checked={preferences.readingMode === "mushaf"}
                    name={`${baseId}-mode`}
                    onChange={() => updatePreference("readingMode", "mushaf")}
                    type="radio"
                  />
                  <span>Reading</span>
                </label>
              </fieldset>
            </section>
          ) : null}

          {activeTab === "theme" ? (
            <section
              aria-labelledby={`${baseId}-tab-theme`}
              id={`${baseId}-panel-theme`}
              role="tabpanel"
            >
              <fieldset className="settings-drawer__fieldset">
                <legend className="settings-drawer__label">Colour theme</legend>
                {THEME_PREFERENCES.map((option) => (
                  <label className="settings-drawer__check" key={option}>
                    <input
                      checked={theme === option}
                      name={`${baseId}-theme`}
                      onChange={() => setThemePreference(option)}
                      type="radio"
                    />
                    <span>{THEME_LABEL[option]}</span>
                  </label>
                ))}
              </fieldset>
            </section>
          ) : null}
        </div>

        <div className="settings-drawer__footer">
          <button
            className="qr-pill"
            onClick={() => {
              resetPreferences();
              setThemePreference("system");
            }}
            type="button"
          >
            Reset
          </button>
          <button
            className="qr-pill qr-pill--primary"
            onClick={close}
            type="button"
          >
            Done
          </button>
        </div>
      </dialog>
    </>
  );
}
