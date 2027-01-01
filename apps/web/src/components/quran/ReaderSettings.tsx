"use client";

import Link from "next/link";
import type { FeatureFlags } from "@/lib/features/features";
import { useReaderPreferences } from "@/components/quran/ReaderPreferences";
import { SizeStepper } from "@/components/site/settings-drawer/controls";
import { TranslationSelect } from "@/components/site/settings-drawer/selects";
import type { DrawerTranslation } from "@/components/site/settings-drawer/types";
import { resetDisplay, updateDisplay, useReaderDisplay } from "@/lib/reader/reader-display";
import { setThemePreference, THEME_PREFERENCES, type ThemePreference } from "@/lib/site/theme";
import { useThemePreference } from "@/lib/site/use-theme";

const THEME_LABEL: Record<ThemePreference, string> = {
  light: "Light",
  dark: "Dark",
  system: "Match device",
};

export function ReaderSettings({
  features,
  translations = [],
}: {
  features: FeatureFlags;
  translations?: readonly DrawerTranslation[];
}) {
  const {
    preferences,
    updatePreference,
    resetPreferences,
    isAuthenticated,
    syncStatus,
    showSignInPrompt,
    requestPreferenceSync,
    dismissSignInPrompt,
  } = useReaderPreferences();
  const display = useReaderDisplay();
  const theme = useThemePreference();

  const syncStatusMessage = {
    checking: "Checking your account…",
    "device-only": "Preferences save automatically in this browser on this device.",
    syncing: "Syncing preferences to your account…",
    synced: "Preferences are saved and synced to your account.",
    error: "Account sync is unavailable. Your changes remain saved on this device.",
  }[syncStatus];

  return (
    <section aria-labelledby="preferences-heading" className="reader-settings mt-8 space-y-6">
      <h1 className="text-3xl font-semibold tracking-tight text-[var(--green)]" id="preferences-heading">
        Reading preferences
      </h1>

      <fieldset className="reader-settings__fieldset rounded-xl border bg-[var(--paper)] p-5 sm:p-7">
        <legend className="px-2 text-sm font-semibold text-[var(--green)]">Reading layout</legend>
        <div className="mt-2 grid gap-3 sm:grid-cols-2">
          <label className="reader-settings__option flex cursor-pointer items-start gap-3 rounded-lg border p-4">
            <input
              checked={preferences.readingMode === "continuous"}
              name="reading-mode"
              onChange={() => updatePreference("readingMode", "continuous")}
              type="radio"
              value="continuous"
            />
            <span>
              <span className="block text-sm font-semibold text-[var(--green)]">Continuous</span>
              <span className="mt-1 block text-xs leading-5 text-[var(--muted)]">
                Read ayahs in a simple scrolling list.
              </span>
            </span>
          </label>
          {features.mushafLayout ? (
          <label className="reader-settings__option flex cursor-pointer items-start gap-3 rounded-lg border p-4">
            <input
              checked={preferences.readingMode === "mushaf"}
              name="reading-mode"
              onChange={() => updatePreference("readingMode", "mushaf")}
              type="radio"
              value="mushaf"
            />
            <span>
              <span className="block text-sm font-semibold text-[var(--green)]">Mushaf-style page</span>
              <span className="mt-1 block text-xs leading-5 text-[var(--muted)]">
                Read within a calm, page-like frame.
              </span>
            </span>
          </label>
          ) : null}
        </div>
      </fieldset>

      <div className="grid gap-6 sm:grid-cols-2">
        {features.translations ? (
        <div className="panel p-5">
          <label
            className="block text-sm font-semibold text-[var(--green)]"
            htmlFor="settings-translation"
          >
            Translation
          </label>
          <div className="mt-3">
            <TranslationSelect id="settings-translation" translations={translations} />
          </div>
          <span className="mt-2 block text-xs leading-5 text-[var(--muted)]">
            The same catalogue as the reader settings drawer. Downloaded translations stay on
            this device; Saheeh International and Arabic only sync with your account.
          </span>
        </div>
        ) : null}

        {features.transliteration ? (
        <label className="flex items-start gap-3 panel p-5">
          <input
            checked={preferences.showTransliteration}
            className="mt-1"
            onChange={(event) => updatePreference("showTransliteration", event.currentTarget.checked)}
            type="checkbox"
          />
          <span>
            <span className="block text-sm font-semibold text-[var(--green)]">
              Show English transliteration
            </span>
            <span className="mt-1 block text-xs leading-5 text-[var(--muted)]">
              Transliteration is a reading aid, not a translation of the Quran.
            </span>
          </span>
        </label>
        ) : null}
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <div className="panel p-5">
          <span className="block text-sm font-semibold text-[var(--green)]">Arabic text size</span>
          <SizeStepper
            label="Arabic"
            onChange={(next) => updateDisplay({ arabicScale: next })}
            value={display.arabicScale}
          />
          <span className="mt-2 block text-xs leading-5 text-[var(--muted)]">
            Ten steps, applied to the reader immediately and saved on this device — the same
            control as the reader settings drawer.
          </span>
        </div>

        <fieldset className="panel p-5">
          <legend className="px-2 text-sm font-semibold text-[var(--green)]">Colour theme</legend>
          <div className="mt-2 space-y-2">
            {THEME_PREFERENCES.map((option) => (
              <label className="flex items-center gap-3 text-sm" key={option}>
                <input
                  checked={theme === option}
                  name="colour-theme"
                  onChange={() => setThemePreference(option)}
                  type="radio"
                  value={option}
                />
                <span>{THEME_LABEL[option]}</span>
              </label>
            ))}
          </div>
          <span className="mt-2 block text-xs leading-5 text-[var(--muted)]">
            Saved on this device and applied immediately.
          </span>
        </fieldset>
      </div>

      <div>
        <p className="text-sm text-[var(--muted)]" role="status">
          {syncStatusMessage}
        </p>
        <button
          className="button-secondary mt-3"
          onClick={() => {
            resetPreferences();
            resetDisplay();
            setThemePreference("system");
          }}
          type="button"
        >
          Reset to defaults
        </button>
        {!isAuthenticated ? (
          <button
            className="button-secondary mt-3 disabled:opacity-50"
            disabled={syncStatus === "checking"}
            onClick={requestPreferenceSync}
            type="button"
          >
            Sync preferences across devices
          </button>
        ) : null}
        {showSignInPrompt ? (
          <aside
            aria-labelledby="preference-sign-in-heading"
            className="preference-prompt mt-4"
            role="status"
          >
            <h2 className="text-sm font-semibold text-[var(--green)]" id="preference-sign-in-heading">
              Want to personalize your experience?
            </h2>
            <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
              Sign in to save your personal features across devices.
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <Link className="button-primary" href="/sign-in">
                Sign in
              </Link>
              <button
                className="button-secondary"
                onClick={dismissSignInPrompt}
                type="button"
              >
                Continue reading as guest
              </button>
            </div>
          </aside>
        ) : null}
      </div>
      <Link className="inline-block text-sm font-semibold text-[var(--green)] hover:underline" href="/quran">
        Return to the Quran reader
      </Link>
    </section>
  );
}