import { describe, expect, it } from "vitest";
import { getHeaderData } from "./header-data";
import { buildHeaderData } from "./header-data-build";

describe("header data", () => {
  it("matches the corpus (run `bun run generate:header-data` if this fails)", () => {
    expect(getHeaderData()).toEqual(buildHeaderData());
  });

  it("covers all 114 surahs and the three preview ayahs", () => {
    const data = getHeaderData();
    expect(data.surahs).toHaveLength(114);
    expect(data.previewAyahs.map((ayah) => ayah.number)).toEqual([1, 2, 3]);
  });
});
