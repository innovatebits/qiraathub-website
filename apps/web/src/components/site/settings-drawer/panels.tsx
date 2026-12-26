"use client";

import type { ReactNode } from "react";
import type { useReaderPreferences } from "@/components/quran/ReaderPreferences";
import { setThemePreference, THEME_PREFERENCES, type ThemePreference } from "@/lib/site/theme";
import {
  updateDisplay,
  type ReaderDisplay,
  type TranslationLayout,
  type WordBelowAction,
  type WordClickAction,
  type WordHoverAction,
} from "@/lib/reader/reader-display";
import { Chip, SizeStepper, toggle } from "./controls";
import { TranslationSelect, TransliterationSelect } from "./selects";
import type { DrawerFeatures, DrawerTranslation } from "./types";

type Preferences = ReturnType<typeof useReaderPreferences>["preferences"];
type UpdatePreference = ReturnType<typeof useReaderPreferences>["updatePreference"];

export function ArabicPanel({
  baseId,
  previewBox,
  display,
}: Readonly<{ baseId: string; previewBox: ReactNode; display: ReaderDisplay }>) {
  return (
    <section aria-labelledby={`${baseId}-tab-arabic`} id={`${baseId}-panel-arabic`} role="tabpanel">
      {previewBox}
      <div aria-label="Script" className="settings-drawer__segments" role="group">
        <button aria-pressed="true" className="settings-drawer__segment" type="button">
          Uthmani
        </button>
        <button
          className="settings-drawer__segment"
          disabled
          title="Not available yet"
          type="button"
        >
          IndoPak
        </button>
        <button
          className="settings-drawer__segment"
          disabled
          title="Not available yet"
          type="button"
        >
          Tajweed
        </button>
      </div>
      <SizeStepper
        label="Arabic"
        onChange={(next) => updateDisplay({ arabicScale: next })}
        value={display.arabicScale}
      />
      <p className="settings-drawer__hint">
        Script style (IndoPak, Tajweed) and the glyph font choice are not available yet.
      </p>
    </section>
  );
}

const TRANSLATION_LAYOUT_OPTIONS: readonly {
  id: TranslationLayout;
  label: string;
  hint: string;
}[] = [
  { id: "line", label: "Line by line", hint: "Start each verse on a new line" },
  { id: "text", label: "Text", hint: "Read verses as flowing text" },
  {
    id: "justified",
    label: "Justified",
    hint: "Align text evenly on both sides",
  },
];

