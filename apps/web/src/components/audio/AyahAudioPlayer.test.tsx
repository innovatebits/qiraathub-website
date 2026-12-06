import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AyahAudioPlayer } from "./AyahAudioPlayer";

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
