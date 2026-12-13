import { describe, expect, it } from "vitest";
import tafsirMetadata from "./data/tafsir-source.json";
import {
  getPublicVerseResource,
  isVerseResourceKind,
  parseVerseResourceFile,
  VERSE_RESOURCE_KINDS,
} from "./verse-resources";

const source = structuredClone(tafsirMetadata.source);

function file(overrides: Record<string, unknown> = {}) {
  return {
    kind: "tafsir",
    sources: [{ id: "demo", name: "Demo source", source }],
    verses: { "1:1": [{ sourceId: "demo", title: "Opening", body: "Example text", url: "https://example.org/1" }] },
    ...overrides,
  };
}

describe("verse resources", () => {
  it("ships every kind empty, so the reader says nothing is imported rather than inventing content", () => {
    for (const kind of VERSE_RESOURCE_KINDS) {
      const result = getPublicVerseResource(kind, 1, 1);
      expect(result).toEqual({ kind, available: false, entries: [] });
    }
  });

  it("accepts a well-formed file and rejects unknown verses, unknown sources and duplicate ids", () => {
    expect(() => parseVerseResourceFile(file())).not.toThrow();
    expect(() => parseVerseResourceFile(file({ verses: { "1:8": [{ sourceId: "demo", body: "x" }] } }))).toThrow();
    expect(() => parseVerseResourceFile(file({ verses: { "1:1": [{ sourceId: "other", body: "x" }] } }))).toThrow();
    expect(() =>
      parseVerseResourceFile(file({ sources: [{ id: "a", name: "A", source }, { id: "a", name: "B", source }] })),
    ).toThrow();
    expect(() => parseVerseResourceFile(file({ kind: "videos" }))).toThrow();
  });

  it("recognises kinds and rejects ayahs that do not exist", () => {
    expect(isVerseResourceKind("hadith")).toBe(true);
    expect(isVerseResourceKind("videos")).toBe(false);
    expect(getPublicVerseResource("tafsir", 1, 8)).toBeUndefined();
    expect(getPublicVerseResource("tafsir", 115, 1)).toBeUndefined();
    expect(getPublicVerseResource("tafsir", 1, 0)).toBeUndefined();
  });
});
