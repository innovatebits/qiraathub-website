import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AyahAudioPlayer, ayahAfterEnded } from "./AyahAudioPlayer";

describe("AyahAudioPlayer availability", () => {
  it("does not render playback controls when audio flag is false", () => {
      const markup = renderToStaticMarkup(
        createElement(AyahAudioPlayer, {
          surahNumber: 1,
          ayahNumber: 1,
          ayahCount: 7,
          audioEnabled: false,
          onAyahChange: () => undefined,
        }),
      );

      expect(markup).toContain("Recitation is not available right now.");
      expect(markup).not.toContain("<audio");
      expect(markup).not.toContain("Reciter");
  });

  it("renders playback controls when audio flag is true", () => {
    const markup = renderToStaticMarkup(
      createElement(AyahAudioPlayer, {
        surahNumber: 1,
        ayahNumber: 1,
        ayahCount: 7,
        audioEnabled: true,
        onAyahChange: () => undefined,
      }),
    );

    expect(markup).toContain("Ayah recitation");
    expect(markup).toContain("AlQuran Cloud source details");
  });
});

describe("AyahAudioPlayer bar variant", () => {
  const bar = (extra: Record<string, unknown> = {}) =>
    renderToStaticMarkup(
      createElement(AyahAudioPlayer, {
        surahNumber: 2,
        ayahNumber: 5,
        ayahCount: 286,
        audioEnabled: true,
        onAyahChange: () => undefined,
        variant: "bar",
        ...extra,
      }),
    );

  it("renders a compact bar with labelled previous/next buttons, native controls and options", () => {
    const markup = bar();
    expect(markup).toContain("audio-bar");
    expect(markup).toContain('aria-label="Previous ayah"');
    expect(markup).toContain('aria-label="Next ayah"');
    expect(markup).toContain("<audio");
    expect(markup).toContain("controls");
    expect(markup).toContain("Playback options");
    expect(markup).toContain("AlQuran Cloud source details");
    expect(markup).not.toContain("audio-player ");
  });

  it("only autoplays after a play request", () => {
    expect(bar()).not.toContain("autoPlay");
    expect(bar({ autoPlayNonce: 1 })).toMatch(/autoplay/iu);
  });

  it("disables previous on the first ayah and next on the last", () => {
    expect(bar({ ayahNumber: 1 })).toMatch(/disabled=""[^>]*aria-label="Previous ayah"|aria-label="Previous ayah"[^>]*disabled=""/u);
    expect(bar({ ayahNumber: 286 })).toMatch(/aria-label="Next ayah"[^>]*disabled=""|disabled=""[^>]*aria-label="Next ayah"/u);
  });

  it("is not rendered when audio is off", () => {
    expect(bar({ audioEnabled: false })).toContain("Recitation is not available right now.");
  });
});

describe("ayahAfterEnded", () => {
  it("advances only while auto-playing and not repeating, and stops at the last ayah", () => {
    expect(ayahAfterEnded(3, 7, true, false)).toBe(4);
    expect(ayahAfterEnded(3, 7, false, false)).toBeNull();
    expect(ayahAfterEnded(3, 7, true, true)).toBeNull();
    expect(ayahAfterEnded(7, 7, true, false)).toBeNull();
  });
});
