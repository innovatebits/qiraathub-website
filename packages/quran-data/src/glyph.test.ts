import { describe, expect, it } from "vitest";
import { UNKNOWN_QURAN_RIGHTS_REVIEW } from "./index";
import { buildGlyphLayout, type GlyphExpectations, type GlyphLayoutRow } from "./glyph";

const source = {
  source: "Quranic Universal Library (QUL)",
  edition: "test",
  license: null,
  url: "https://qul.tarteel.ai/resources/test",
  sha256: "a".repeat(64),
  verifiedAt: "2026-12-13T00:00:00.000Z",
  rightsReview: UNKNOWN_QURAN_RIGHTS_REVIEW,
};
const sources = { glyph: source, layout: source, text: source };
const expectations: GlyphExpectations = { words: 4, verses: 2, pages: 2, linesPerPage: 2 };

function makeWords(prefix: string) {
  const entries = [
    ["1:1:1", 1, "1", "1", "1"],
    ["1:1:2", 2, "1", "1", "2"],
    ["1:2:1", 3, "1", "2", "1"],
    ["1:2:2", 4, "1", "2", "2"],
  ] as const;
  return Object.fromEntries(
    entries.map(([location, id, surah, ayah, word]) => [
      location,
      { id, surah, ayah, word, location, text: `${prefix}${id}` },
    ]),
  );
}

const rows: GlyphLayoutRow[] = [
  { page_number: 1, line_number: 1, line_type: "ayah", is_centered: 1, first_word_id: 1, last_word_id: 2, surah_number: "" },
  { page_number: 1, line_number: 2, line_type: "surah_name", is_centered: 1, first_word_id: "", last_word_id: "", surah_number: 1 },
  { page_number: 2, line_number: 1, line_type: "ayah", is_centered: 0, first_word_id: 3, last_word_id: 3, surah_number: "" },
  { page_number: 2, line_number: 2, line_type: "ayah", is_centered: 0, first_word_id: 4, last_word_id: 4, surah_number: "" },
];

describe("QPC V2 glyph layout import", () => {
  it("joins glyph words, Hafs text and page lines without altering text", () => {
    const layout = buildGlyphLayout(makeWords("g"), makeWords("t"), rows, sources, expectations);

    expect(layout.words).toHaveLength(4);
    expect(layout.words[0]).toMatchObject({ id: 1, surah: 1, ayah: 1, position: 1, glyph: "g1", text: "t1" });
    expect(layout.pages.map((page) => page.lines.length)).toEqual([2, 2]);
    expect(layout.pages[0]?.lines[1]).toMatchObject({ type: "surah_name", surah: 1, firstWordId: null });
  });

  it("rejects a word count that differs from the expectation", () => {
    expect(() =>
      buildGlyphLayout(makeWords("g"), makeWords("t"), rows, sources, { ...expectations, words: 5 }),
    ).toThrow("Expected 5 glyph words");
  });

  it("rejects Hafs words that do not match the glyph words", () => {
    const hafs = makeWords("t") as Record<string, unknown>;
    delete hafs["1:2:2"];
    expect(() => buildGlyphLayout(makeWords("g"), hafs, rows, sources, expectations)).toThrow(
      "word counts differ",
    );
  });

  it("rejects layouts that leave a word unplaced", () => {
    const broken = rows.map((row) => (row.page_number === 2 && row.line_number === 2 ? { ...row, line_type: "surah_name", first_word_id: "", last_word_id: "", surah_number: 1 } : row));
    expect(() => buildGlyphLayout(makeWords("g"), makeWords("t"), broken, sources, expectations)).toThrow(
      "Layout places 3 words",
    );
  });

  it("rejects a word placed on two lines", () => {
    const broken = rows.map((row) => (row.page_number === 2 && row.line_number === 2 ? { ...row, first_word_id: 3, last_word_id: 4 } : row));
    expect(() => buildGlyphLayout(makeWords("g"), makeWords("t"), broken, sources, expectations)).toThrow(
      "more than one line",
    );
  });

  it("accepts short pages but rejects pages over the line limit or with gaps", () => {
    expect(() =>
      buildGlyphLayout(makeWords("g"), makeWords("t"), rows, sources, { ...expectations, linesPerPage: 1 }),
    ).toThrow("expected at most 1");
    const gap = rows.map((row) => (row.page_number === 2 && row.line_number === 2 ? { ...row, line_number: 3 } : row));
    expect(() => buildGlyphLayout(makeWords("g"), makeWords("t"), gap, sources, expectations)).toThrow(
      "not contiguous at 3",
    );
  });

  it("rejects unknown line types", () => {
    const broken = rows.map((row, index) => (index === 0 ? { ...row, line_type: "mystery" } : row));
    expect(() => buildGlyphLayout(makeWords("g"), makeWords("t"), broken, sources, expectations)).toThrow(
      "Unknown layout line type",
    );
  });
});
