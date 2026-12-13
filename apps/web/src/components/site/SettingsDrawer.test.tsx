import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ReaderPreferencesProvider } from "../quran/ReaderPreferences";
import { SettingsDrawer, TransliterationSelect, TranslationSelect } from "./SettingsDrawer";

const preview = {
  ayahs: [
    { number: 1, arabic: "بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ", translation: "In the Name of Allah" },
    { number: 2, arabic: "x", translation: "All praise" },
  ],
  words: [{ arabic: "بِسْمِ", gloss: "In (the) name" }],
};

function render(
  features: { translations: boolean; transliteration: boolean; mushafLayout: boolean; wordByWord?: boolean },
  withPreview = false,
) {
  return renderToStaticMarkup(
    createElement(
      ReaderPreferencesProvider,
      null,
      createElement(SettingsDrawer, { features, ...(withPreview ? { preview } : {}) }),
    ),
  );
}

describe("SettingsDrawer", () => {
  it("renders a labelled trigger and a modal dialog with a tablist", () => {
    const markup = render({ translations: false, transliteration: false, mushafLayout: false });
    expect(markup).toContain('aria-label="Reading settings"');
    expect(markup).toContain("<dialog");
    expect(markup).toContain('role="tablist"');
    expect(markup).toContain("Font size");
    expect(markup).toContain("Reset");
    expect(markup).toContain("Done");
  });

  it("shows only the tabs whose features are enabled", () => {
    const none = render({ translations: false, transliteration: false, mushafLayout: false });
    expect(none).not.toContain(">Translation<");
    expect(none).not.toContain(">Reading<");
    // Theme does not depend on any reader feature.
    expect(none).toContain(">Theme<");

    const all = render({ translations: true, transliteration: true, mushafLayout: true });
    expect(all).toContain(">Translation<");
    expect(all).toContain(">Reading<");
  });

  it("starts on the Arabic tab with the font-size controls and is honest about missing script options", () => {
    const markup = render({ translations: true, transliteration: false, mushafLayout: false });
    expect(markup).toContain('aria-selected="true"');
    expect(markup).toContain("Decrease Arabic font size");
    expect(markup).toContain("Increase Arabic font size");
    expect(markup).toContain("Uthmani");
    expect(markup).toContain("not available yet");
  });

  it("shows a Preview of Al-Fatihah that follows the Arabic settings", () => {
    const markup = render({ translations: true, transliteration: false, mushafLayout: false }, true);
    expect(markup).toContain("Preview:");
    expect(markup).toContain("بِسْمِ ٱللَّهِ");
    expect(markup).toContain("In the Name of Allah");
    // Default Arabic size 4 is 1.875rem.
    expect(markup).toContain("font-size:1.875rem");
  });

  it("adds a Word By Word tab with the click, hover and below-word options when the feature is on", () => {
    const off = render({ translations: true, transliteration: false, mushafLayout: false });
    expect(off).not.toContain(">Word By Word<");
    const on = render({ translations: true, transliteration: false, mushafLayout: false, wordByWord: true });
    expect(on).toContain(">Word By Word<");
  });

  it("lists downloaded translations grouped by language after the bundled one", () => {
    const markup = renderToStaticMarkup(
      createElement(
        ReaderPreferencesProvider,
        null,
        createElement(TranslationSelect, {
          id: "t",
          translations: [
            { id: "abdul-haleem", name: "Abdul Haleem", language: "English" },
            { id: "muhammad-hamidullah", name: "Muhammad Hamidullah", language: "French" },
          ],
        }),
      ),
    );
    expect(markup).toContain('<optgroup label="English">');
    expect(markup).toContain('<optgroup label="French">');
    expect(markup).toContain('value="muhammad-hamidullah"');
    expect(markup).toContain("Saheeh International (English)");
    expect(markup).toContain("Arabic only");
  });

  it("offers downloaded transliterations after the bundled English one", () => {
    const markup = renderToStaticMarkup(
      createElement(
        ReaderPreferencesProvider,
        null,
        createElement(TransliterationSelect, {
          id: "x",
          transliterations: [{ id: "turkish-transliteration", name: "Turkish transliteration", language: "Turkish" }],
        }),
      ),
    );
    expect(markup).toContain("English (tajweed)");
    expect(markup).toContain('value="turkish-transliteration"');
  });
});
