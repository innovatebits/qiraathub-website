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
  it("maps ayahs but never builds a URL when the feature flag or rights are unavailable", () => {
    expect(getGlobalAyahNumber(1, 1)).toBe(1);
    expect(getGlobalAyahNumber(2, 1)).toBe(8);
    expect(getGlobalAyahNumber(114, 6)).toBe(6236);
    expect(getAyahAudioUrl(2, 1, "ar.alafasy", false)).toBeUndefined();
    expect(getAyahAudioUrl(2, 1, "ar.alafasy", true)).toBeUndefined();
    expect(getStreamableQuranAudioReciters()).toEqual([]);
  });

  it("rejects invalid ayahs and unknown reciter identifiers", () => {
    expect(getGlobalAyahNumber(1, 8)).toBeUndefined();
    expect(getAyahAudioUrl(1, 1, "https://example.test/recording.mp3", true)).toBeUndefined();
  });

  it("requires both provider and recording rights for public streaming", () => {
    expect(isAudioStreamEligible(permittedRights, permittedRights)).toBe(true);
    expect(isAudioStreamEligible(UNKNOWN_QURAN_RIGHTS_REVIEW, permittedRights)).toBe(false);
    expect(isAudioStreamEligible(permittedRights, UNKNOWN_QURAN_RIGHTS_REVIEW)).toBe(false);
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