import { describe, expect, it } from "vitest";
import {
  getAyahAudioUrl,
  getStreamableQuranAudioReciters,
  getGlobalAyahNumber,
  isAudioStreamEligible,
  QURAN_AUDIO_RECITERS,
  QURAN_AUDIO_SOURCE,
} from "./audio";
import { QuranRightsReviewSchema, UNKNOWN_QURAN_RIGHTS_REVIEW } from "./index";

const permittedRights = QuranRightsReviewSchema.parse({
  reviewStatus: "reviewed",
  rightsHolder: "Synthetic rights holder",
  evidence: [{ kind: "terms", label: "Synthetic rights terms", url: "https://example.test/rights" }],
  attribution: { status: "not-required", text: null },
  reviewerRole: "qualified rights reviewer",
  reviewedAt: "2026-01-01T00:00:00.000Z",
  permissions: {
    publicDisplay: "permitted",
    redistribution: "unknown",
    offlineCaching: "unknown",
    commercialUse: "unknown",
  },
});

describe("AlQuran Cloud recitation references", () => {
  it("maps ayahs and builds a URL when the feature flag is enabled", () => {
    expect(getGlobalAyahNumber(1, 1)).toBe(1);
    expect(getGlobalAyahNumber(2, 1)).toBe(8);
    expect(getGlobalAyahNumber(114, 6)).toBe(6236);
    expect(getAyahAudioUrl(2, 1, "ar.alafasy", false)).toBeUndefined();
    expect(getAyahAudioUrl(2, 1, "ar.alafasy", true)).toBe(
      "https://cdn.islamic.network/quran/audio/128/ar.alafasy/8.mp3",
    );
    expect(getStreamableQuranAudioReciters()).toHaveLength(16);
  });

  it("uses the identifier and bitrate pairs the CDN actually serves", () => {
    // Each pair was probed on the CDN (first, middle and last ayah). ar.sudais and ar.abdulbasit answer 403 at every bitrate.
    expect(QURAN_AUDIO_RECITERS.map((reciter) => `${reciter.bitrate}/${reciter.identifier}`)).toEqual([
      "128/ar.alafasy",
      "128/ar.husary",
      "128/ar.minshawi",
      "192/ar.abdurrahmaansudais",
      "192/ar.abdulbasitmurattal",
      "128/ar.mahermuaiqly",
      "128/ar.hudhaify",
      "192/ar.hanirifai",
      "64/ar.saoodshuraym",
      "128/ar.ahmedajamy",
      "128/ar.muhammadayyoub",
      "128/ar.muhammadjibreel",
      "128/ar.shaatree",
      "192/ar.abdullahbasfar",
      "64/ar.aymanswoaid",
      "128/ar.husarymujawwad",
    ]);
  });

  it("rejects invalid ayahs and unknown reciter identifiers", () => {
    expect(getGlobalAyahNumber(1, 8)).toBeUndefined();
    expect(getAyahAudioUrl(1, 1, "https://example.test/recording.mp3", true)).toBeUndefined();
  });

  it("keeps streaming availability independent of rights metadata", () => {
    expect(isAudioStreamEligible(permittedRights, permittedRights)).toBe(true);
    expect(isAudioStreamEligible(UNKNOWN_QURAN_RIGHTS_REVIEW, permittedRights)).toBe(true);
    expect(isAudioStreamEligible(permittedRights, UNKNOWN_QURAN_RIGHTS_REVIEW)).toBe(true);
  });

  it("records external streaming and unknown rights without claiming clearance", () => {
    expect(QURAN_AUDIO_SOURCE).toMatchObject({
      provider: "AlQuran Cloud CDN",
      delivery: "external-stream",
      providerTermsRightsReview: {
        reviewStatus: "unreviewed",
        permissions: {
          publicDisplay: "unknown",
          redistribution: "unknown",
          offlineCaching: "unknown",
          commercialUse: "unknown",
        },
      },
    });
    expect(QURAN_AUDIO_RECITERS.length).toBeGreaterThan(1);
    expect(
      QURAN_AUDIO_RECITERS.every(
        (reciter) => reciter.recordingPerformanceRights.reviewStatus === "unreviewed",
      ),
    ).toBe(true);
  });
});