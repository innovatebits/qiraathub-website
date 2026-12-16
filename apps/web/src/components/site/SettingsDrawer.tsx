"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { useReaderPreferences } from "@/components/quran/ReaderPreferences";
import { wrapDialogFocus } from "@/lib/dialog-focus";
import {
  setThemePreference,
  THEME_PREFERENCES,
  type ThemePreference,
} from "@/lib/theme";
import { OPEN_SETTINGS_EVENT } from "@/lib/reader-events";
import { useThemePreference } from "@/lib/use-theme";
import {
  loadTranslationFile,
  setExtraTransliterationId,
  setExtraTranslationId,
  useExtraTransliterationId,
  useExtraTranslationId,
} from "@/lib/extra-translation";
import { QuranText } from "@/components/quran/QuranText";
import { GlyphFontFaces } from "@/components/quran/GlyphFontFaces";
import { glyphPagesOf, type GlyphWord } from "@/lib/glyph-font";
import {
  arabicSizeRem,
  clampScale,
  DEFAULT_DISPLAY,
  MAX_SCALE,
  MIN_SCALE,
  resetDisplay,
  translationSizeRem,
  updateDisplay,
  useReaderDisplay,
  wordSizeRem,
  type TranslationLayout,
  type WordBelowAction,
  type WordClickAction,
  type WordHoverAction,
} from "@/lib/reader-display";

export type DrawerTranslation = Readonly<{
  id: string;
  name: string;
  language: string;
}>;

type DrawerFeatures = Readonly<{
  translations: boolean;
  transliteration: boolean;
  mushafLayout: boolean;
  wordByWord?: boolean;
}>;

/** Al-Fatihah, shown in the Preview box so a change is visible before the panel is closed. */
export type DrawerPreview = Readonly<{
  ayahs: readonly {
    number: number;
    arabic: string;
    translation: string | null;
    /** QPC glyph words, so the preview shows the same script as the reader. */
    glyphWords?: readonly GlyphWord[] | null;
  }[];
  words: readonly { arabic: string; gloss: string | null; glyph?: GlyphWord | null }[];
}>;

type TabId = "arabic" | "translation" | "words" | "reading" | "theme";

const THEME_LABEL: Record<ThemePreference, string> = {
  light: "Light",
  dark: "Dark",
  system: "Match device",
};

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

/** The 1 to 10 size control: minus, the current step, plus. */
function SizeStepper({
  label,
  value,
  onChange,
}: Readonly<{
  label: string;
  value: number;
  onChange: (next: number) => void;
}>) {
  return (
    <div className="settings-drawer__row">
      <h2 className="settings-drawer__label">Font size</h2>
      <div className="settings-drawer__stepper">
        <button
          aria-label={`Decrease ${label} font size`}
          className="qr-pill"
          disabled={value <= MIN_SCALE}
          onClick={() => onChange(clampScale(value - 1))}
          type="button"
        >
          −
        </button>
        <span aria-live="polite" className="settings-drawer__value">
          {value}
        </span>
        <button
          aria-label={`Increase ${label} font size`}
          className="qr-pill"
          disabled={value >= MAX_SCALE}
          onClick={() => onChange(clampScale(value + 1))}
          type="button"
        >
          +
        </button>
      </div>
    </div>
  );
}

/** A toggle chip: on shows a check, like quran.com's word-by-word options. */
function Chip({
  checked,
  disabled,
  onChange,
  children,
}: Readonly<{
  checked: boolean;
  disabled?: boolean;
  onChange: (next: boolean) => void;
  children: ReactNode;
}>) {
  return (
    <button
      aria-pressed={checked}
      className="settings-drawer__chip"
      disabled={disabled}
      onClick={() => onChange(!checked)}
      type="button"
    >
      {checked ? <span aria-hidden="true">✓ </span> : null}
      {children}
    </button>
  );
}

function toggle<T extends string>(list: readonly T[], item: T, on: boolean) {
  return on
    ? [...list.filter((entry) => entry !== item), item]
    : list.filter((entry) => entry !== item);
}

