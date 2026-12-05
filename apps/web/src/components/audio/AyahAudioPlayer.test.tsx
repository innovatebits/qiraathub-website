import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AyahAudioPlayer } from "./AyahAudioPlayer";

describe("AyahAudioPlayer availability", () => {
  it.each([false, true])(
    "does not render playback controls when audio flag is %s and no reciter is cleared",
    (audioEnabled) => {
      const markup = renderToStaticMarkup(
        createElement(AyahAudioPlayer, {
          surahNumber: 1,
          ayahNumber: 1,
          ayahCount: 7,
          audioEnabled,
          onAyahChange: () => undefined,
        }),
      );

      expect(markup).toContain("Recitation is not available right now.");
      expect(markup).not.toContain("<audio");
      expect(markup).not.toContain("Reciter");
    },
  );
});
