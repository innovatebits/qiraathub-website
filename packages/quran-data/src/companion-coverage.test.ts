import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { SURAH_AYAH_COUNTS } from "./index";
import companionsJson from "./data/companions.json";

/**
 * Coverage and integrity checks on the shipped translation and transliteration data (#9, #81, #17).
 * These show the data is complete, clean and traceable to the recorded source file. They do not show the
 * translation is accurate or that its licence allows display: rights are recorded as unreviewed and attribution as
 * unknown, so both stay behind their feature flags until the owner decides.
 */
type Resource = {
  id: string;
  kind: string;
  source: {
    sha256: string;
    license: string | null;
    url: string;
    rightsReview: {
      reviewStatus: string;
      attribution: { status: string; text: string | null };
      permissions: Record<string, string>;
    };
  };
  verses: Record<string, string>;
};

const companions = companionsJson as unknown as { translations: Resource[]; transliterations: Resource[] };
const sourceFiles: Record<string, string> = {
  "saheeh-international": "saheeh-international-simple.json",
  "english-transliteration-tajweed": "english-transliteration-tajweed-simple.json",
};

const canonicalKeys = SURAH_AYAH_COUNTS.flatMap((count, index) =>
  Array.from({ length: count }, (_, ayah) => `${index + 1}:${ayah + 1}`),
);
const resources = [...companions.translations, ...companions.transliterations];

describe("shipped companion editions", () => {
  it("lists exactly the editions the app knows about", () => {
    expect(companions.translations.map((r) => r.id)).toEqual(["saheeh-international"]);
    expect(companions.transliterations.map((r) => r.id)).toEqual(["english-transliteration-tajweed"]);
    expect(canonicalKeys).toHaveLength(6236);
  });

  describe.each(resources.map((r) => [r.id, r] as const))("%s", (id, resource) => {
    it("has an entry for every ayah and no extra entries", () => {
      expect(Object.keys(resource.verses).sort()).toEqual([...canonicalKeys].sort());
    });

    it("has no empty, padded, doubled-space or markup-bearing text", () => {
      const problems = Object.entries(resource.verses).filter(([, text]) => {
        return (
          typeof text !== "string" ||
          text.trim() === "" ||
          text !== text.trim() ||
          /\s{2,}/u.test(text) ||
          /<[^>]+>|&[a-z]+;|\{\{|\[\d+\]|undefined|null|�/iu.test(text)
        );
      });
      expect(problems.map(([key]) => key)).toEqual([]);
    });

    it("matches the source file whose hash is recorded", () => {
      const raw = readFileSync(new URL(`./data/source/${sourceFiles[id]}`, import.meta.url));
      expect(createHash("sha256").update(raw).digest("hex")).toBe(resource.source.sha256);
      const source = JSON.parse(raw.toString("utf8")) as Record<string, { t: string }>;
      const mismatched = canonicalKeys.filter((key) => source[key]?.t !== resource.verses[key]);
      expect(mismatched).toEqual([]);
    });

    it("records its source URL, and records rights and attribution as unresolved", () => {
      expect(resource.source.url).toMatch(/^https:\/\/qul\.tarteel\.ai\//u);
      // Pinned on purpose: when the owner records a review, update this test with the evidence reference.
      expect(resource.source.license).toBeNull();
      expect(resource.source.rightsReview.reviewStatus).toBe("unreviewed");
      expect(resource.source.rightsReview.attribution).toEqual({ status: "unknown", text: null });
      expect(Object.values(resource.source.rightsReview.permissions)).toEqual(["unknown", "unknown", "unknown", "unknown"]);
    });
  });

  it("keeps the first ayah of each edition as the known opening text", () => {
    expect(companions.translations[0]?.verses["1:1"]).toBe("In the name of Allāh, the Entirely Merciful, the Especially Merciful.");
    expect(companions.transliterations[0]?.verses["1:1"]).toBe("Bismil laahir Rahmaanir Raheem");
  });
});
