"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { useReaderPreferences } from "@/components/quran/ReaderPreferences";
import { wrapDialogFocus } from "@/lib/platform/dialog-focus";
import { setThemePreference } from "@/lib/site/theme";
import { OPEN_SETTINGS_EVENT } from "@/lib/reader/reader-events";
import { useThemePreference } from "@/lib/site/use-theme";
import { resetDisplay, useReaderDisplay } from "@/lib/reader/reader-display";
import { PreviewBox } from "./settings-drawer/PreviewBox";
import {
  ArabicPanel,
  ReadingPanel,
  ThemePanel,
  TranslationPanel,
  WordsPanel,
} from "./settings-drawer/panels";
import type {
  DrawerFeatures,
  DrawerPreview,
  DrawerTranslation,
  TabId,
} from "./settings-drawer/types";
import { usePreviewTranslation } from "./settings-drawer/use-preview-translation";

export { TranslationSelect, TransliterationSelect } from "./settings-drawer/selects";
export type { DrawerPreview, DrawerTranslation } from "./settings-drawer/types";

/**
 * Reader settings drawer. Changes apply immediately to the page behind the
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
  translations?: readonly DrawerTranslation[] | undefined;
  transliterations?: readonly DrawerTranslation[] | undefined;
  preview?: DrawerPreview | undefined;
}>) {
  const { preferences, updatePreference, resetPreferences } = useReaderPreferences();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const baseId = useId();
  const tabs: { id: TabId; label: string }[] = [{ id: "arabic", label: "Arabic" }];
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

  function onTabKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const offset = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (offset === 0) return;
    event.preventDefault();
    const next = tabs[(index + offset + tabs.length) % tabs.length]!;
    setActiveTab(next.id);
    document.getElementById(`${baseId}-tab-${next.id}`)?.focus();
  }

  const display = useReaderDisplay();
  const previewTexts = usePreviewTranslation(translations);
  const showPreviewTranslation = features.translations && preferences.translationId !== "none";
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
          <div aria-label="Settings sections" className="settings-drawer__tabs" role="tablist">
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
            <ArabicPanel baseId={baseId} display={display} previewBox={previewBox} />
          ) : null}

          {activeTab === "translation" ? (
            <TranslationPanel
              baseId={baseId}
              display={display}
              features={features}
              preferences={preferences}
              previewBox={previewBox}
              translations={translations}
              transliterations={transliterations}
              updatePreference={updatePreference}
            />
          ) : null}

          {activeTab === "words" ? (
            <WordsPanel baseId={baseId} display={display} previewBox={previewBox} />
          ) : null}

          {activeTab === "reading" ? (
            <ReadingPanel
              baseId={baseId}
              preferences={preferences}
              updatePreference={updatePreference}
            />
          ) : null}

          {activeTab === "theme" ? <ThemePanel baseId={baseId} theme={theme} /> : null}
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
          <button className="qr-pill qr-pill--primary" onClick={close} type="button">
            Done
          </button>
        </div>
      </dialog>
    </>
  );
}
