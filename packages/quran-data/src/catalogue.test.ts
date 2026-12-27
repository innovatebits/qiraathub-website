import { readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { getCatalogue, getCatalogueEntry, getCatalogueLanguages } from "./catalogue";

/**
 * Guard (ADR-030): the catalogue inventory must match the content actually
 * shipped under apps/web/public, per kind, in both directions — a shipped
 * edition missing from the catalogue, or a catalogue entry with no shipped
 * files, fails here. Rights metadata must be present and honest.
 */
const PUBLIC = join(__dirname, "../../../apps/web/public");
const DIRS = {
  translation: "translations",
  transliteration: "transliterations",
  tafsir: "tafsir",
} as const;

describe("content catalogue", () => {
  it.each(Object.entries(DIRS))("catalogue %s ids match shipped public content", (kind, dir) => {
    const shipped = readdirSync(join(PUBLIC, dir), { withFileTypes: true })
      .filter((e) => e.isDirectory())
      .map((e) => e.name)
      .sort();
    const catalogued = getCatalogue(kind as keyof typeof DIRS)
      .map((e) => e.id)
      .sort();
    expect(catalogued).toEqual(shipped);
  });

  it("has unique ids per kind and rights metadata on every entry", () => {
    for (const kind of Object.keys(DIRS) as Array<keyof typeof DIRS>) {
      const ids = getCatalogue(kind).map((e) => e.id);
      expect(new Set(ids).size).toBe(ids.length);
    }
    for (const entry of getCatalogue()) {
      expect(entry.rights.reviewStatus).toBeTruthy();
      expect(entry.rights.attributionStatus).toBeTruthy();
      for (const value of Object.values(entry.rights.permissions)) expect(value).toBeTruthy();
      expect(entry.sourceUrl).toMatch(/^https:\/\//u);
    }
  });

  it("reports rights honestly: no entry claims clearance it does not have", () => {
    // Every shipped edition is currently unreviewed (see CONTENT_RIGHTS_REGISTER);
    // if a review lands, update this pin deliberately with its evidence.
    expect(getCatalogue().every((e) => e.rights.reviewStatus === "unreviewed")).toBe(true);
  });

  it("looks up entries and lists translation languages", () => {
    expect(getCatalogueEntry("translation", "a-j-arberry")?.language).toBe("English");
    expect(getCatalogueEntry("translation", "no-such-edition")).toBeUndefined();
    expect(getCatalogueLanguages()).toContain("English");
  });
});
