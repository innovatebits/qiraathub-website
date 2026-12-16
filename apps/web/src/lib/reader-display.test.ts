import { describe, expect, it } from "vitest";
import {
  arabicScaleFactor,
  arabicSizeRem,
  clampScale,
  DEFAULT_DISPLAY,
  parseDisplay,
  translationSizeRem,
} from "./reader-display";

describe("reader display settings", () => {
  it("keeps the sizes the reader always used at the default steps", () => {
    expect(arabicSizeRem(DEFAULT_DISPLAY.arabicScale)).toBe(1.875);
    expect(translationSizeRem(DEFAULT_DISPLAY.translationScale)).toBe(1.125);
  });

  it("scales other surfaces relative to the default Arabic size", () => {
    expect(arabicScaleFactor(DEFAULT_DISPLAY.arabicScale)).toBe(1);
    expect(arabicScaleFactor(10)).toBeGreaterThan(1);
    expect(arabicScaleFactor(1)).toBeLessThan(1);
  });

  it("clamps the scale to 1 through 10", () => {
    expect(clampScale(0)).toBe(1);
    expect(clampScale(11)).toBe(10);
    expect(clampScale(4.4)).toBe(4);
  });

  it("falls back to defaults for missing, malformed or out-of-range stored values", () => {
    expect(parseDisplay(null)).toBe(DEFAULT_DISPLAY);
    expect(parseDisplay("not json")).toBe(DEFAULT_DISPLAY);
    expect(parseDisplay("[1]").arabicScale).toBe(DEFAULT_DISPLAY.arabicScale);
    const parsed = parseDisplay(
      JSON.stringify({
        arabicScale: 99,
        translationScale: "big",
        translationLayout: "weird",
        wordHover: ["translation", "script"],
      }),
    );
    expect(parsed.arabicScale).toBe(10);
    expect(parsed.translationScale).toBe(DEFAULT_DISPLAY.translationScale);
    expect(parsed.translationLayout).toBe("line");
    expect(parsed.wordHover).toEqual(["translation"]);
  });
});

describe("reader display layouts and word options", () => {
  it("accepts the flowing Text layout and starts with no word click action", () => {
    expect(parseDisplay(JSON.stringify({ translationLayout: "text" })).translationLayout).toBe("text");
    expect(DEFAULT_DISPLAY.wordClick).toEqual([]);
  });
});
