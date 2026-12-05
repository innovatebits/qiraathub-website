import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { buildFeatureFlags } from "../../lib/features";
import type { HomeLearningEntry } from "../../lib/home-content";
import { HomePageContent } from "./HomePageContent";
import type { QuranSurahSummary } from "@qiraathub/quran-data/reader";

const surahs: QuranSurahSummary[] = [
  { number: 1, nameArabic: "الفاتحة", nameTransliteration: "Al-Fātiĥah", ayahCount: 7 },
  { number: 2, nameArabic: "البقرة", nameTransliteration: "Al-Baqarah", ayahCount: 286 },
  { number: 3, nameArabic: "آل عمران", nameTransliteration: "Āli ‘Imrān", ayahCount: 200 },
];

const learningEntry: HomeLearningEntry = { href: "/learn", label: "Start the first lesson" };

function render(env: Record<string, string> = {}, entry: HomeLearningEntry | null = null) {
  return renderToStaticMarkup(
    createElement(HomePageContent, {
      features: buildFeatureFlags(env),
      learningEntry: entry,
      quickStartSurah: surahs[0],
      surahs,
    }),
  );
}

describe("HomePageContent", () => {
  it("keeps the guest reading entry points available when every optional flag is off", () => {
    const markup = render();

    expect(markup).toContain("Read the Quran. Learn at your own pace.");
    expect(markup).toContain("No account required. Start reading immediately.");
    expect(markup).toContain('href="/quran"');
    expect(markup).toContain('href="/surah/1"');
    expect(markup).toContain('href="/surah/2"');
    expect(markup).toContain('href="/surah/3"');
    expect(markup).toContain("Surah 1:");
    expect(markup).toContain('href="/juz"');
    expect(markup).toContain("Al-Fātiĥah");
    expect(markup).toContain("All 114 surahs");
  });

  it("hides optional sections and recitation by default", () => {
    const markup = render();

    expect(markup).not.toContain("Start learning");
    expect(markup).not.toContain("Arabic first. Meaning alongside.");
    expect(markup).not.toContain("Continue reading");
    expect(markup).not.toContain("Read first. Add only what is ready.");
    expect(markup).not.toContain("Ayah recitation");
  });

  it("shows no recitation control when availability is not rights-cleared", () => {
    const markup = render({ audio: "true" });
    expect(markup).not.toContain('aria-label="Ayah recitation"');
    expect(markup).toContain("Recitation is not available right now.");
  });

  it("does not advertise learning until an approved destination exists", () => {
    const flagOnly = render({ homeLearningPaths: "true" });
    expect(flagOnly).not.toContain("Start learning");
    expect(flagOnly).not.toContain("Learning starting points");

    const withDestination = render({ homeLearningPaths: "true" }, learningEntry);
    expect(withDestination).toContain("Start learning");
    expect(withDestination).toContain("Learning starting points");
    expect(withDestination).toContain("I am new to Arabic");
    expect(withDestination).toContain('href="/learn"');
  });

  it("shows meaning discovery only when its flag and a companion resource are available", () => {
    expect(render({ homeResourceDiscovery: "true" })).not.toContain("Arabic first. Meaning alongside.");
    expect(render({ translations: "true" })).not.toContain("Arabic first. Meaning alongside.");

    const withTranslation = render({
      homeResourceDiscovery: "true",
      translations: "true",
    });
    expect(withTranslation).toContain("Arabic first. Meaning alongside.");
    expect(withTranslation).toContain("<h3>Translation</h3>");
    expect(withTranslation).not.toContain("<h3>Transliteration</h3>");
    expect(withTranslation).not.toContain('href="/settings"');
  });

  it("advertises transliteration and reader settings only when enabled", () => {
    const markup = render({
      homeResourceDiscovery: "true",
      transliteration: "true",
      readerPreferences: "true",
    });
    expect(markup).toContain("<h3>Transliteration</h3>");
    expect(markup).toContain('href="/settings"');
    expect(markup).not.toContain("<h3>Translation</h3>");
  });

  it("does not imply a saved position from enabled personalization flags alone", () => {
    const markup = render({
      homePersonalization: "true",
      accountProfile: "true",
      authEmailOtp: "true",
      readingProgress: "true",
    });
    expect(markup).not.toContain("Continue reading");
    expect(markup).not.toContain("reading position");
    expect(markup).not.toContain('href="/sign-in"');
  });

  it("renders the approach section only when trust content is enabled", () => {
    expect(render()).not.toContain("Guest reading stays open");

    const markup = render({ homeTrustContent: "true" });
    expect(markup).toContain("Read first. Add only what is ready.");
    expect(markup).toContain("Guest reading stays open");
    expect(markup).toContain("The Arabic text comes first");
    expect(markup).toContain("Availability is stated honestly");
    expect(markup).not.toContain("source catalogue");
  });
});
