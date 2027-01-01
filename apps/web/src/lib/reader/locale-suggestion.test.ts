import { describe, expect, it } from "vitest";
import { resolveTranslationChoice, suggestTranslation } from "./locale-suggestion";

const catalogue = [
  { id: "hindi-ed", name: "Hindi Ed", language: "Hindi" },
  { id: "urdu-ed", name: "Urdu Ed", language: "Urdu" },
  { id: "english-ed", name: "English Ed", language: "English" },
];

describe("suggestTranslation", () => {
  it("suggests Hindi for hi-IN browser language (language, not country)", () => {
    expect(suggestTranslation(["hi-IN", "en"], catalogue)).toMatchObject({
      kind: "suggested",
      translationId: "hindi-ed",
    });
  });
  it("multilingual: ur-IN suggests Urdu, en-IN falls back to English", () => {
    expect(suggestTranslation(["ur-IN"], catalogue)).toMatchObject({ translationId: "urdu-ed" });
    expect(suggestTranslation(["en-IN"], catalogue)).toMatchObject({ kind: "english-fallback" });
  });
  it("unsupported/missing locale -> English fallback; no English -> Arabic-only", () => {
    expect(suggestTranslation(["xx-YY"], catalogue).kind).toBe("english-fallback");
    expect(suggestTranslation([], catalogue).kind).toBe("english-fallback");
    expect(
      suggestTranslation(
        ["hi"],
        catalogue.filter((e) => e.language !== "English" && e.language !== "Hindi"),
      ).kind,
    ).toBe("arabic-only");
  });
  it("first matching browser language wins deterministically", () => {
    expect(suggestTranslation(["ur", "hi"], catalogue)).toMatchObject({ translationId: "urdu-ed" });
  });
});

describe("resolveTranslationChoice precedence", () => {
  it("explicit saved English beats Hindi browser locale", () => {
    expect(
      resolveTranslationChoice({
        savedTranslationId: "english-ed",
        browserLanguages: ["hi-IN"],
        catalogue,
      }),
    ).toEqual({ translationId: "english-ed", source: "saved" });
  });
  it("saved Arabic-only is respected", () => {
    expect(
      resolveTranslationChoice({ savedTranslationId: "none", browserLanguages: ["hi"], catalogue })
        .source,
    ).toBe("saved");
  });
  it("invalid/removed saved id falls through to suggestion, not silently to another edition of same language", () => {
    expect(
      resolveTranslationChoice({
        savedTranslationId: "removed-ed",
        browserLanguages: ["hi"],
        catalogue,
      }),
    ).toEqual({ translationId: "hindi-ed", source: "suggestion" });
  });
});
