import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { getSurah, getSurahDetails, getSurahIndex } from "@qiraathub/quran-data/reader";
import { buildFeatureFlags } from "../../lib/features/features";
import {
  clearPersonalAyahState,
  dispatchPersonalAyahCommand,
  PERSONAL_AYAH_COMMAND_EVENT,
  setPersonalAyahState,
  type PersonalAyahCommand,
} from "../../lib/personal/personal-ayah-store";
import { ReaderPreferencesProvider } from "./ReaderPreferences";
import { SurahReaderV2 } from "./SurahReaderV2";

function render(flags: Record<string, string>) {
  const features = buildFeatureFlags({ translations: "true", ...flags });
  const surah = getSurah(1, { translations: true })!;
  return renderToStaticMarkup(
    createElement(
      ReaderPreferencesProvider,
      null,
      createElement(SurahReaderV2, {
        surah,
        details: getSurahDetails(1),
        features,
        nextSurah: getSurahIndex()[1],
      }),
    ),
  );
}

afterEach(() => clearPersonalAyahState());

describe("SurahReaderV2 per-verse personal buttons", () => {
  it("renders no bookmark, note or position buttons when those flags are off", () => {
    const markup = render({});
    expect(markup).not.toContain("Bookmark ayah");
    expect(markup).not.toContain("Notes for ayah");
    expect(markup).not.toContain("Save reading position at ayah");
  });

  it("renders one named button per verse for each enabled personal feature", () => {
    const markup = render({ bookmarks: "true", notes: "true", readingProgress: "true" });
    for (const label of ["Bookmark ayah", "Notes for ayah", "Save reading position at ayah"]) {
      expect(markup.match(new RegExp(`aria-label="${label} \\d"`, "gu"))).toHaveLength(7);
    }
    expect(markup).toContain('aria-pressed="false"');
  });

  it("keeps personal buttons disabled until the owner's data has loaded", () => {
    // Server render uses the empty store snapshot (ready: false), so every
    // per-verse personal button (7 ayahs x bookmark/notes/position) is disabled
    // and the bookmark control carries its live accessible name.
    const loading = render({ bookmarks: "true", notes: "true", readingProgress: "true" });
    expect(loading).toContain('aria-label="Bookmark ayah 1"');
    expect(loading.match(/disabled=""/gu)).toHaveLength(21);
  });

  it("is not affected by state published for a different surah", () => {
    setPersonalAyahState({ surahNumber: 2, ready: true, bookmarkedAyahs: new Set([1]), noteCounts: { 1: 3 } });
    const markup = render({ bookmarks: "true", notes: "true" });
    expect(markup).not.toContain("Remove bookmark");
    expect(markup).not.toContain("(3)");
  });

  it("dispatches a typed command on the shared event channel", () => {
    const target = new EventTarget();
    vi.stubGlobal("window", target);
    const listener = vi.fn();
    target.addEventListener(PERSONAL_AYAH_COMMAND_EVENT, (event) =>
      listener((event as CustomEvent<PersonalAyahCommand>).detail),
    );
    dispatchPersonalAyahCommand({ type: "toggle-bookmark", surahNumber: 1, ayahNumber: 3 });
    vi.unstubAllGlobals();
    expect(listener).toHaveBeenCalledWith({ type: "toggle-bookmark", surahNumber: 1, ayahNumber: 3 });
  });
});
