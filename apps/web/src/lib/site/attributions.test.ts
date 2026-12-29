import { getCatalogue } from "@qiraathub/quran-data/catalogue";
import { describe, expect, it } from "vitest";
import { buildFeatureFlags } from "../features/features";
import {
  findInternalMetadata,
  getAttributionFamilies,
  type AttributionFamily,
} from "./attributions";

const ALL_ON = {
  translations: "true",
  transliteration: "true",
  wordByWord: "true",
  tafsir: "true",
  audio: "true",
  glyphScript: "true",
  surahHeaders: "true",
  mushafLayout: "true",
  surahDescriptions: "true",
} as const;

const families = (flags: Record<string, string> = {}) =>
  getAttributionFamilies(buildFeatureFlags(flags));
const family = (id: string, flags: Record<string, string> = ALL_ON) =>
  families(flags).find((item) => item.id === id);

describe("getAttributionFamilies", () => {
  it("always credits the Arabic text, metadata and fonts, with no empty family", () => {
    const result = families();
    expect(result.map((item) => item.id)).toEqual([
      "quran-text",
      "metadata-artwork",
      "fonts-assets",
    ]);
    for (const item of result) expect(item.entries.length).toBeGreaterThan(0);
    expect(family("quran-text", {})?.entries.map((entry) => entry.id)).toEqual(["uthmani-simple"]);
  });

  it("lists every shipped catalogue edition when its capability is on, and none when off", () => {
    for (const [kind, familyId] of [
      ["translation", "translations"],
      ["transliteration", "transliteration"],
      ["tafsir", "tafsir"],
    ] as const) {
      // Plus the reader's bundled companion edition, which is not in the catalogue library.
      const companion = kind === "tafsir" ? 0 : 1;
      expect(family(familyId)?.entries).toHaveLength(getCatalogue(kind).length + companion);
      expect(family(familyId, {})).toBeUndefined();
    }
    const saheeh = family("translations")?.entries.find(
      (entry) => entry.name === "Saheeh International",
    );
    expect(saheeh?.detail).toBe("English");
    expect(saheeh?.sourceName).toContain("Quranic Universal Library");
    expect(saheeh?.sourceUrl).toMatch(/^https:\/\/qul\.tarteel\.ai\//u);
  });

  it("credits word-by-word, glyph script, surah info and header artwork only when shown", () => {
    expect(family("word-by-word")?.entries[0]?.sourceUrl).toBe(
      "https://qul.tarteel.ai/resources/translation/92",
    );
    expect(family("word-by-word", {})).toBeUndefined();
    expect(family("quran-text")?.entries.map((entry) => entry.id)).toContain("qpc-v2-glyph-fonts");
    const metadataIds = family("metadata-artwork")?.entries.map((entry) => entry.id);
    expect(metadataIds).toContain("surah-info-english");
    expect(metadataIds).toContain("surah-header-artwork");
    const artwork = family("metadata-artwork")?.entries.find(
      (entry) => entry.id === "surah-header-artwork",
    );
    expect(artwork?.creator).toBe("Naveed Ahmad and Muath Ahmed Ibn-Hassan");
    // Header artwork needs both flags, matching getCredits.
    expect(
      family("metadata-artwork", { surahHeaders: "true" })?.entries.map((entry) => entry.id),
    ).not.toContain("surah-header-artwork");
  });

  it("credits each reciter distinctly from the streaming provider", () => {
    const audio = family("audio");
    expect(audio?.entries.length).toBeGreaterThan(0);
    const alafasy = audio?.entries.find((entry) => entry.creator === "Mishary Rashid Alafasy");
    expect(alafasy?.sourceName).toBe("AlQuran Cloud CDN");
    expect(alafasy?.detail).toContain("Murattal");
    expect(family("audio", {})).toBeUndefined();
  });

  it("names a licence only for the fonts whose bundled notice establishes one", () => {
    const fonts = family("fonts-assets", {});
    expect(fonts?.entries.map((entry) => entry.id)).toEqual(["figtree", "barlow-semi-condensed"]);
    for (const entry of fonts?.entries ?? []) {
      expect(entry.licence?.name).toBe("SIL Open Font License 1.1");
      expect(entry.creator).toBeTruthy();
    }
    for (const item of families(ALL_ON)) {
      if (item.id === "fonts-assets") continue;
      for (const entry of item.entries) expect(entry.licence).toBeUndefined();
    }
  });

  it("gives every entry an https source link and a distinct source name", () => {
    for (const item of families(ALL_ON)) {
      for (const entry of item.entries) {
        expect(entry.sourceUrl).toMatch(/^https:\/\//u);
        expect(entry.sourceName.length).toBeGreaterThan(0);
        expect(entry.name.length).toBeGreaterThan(0);
      }
    }
    const ids = families(ALL_ON).flatMap((item) => item.entries.map((entry) => entry.id));
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("exposes no internal rights-review metadata", () => {
    expect(findInternalMetadata(families(ALL_ON))).toEqual([]);
    expect(findInternalMetadata(families())).toEqual([]);
    // The catalogue records carry review fields; the public projection must drop them.
    const serialised = JSON.stringify(families(ALL_ON));
    expect(serialised).not.toContain("rights");
    expect(serialised).not.toContain("sha256");
  });

  it("guard catches internal terms when they are injected (negative test)", () => {
    const poisoned: AttributionFamily[] = [
      {
        id: "x",
        title: "X",
        entries: [
          {
            id: "x-1",
            name: "Example edition",
            detail: "reviewStatus: unreviewed, permissions unknown",
            sourceName: "Example",
            sourceUrl: "https://example.com",
          },
        ],
      },
    ];
    expect(findInternalMetadata(poisoned)).toEqual(
      expect.arrayContaining(["unreviewed", "unknown", "reviewstatus"]),
    );
  });
});
