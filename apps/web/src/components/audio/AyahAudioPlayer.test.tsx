import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AyahAudioPlayer, ayahAfterEnded, formatClock } from "./AyahAudioPlayer";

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

  it("renders a branded dock with labelled transport, a seek slider and playback options", () => {
    const markup = bar({ surahName: "Al-Baqarah" });
    expect(markup).toContain("audio-bar");
    expect(markup).toContain("Al-Baqarah");
    expect(markup).toContain("Ayah 5 of 286");
    expect(markup).toContain('aria-label="Previous ayah"');
    expect(markup).toContain('aria-label="Next ayah"');
    expect(markup).toContain('aria-label="Play recitation"');
    expect(markup).toContain('aria-label="Seek within ayah"');
    expect(markup).toContain('aria-label="Repeat ayah"');
    expect(markup).toContain("<audio");
    // The browser's own control strip is replaced by the dock.
    expect(markup).not.toMatch(/<audio[^>]*\scontrols/u);
    expect(markup).toContain("Playback options");
    expect(markup).toContain('aria-label="Playback speed"');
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

describe("formatClock", () => {
  it("formats seconds as m:ss and treats unknown lengths as zero", () => {
    expect(formatClock(0)).toBe("0:00");
    expect(formatClock(7.9)).toBe("0:07");
    expect(formatClock(65)).toBe("1:05");
    expect(formatClock(Number.NaN)).toBe("0:00");
    expect(formatClock(Number.POSITIVE_INFINITY)).toBe("0:00");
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
