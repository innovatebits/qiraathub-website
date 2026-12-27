import { describe, expect, it } from "vitest";
import { buildFeatureFlags } from "./features";
import { getFeatureAvailability } from "./feature-availability";

describe("optional content availability", () => {
  it("uses source provenance separately and enables optional resources from their feature flags", () => {
    const flags = buildFeatureFlags({
      translations: "true",
      transliteration: "true",
      tafsir: "true",
      wordByWord: "true",
      surahHeaders: "true",
      audio: "true",
      offline: "true",
      mushafLayout: "true",
      search: "true",
      accountProfile: "true",
    });
    const available = getFeatureAvailability(flags);

    expect(available).toMatchObject({
      translations: true,
      transliteration: true,
      tafsir: true,
      wordByWord: true,
      surahHeaders: true,
      audio: true,
      offline: true,
      mushafLayout: true,
      search: true,
      accountProfile: false,
    });

    expect(
      getFeatureAvailability(
        buildFeatureFlags({ accountProfile: "true", authEmailOtp: "true" }),
      ).accountProfile,
    ).toBe(true);
  });
});