export function TranslationPanel({
  baseId,
  previewBox,
  features,
  preferences,
  updatePreference,
  translations,
  transliterations,
  display,
}: Readonly<{
  baseId: string;
  previewBox: ReactNode;
  features: DrawerFeatures;
  preferences: Preferences;
  updatePreference: UpdatePreference;
  translations: readonly DrawerTranslation[];
  transliterations: readonly DrawerTranslation[];
  display: ReaderDisplay;
}>) {
  return (
    <section
      aria-labelledby={`${baseId}-tab-translation`}
      id={`${baseId}-panel-translation`}
      role="tabpanel"
    >
      {previewBox}
      {features.transliteration ? (
        <>
          <label className="settings-drawer__check">
            <input
              checked={preferences.showTransliteration}
              onChange={(event) =>
                updatePreference("showTransliteration", event.currentTarget.checked)
              }
              type="checkbox"
            />
            <span>Show transliteration</span>
          </label>
          {transliterations.length > 0 ? (
            <>
              <label className="settings-drawer__label" htmlFor={`${baseId}-transliteration`}>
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
          <label className="settings-drawer__label" htmlFor={`${baseId}-translation`}>
            Translation
          </label>
          <TranslationSelect id={`${baseId}-translation`} translations={translations} />
          <SizeStepper
            label="translation"
            onChange={(next) => updateDisplay({ translationScale: next })}
            value={display.translationScale}
          />
          <fieldset className="settings-drawer__fieldset settings-drawer__layouts">
            <legend className="settings-drawer__label">Translation layout</legend>
            {TRANSLATION_LAYOUT_OPTIONS.map((option) => (
              <label
                className="settings-drawer__card"
                data-checked={display.translationLayout === option.id}
                key={option.id}
              >
                <span>
                  <span className="settings-drawer__card-title">{option.label}</span>
                  <span className="settings-drawer__card-hint">{option.hint}</span>
                </span>
                <input
                  checked={display.translationLayout === option.id}
                  name={`${baseId}-layout`}
                  onChange={() => updateDisplay({ translationLayout: option.id })}
                  type="radio"
                />
              </label>
            ))}
          </fieldset>
        </>
      ) : null}
    </section>
  );
}

export function WordsPanel({
  baseId,
  previewBox,
  display,
}: Readonly<{ baseId: string; previewBox: ReactNode; display: ReaderDisplay }>) {
  return (
    <section aria-labelledby={`${baseId}-tab-words`} id={`${baseId}-panel-words`} role="tabpanel">
      {previewBox}
      <p className="settings-drawer__hint">
        Word-by-word translation is English only. It is independent of the verse translation you
        choose.
      </p>
      <h2 className="settings-drawer__label">On click:</h2>
      <div className="settings-drawer__chips">
        <Chip
          checked={false}
          disabled
          onChange={(on) =>
            updateDisplay({
              wordClick: toggle<WordClickAction>(display.wordClick, "recitation", on),
            })
          }
        >
          Recitation
        </Chip>
      </div>
      <h2 className="settings-drawer__label">On hold/hover:</h2>
      <div className="settings-drawer__chips">
        <Chip
          checked={display.wordHover.includes("translation")}
          onChange={(on) =>
            updateDisplay({
              wordHover: toggle<WordHoverAction>(display.wordHover, "translation", on),
            })
          }
        >
          Translation
        </Chip>
        <Chip checked={false} disabled onChange={() => undefined}>
          Transliteration
        </Chip>
      </div>
      <h2 className="settings-drawer__label">Below word:</h2>
      <div className="settings-drawer__chips">
        <Chip
          checked={display.wordBelow.includes("translation")}
          onChange={(on) =>
            updateDisplay({
              wordBelow: toggle<WordBelowAction>(display.wordBelow, "translation", on),
            })
          }
        >
          Translation
        </Chip>
        <Chip checked={false} disabled onChange={() => undefined}>
          Transliteration
        </Chip>
      </div>
      <SizeStepper
        label="word-by-word"
        onChange={(next) => updateDisplay({ wordScale: next })}
        value={display.wordScale}
      />
      <p className="settings-drawer__hint">
        These choices are saved on this device. Word recitation and word transliteration are not
        available yet.
      </p>
    </section>
  );
}

export function ReadingPanel({
  baseId,
  preferences,
  updatePreference,
}: Readonly<{
  baseId: string;
  preferences: Preferences;
  updatePreference: UpdatePreference;
}>) {
  return (
    <section
      aria-labelledby={`${baseId}-tab-reading`}
      id={`${baseId}-panel-reading`}
      role="tabpanel"
    >
      <fieldset className="settings-drawer__fieldset">
        <legend className="settings-drawer__label">Reading layout</legend>
        <label className="settings-drawer__check">
          <input
            checked={preferences.readingMode === "continuous"}
            name={`${baseId}-mode`}
            onChange={() => updatePreference("readingMode", "continuous")}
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
  );
}

const THEME_LABEL: Record<ThemePreference, string> = {
  light: "Light",
  dark: "Dark",
  system: "Match device",
};

export function ThemePanel({
  baseId,
  theme,
}: Readonly<{ baseId: string; theme: ThemePreference }>) {
  return (
    <section aria-labelledby={`${baseId}-tab-theme`} id={`${baseId}-panel-theme`} role="tabpanel">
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
  );
}
