import { describe, expect, it } from "vitest";
import { buildTafsirBySurah, htmlToPlainText, resolveTafsir, rowsFromQulJson, TafsirLibrarySchema } from "./tafsir-text";

describe("htmlToPlainText", () => {
  it("drops tags and scripts, keeps paragraph breaks and decodes entities", () => {
    const text = htmlToPlainText('<h2>Name</h2><p>A &amp; B &#39;x&#39; &lt;b&gt;</p><script>alert(1)</script><p>Two<br>lines</p>');
    expect(text).toBe("Name\n\nA & B 'x' <b>\n\nTwo\nlines");
    expect(text).not.toContain("alert");
  });

  it("leaves unknown entities and out-of-range code points alone", () => {
    expect(htmlToPlainText("&bogus; &#1114112;")).toBe("&bogus; &#1114112;");
  });
});

describe("buildTafsirBySurah", () => {
  it("keeps text, points grouped ayahs at the ayah that carries it, and resolves them", () => {
    const result = buildTafsirBySurah([
      { key: "1:6", text: "<p>Six and seven</p>" },
      { key: "1:7", groupKey: "1:6", text: "" },
    ]);
    expect(result[1]).toEqual({ "6": "Six and seven", "7": 6 });
    expect(resolveTafsir(result[1]!, 7)).toBe("Six and seven");
    expect(resolveTafsir(result[1]!, 1)).toBeUndefined();
  });

  it("copies the text for a group that crosses a surah boundary", () => {
    const result = buildTafsirBySurah([
      { key: "8:75", text: "Shared" },
      { key: "9:1", groupKey: "8:75" },
    ]);
    expect(result[9]).toEqual({ "1": "Shared" });
  });

  it("rejects unknown verses, duplicates, cross-surah groups and groups without text", () => {
    expect(() => buildTafsirBySurah([{ key: "1:8", text: "x" }])).toThrow();
    expect(() => buildTafsirBySurah([{ key: "1:1", text: "x" }, { key: "1:1", text: "y" }])).toThrow();
    expect(() => buildTafsirBySurah([{ key: "2:1", groupKey: "1:7" }])).toThrow();
    expect(() => buildTafsirBySurah([{ key: "1:2", groupKey: "1:99" }])).toThrow();
    expect(() => buildTafsirBySurah([{ key: "1:2", groupKey: "1:1" }])).toThrow();
  });
});

describe("rowsFromQulJson", () => {
  it("reads objects and string aliases and rejects entries without text", () => {
    expect(rowsFromQulJson({ "1:6": { text: "a" }, "1:7": "1:6" })).toEqual([
      { key: "1:6", text: "a" },
      { key: "1:7", groupKey: "1:6" },
    ]);
    expect(() => rowsFromQulJson({ "1:1": {} })).toThrow();
  });

  it("ships an empty library that validates", () => {
    expect(TafsirLibrarySchema.safeParse({ sources: [] }).success).toBe(true);
  });
});
