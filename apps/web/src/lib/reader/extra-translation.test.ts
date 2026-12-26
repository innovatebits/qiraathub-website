import { describe, expect, it } from "vitest";
import { parseExtraTranslationId } from "./extra-translation";

describe("parseExtraTranslationId", () => {
  it("accepts only known, well-formed ids", () => {
    const known = ["abdul-haleem", "a-j-arberry"];
    expect(parseExtraTranslationId("abdul-haleem", known)).toBe("abdul-haleem");
    expect(parseExtraTranslationId("other", known)).toBeNull();
    expect(parseExtraTranslationId("../x", ["../x"])).toBeNull();
    expect(parseExtraTranslationId(null, known)).toBeNull();
  });
});
