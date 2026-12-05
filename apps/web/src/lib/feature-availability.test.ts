import { describe, expect, it } from "vitest";
import { buildFeatureFlags } from "./features";
import { getFeatureAvailability } from "./feature-availability";

describe("optional content availability", () => {
  it("keeps rights-unknown resources unavailable even when their flags are explicitly enabled", () => {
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
      translations: false,
      transliteration: false,
      tafsir: false,
      wordByWord: false,
      surahHeaders: false,
      audio: false,
      offline: false,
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