/** The live Preview box at the top of each tab; it follows the settings below it. */
function PreviewBox({
  tab,
  preview,
  translationTexts,
  showTranslation,
}: Readonly<{
  tab: TabId;
  preview: DrawerPreview;
  translationTexts: Record<string, string> | null;
  showTranslation: boolean;
}>) {
  const display = useReaderDisplay();
  const first = preview.ayahs[0];
  if (!first) return null;
  const translationOf = (ayah: DrawerPreview["ayahs"][number]) =>
    translationTexts
      ? (translationTexts[String(ayah.number)] ?? null)
      : ayah.translation;
  const translationStyle = {
    fontSize: `${translationSizeRem(display.translationScale)}rem`,
    textAlign:
      display.translationLayout === "justified"
        ? ("justify" as const)
        : undefined,
  };

  return (
    <div aria-label="Preview" className="settings-drawer__preview" role="group">
      <p className="settings-drawer__preview-title">Preview:</p>
      <GlyphFontFaces pages={glyphPagesOf([first.glyphWords, ...preview.words.map((word) => (word.glyph ? [word.glyph] : null))])} />
      {tab === "words" ? (
        <p
          className="settings-drawer__preview-words"
          dir="rtl"
          lang="ar"
        >
          {preview.words.map((word, index) => (
            <span className="settings-drawer__word" key={index}>
              {display.wordHover.includes("translation") &&
              index === 2 &&
              word.gloss ? (
                <span
                  className="settings-drawer__tooltip"
                  dir="ltr"
                  role="tooltip"
                >
                  {word.gloss}
                </span>
              ) : null}
              <QuranText
                as="span"
                baseRem={arabicSizeRem(DEFAULT_DISPLAY.arabicScale)}
                className="settings-drawer__word-text"
                glyphWords={word.glyph ? [word.glyph] : null}
                text={word.arabic}
              />
              {display.wordBelow.includes("translation") && word.gloss ? (
                <span
                  className="settings-drawer__word-below"
                  dir="ltr"
                  style={{ fontSize: `${wordSizeRem(display.wordScale)}rem` }}
                >
                  {word.gloss}
                </span>
              ) : null}
            </span>
          ))}
        </p>
      ) : (
        <QuranText
          baseRem={arabicSizeRem(DEFAULT_DISPLAY.arabicScale)}
          className="settings-drawer__preview-arabic"
          glyphWords={first.glyphWords}
          text={first.arabic}
        />
      )}
      {showTranslation && tab === "translation"
        ? preview.ayahs.map((ayah) => {
            const text = translationOf(ayah);
            return text ? (
              <p
                className="settings-drawer__preview-translation"
                key={ayah.number}
                style={translationStyle}
              >
                {ayah.number}. {text}
              </p>
            ) : null;
          })
        : null}
      {showTranslation && tab !== "translation" && translationOf(first) ? (
        <p
          className="settings-drawer__preview-translation"
          style={translationStyle}
        >
          {translationOf(first)}
        </p>
      ) : null}
    </div>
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
  preview,
}: Readonly<{
  features: DrawerFeatures;
  translations?: readonly DrawerTranslation[];
  transliterations?: readonly DrawerTranslation[];
  preview?: DrawerPreview;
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
  if (features.wordByWord) tabs.push({ id: "words", label: "Word By Word" });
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

  const display = useReaderDisplay();
  const extraId = useExtraTranslationId();
  const extraChoice = translations.find((item) => item.id === extraId);
  const [loadedTexts, setLoadedTexts] = useState<{
    id: string;
    texts: Record<string, string>;
  } | null>(null);
  useEffect(() => {
    if (!extraChoice) return;
    let active = true;
    // A failed load falls back to the bundled translation in the preview.
    loadTranslationFile(extraChoice.id, 1)
      .then((texts) => active && setLoadedTexts({ id: extraChoice.id, texts }))
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [extraChoice]);
  const previewTexts =
    extraChoice && loadedTexts?.id === extraChoice.id
      ? loadedTexts.texts
      : null;
  const showPreviewTranslation =
    features.translations && preferences.translationId !== "none";
  const previewBox = preview ? (
    <PreviewBox
      preview={preview}
      showTranslation={showPreviewTranslation}
      tab={activeTab}
      translationTexts={previewTexts}
    />
  ) : null;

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
        onKeyDown={wrapDialogFocus}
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
              {previewBox}
              <div
                aria-label="Script"
                className="settings-drawer__segments"
                role="group"
              >
                <button
                  aria-pressed="true"
                  className="settings-drawer__segment"
                  type="button"
                >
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
                Script style (IndoPak, Tajweed) and the glyph font choice are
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
              {previewBox}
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
                  <SizeStepper
                    label="translation"
                    onChange={(next) =>
                      updateDisplay({ translationScale: next })
                    }
                    value={display.translationScale}
                  />
                  <fieldset className="settings-drawer__fieldset settings-drawer__layouts">
                    <legend className="settings-drawer__label">
                      Translation layout
                    </legend>
                    {TRANSLATION_LAYOUT_OPTIONS.map((option) => (
                      <label
                        className="settings-drawer__card"
                        data-checked={display.translationLayout === option.id}
                        key={option.id}
                      >
                        <span>
                          <span className="settings-drawer__card-title">
                            {option.label}
                          </span>
                          <span className="settings-drawer__card-hint">
                            {option.hint}
                          </span>
                        </span>
                        <input
                          checked={display.translationLayout === option.id}
                          name={`${baseId}-layout`}
                          onChange={() =>
                            updateDisplay({ translationLayout: option.id })
                          }
                          type="radio"
                        />
                      </label>
                    ))}
                  </fieldset>
                </>
              ) : null}
            </section>
          ) : null}

          {activeTab === "words" ? (
            <section
              aria-labelledby={`${baseId}-tab-words`}
              id={`${baseId}-panel-words`}
              role="tabpanel"
            >
              {previewBox}
              <p className="settings-drawer__hint">
                Word-by-word translation is English only. It is independent of
                the verse translation you choose.
              </p>
              <h2 className="settings-drawer__label">On click:</h2>
              <div className="settings-drawer__chips">
                <Chip
                  checked={false}
                  disabled
                  onChange={(on) =>
                    updateDisplay({
                      wordClick: toggle<WordClickAction>(
                        display.wordClick,
                        "recitation",
                        on,
                      ),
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
                      wordHover: toggle<WordHoverAction>(
                        display.wordHover,
                        "translation",
                        on,
                      ),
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
                      wordBelow: toggle<WordBelowAction>(
                        display.wordBelow,
                        "translation",
                        on,
                      ),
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
                These choices are saved on this device. Word recitation and word
                transliteration are not available yet.
              </p>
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
              resetDisplay();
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
