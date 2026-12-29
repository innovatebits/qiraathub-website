import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({ flags: {} as Record<string, boolean> }));

vi.mock("@/lib/features/features", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/features/features")>()),
  isFeatureEnabled: (flag: string) => state.flags[flag] === true,
}));
vi.mock("@/lib/features/feature-availability", async () => {
  const { buildFeatureFlags } = await import("@/lib/features/features");
  return {
    getFeatureAvailability: () =>
      buildFeatureFlags({
        translations: "true",
        transliteration: "true",
        wordByWord: "true",
        tafsir: "true",
        audio: "true",
        glyphScript: "true",
        surahHeaders: "true",
        mushafLayout: "true",
        surahDescriptions: "true",
      }),
  };
});
vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
}));

import SourcesAndAttributionsPage, { metadata } from "./page";

describe("sources and attributions page", () => {
  beforeEach(() => {
    state.flags = { pageAbout: true, pageContact: true };
  });

  it("is not found while the About page flag is off", () => {
    state.flags = {};
    expect(() => SourcesAndAttributionsPage()).toThrow("NEXT_NOT_FOUND");
  });

  it("credits every resource family with source links", () => {
    const markup = renderToStaticMarkup(SourcesAndAttributionsPage());
    for (const heading of [
      "Arabic Quran text and script",
      "Translations",
      "Transliteration",
      "Word-by-word translation",
      "Tafsir",
      "Surah and Juz metadata, and artwork",
      "Audio recitation",
      "Fonts",
    ]) {
      expect(markup).toContain(heading);
    }
    expect(markup).toContain("Saheeh International");
    expect(markup).toContain("Mishary Rashid Alafasy");
    expect(markup).toContain("Naveed Ahmad and Muath Ahmed Ibn-Hassan");
    expect(markup).toContain("SIL Open Font License 1.1");
    expect(markup).toContain('href="https://qul.tarteel.ai/resources/quran-script/82"');
    expect(markup).toContain('href="/disclaimer"');
    expect(markup).toContain("not a claim about its licence");
  });

  it("exposes no internal rights-review metadata in page or metadata", () => {
    const markup = renderToStaticMarkup(SourcesAndAttributionsPage()).toLowerCase();
    const meta = JSON.stringify(metadata).toLowerCase();
    for (const term of [
      "unreviewed",
      "unknown",
      "unverified",
      "rights-review",
      "not cleared",
      "sha256",
    ]) {
      expect(markup).not.toContain(term);
      expect(meta).not.toContain(term);
    }
  });

  it("links to Contact only when that page is on", () => {
    expect(renderToStaticMarkup(SourcesAndAttributionsPage())).toContain('href="/contact"');
    state.flags = { pageAbout: true };
    expect(renderToStaticMarkup(SourcesAndAttributionsPage())).not.toContain('href="/contact"');
  });
});
