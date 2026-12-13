import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { getSurah, getSurahDetails, getSurahIndex } from "@qiraathub/quran-data/reader";
import { buildFeatureFlags } from "../../lib/features";
import { ReaderPreferencesProvider } from "./ReaderPreferences";
import { SurahReaderV2 } from "./SurahReaderV2";

function render(surahNumber: number, flags: Record<string, string> = {}) {
  const features = buildFeatureFlags({ readerV2: "true", translations: "true", ...flags });
  const surah = getSurah(surahNumber, { translations: features.translations })!;
  const index = getSurahIndex();
  return renderToStaticMarkup(
    createElement(
      ReaderPreferencesProvider,
      null,
      createElement(SurahReaderV2, {
        surah,
        details: getSurahDetails(surahNumber),
        features,
        previousSurah: index[surahNumber - 2],
        nextSurah: index[surahNumber],
      }),
    ),
  );
}

describe("SurahReaderV2", () => {
  const markup = render(1);

  it("renders the surah card with revelation place and every ayah as a verse row", () => {
    expect(markup).toContain("qr-surah-card");
    expect(markup).toContain("Revealed in Makkah");
    expect(markup.match(/class="ayah-card qr-verse"/gu)).toHaveLength(7);
    expect(markup).toContain("Juz 1");
  });

  it("shows credited header artwork only when layout and headers are both on, and never for Al-Fatihah", () => {
    const on = { mushafLayout: "true", surahHeaders: "true" };
    const withArt = render(2, on);
    expect(withArt).toContain("/surah-headers/surah-002.svg");
    expect(withArt).toContain("Naveed Ahmad and Muath Ahmed Ibn-Hassan");
    expect(render(1, on)).not.toContain("surah-headers");
    expect(render(2, { surahHeaders: "true" })).not.toContain("surah-headers");
    expect(render(2, { mushafLayout: "true" })).not.toContain("surah-headers");
    expect(render(2)).not.toContain("surah-headers");
  });

  it("omits the surah switcher unless its data is passed, and includes it when it is", () => {
    expect(markup).not.toContain("surah-switcher");
    const index = getSurahIndex();
    const features = buildFeatureFlags({ readerV2: "true" });
    const withSwitcher = renderToStaticMarkup(
      createElement(
        ReaderPreferencesProvider,
        null,
        createElement(SurahReaderV2, {
          surah: getSurah(1)!,
          details: getSurahDetails(1),
          features,
          switcher: {
            surahs: index.map((s) => ({ number: s.number, name: s.nameTransliteration, arabic: s.nameArabic, ayahCount: s.ayahCount })),
            juz: [],
          },
        }),
      ),
    );
    expect(withSwitcher).toContain("surah-switcher");
  });

  it("links the surah card to its info page", () => {
    expect(markup).toContain('href="/surah/1/info"');
    expect(render(114)).toContain('href="/surah/114/info"');
  });

  it("keeps the selectors that existing reader tests rely on", () => {
    expect(markup.match(/surah-reader__arabic/gu)).toHaveLength(7);
    expect(markup).toContain('lang="ar"');
    expect(markup).toContain('id="ayah-7"');
  });

  it("gives every icon button an accessible name and no Bismillah heading for Al-Fatihah", () => {
    expect(markup).toContain('aria-label="Copy ayah 1"');
    expect(markup).toContain('aria-label="Share ayah 1"');
    expect(markup).toContain('aria-label="More actions for ayah 1"');
    expect(markup).toContain('aria-haspopup="menu"');
    expect(markup).not.toContain('aria-label="Bismillah"');
  });

  it("shows the bismillah heading for surahs that open with it, using corpus text", () => {
    const text = getSurah(1)!.ayahs[0]!.textUthmani;
    const baqarah = render(2);
    expect(baqarah).toContain('aria-label="Bismillah"');
    expect(baqarah).toContain(text);
  });

  it("hides play and listen controls and layout tabs when their flags are off", () => {
    expect(markup).not.toContain("Play ayah");
    expect(markup).not.toContain("Listen");
    expect(markup).not.toContain("Verse by Verse");
    const on = render(1, { audio: "true", mushafLayout: "true" });
    expect(on).toContain("Play ayah 1");
    expect(on).toContain("Verse by Verse");
  });

  it("shows the page and juz of the selected ayah in the context bar when locations are given", () => {
    const features = buildFeatureFlags({ readerV2: "true", readerPreferences: "true" });
    const html = renderToStaticMarkup(
      createElement(
        ReaderPreferencesProvider,
        null,
        createElement(SurahReaderV2, {
          surah: getSurah(2)!,
          details: getSurahDetails(2),
          features,
          locations: [{ page: 2, juz: 1, hizb: 1 }],
        }),
      ),
    );
    expect(html).toContain("Page 2");
    expect(html).toContain("Juz 1 / Hizb 1");
    expect(html).toContain('aria-label="Reading settings"');
  });

  it("shows the translated name and description only when they are supplied", () => {
    const features = buildFeatureFlags({ readerV2: "true" });
    const html = renderToStaticMarkup(
      createElement(
        ReaderPreferencesProvider,
        null,
        createElement(SurahReaderV2, {
          surah: getSurah(1)!,
          details: getSurahDetails(1),
          features,
          translatedName: "The Opener",
          description: "A short introduction.",
        }),
      ),
    );
    expect(html).toContain("The Opener");
    expect(html).toContain("A short introduction.");
    expect(markup).not.toContain("qr-surah-card__description");
    expect(markup).not.toContain("qr-surah-card__translated");
  });

  it("shows the six resource tabs under each verse only when verseResources is on", () => {
    expect(markup).not.toContain("qr-resources");
    const on = render(1, { verseResources: "true" });
    for (const label of ["Tafsirs", "Lessons", "Reflections", "Answers", "Hadith", "Related Content"]) {
      expect(on).toContain(label);
    }
    expect(on.match(/qr-resources__tabs/gu)).toHaveLength(7);
  });

  it("draws the Arabic from per-page glyph fonts when glyph data is given, keeping the plain text for readers", () => {
    const features = buildFeatureFlags({ readerV2: "true", mushafLayout: "true" });
    const surah = getSurah(1)!;
    const glyphs = Object.fromEntries(surah.ayahs.map((ayah) => [ayah.number, [{ glyph: "\uFB51", page: 1 }]]));
    const html = renderToStaticMarkup(
      createElement(
        ReaderPreferencesProvider,
        null,
        createElement(SurahReaderV2, {
          surah,
          details: getSurahDetails(1),
          features,
          glyphs,
          glyphFonts: [{ page: 1, url: "/api/dev/qpc-font/1" }],
          locations: surah.ayahs.map(() => ({ page: 1, juz: 1 })),
        }),
      ),
    );
    expect(html).toContain("qr-glyphs");
    expect(html).toContain("qpc-p1");
    expect(html).toContain('@font-face{font-family:"qpc-p1"');
    expect(html).toContain(surah.ayahs[0]!.textUthmani);
    expect(html).toContain('href="/mushaf/1"');
  });

  it("falls back to Unicode text and the in-page Reading tab without glyph data", () => {
    const on = render(1, { mushafLayout: "true" });
    expect(on).not.toContain("qr-glyphs");
    expect(on).not.toContain("@font-face");
    expect(on).not.toContain("/mushaf/");
    expect(on).toContain("Reading");
  });
});

