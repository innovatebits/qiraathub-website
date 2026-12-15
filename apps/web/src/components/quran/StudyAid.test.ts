import { describe, expect, it } from "vitest";
import { arabicWordsForGlosses } from "./StudyAid";

describe("arabicWordsForGlosses", () => {
  it("pairs each gloss with the Arabic word at the same position", () => {
    expect(arabicWordsForGlosses("بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ", 4)).toEqual([
      "بِسْمِ",
      "ٱللَّهِ",
      "ٱلرَّحْمَٰنِ",
      "ٱلرَّحِيمِ",
    ]);
  });

  it("returns no Arabic words when the counts differ instead of guessing", () => {
    expect(arabicWordsForGlosses("بِسْمِ ٱللَّهِ", 3)).toEqual([null, null, null]);
  });

  it("returns no Arabic words when the text is missing", () => {
    expect(arabicWordsForGlosses(undefined, 2)).toEqual([null, null]);
    expect(arabicWordsForGlosses("  ", 0)).toEqual([]);
  });
});
