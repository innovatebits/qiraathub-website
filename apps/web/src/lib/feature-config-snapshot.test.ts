import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { featureConfig, protectedCapabilities } from "./features";

/**
 * Phase 0D anti-drift guard (ADR-022).
 *
 * The live flag values are pinned exactly. Flipping any flag fails
 * this test until the pinned record below is updated, and the doc
 * assertions fail until the readiness record and flag inventory
 * carry the ADR-022 enablement statement — so a flip and its
 * readiness-record update must land in the same commit.
 */
const PINNED_FEATURE_CONFIG = {
  translations: true,
  mushafLayout: true,
  surahHeaders: true,
  transliteration: true,
  tafsir: true,
  wordByWord: true,
  verseResources: true,
  surahDescriptions: true,
  glyphScript: true,
  search: true,
  searchVoice: true,
  audio: true,
  offline: true,
  readerV2: true,
  bookmarks: true,
  notes: true,
  readingProgress: true,
  readerPreferences: true,
  accountProfile: true,
  accountHub: true,
  readingHistory: true,
  learningPlans: true,
  authEmailPassword: true,
  authPasswordReset: true,
  authEmailOtp: true,
  authMagicLink: true,
  authGoogle: false,
  authMicrosoft: false,
  authFacebook: false,
  pageAbout: true,
  pageFaq: true,
  pageHelp: true,
  pageContact: true,
  pageSponsor: true,
  pageCareers: true,
  pageInternships: true,
  pageChangelog: true,
  announcementBanner: true,
  homeLearningPaths: true,
  homeResourceDiscovery: true,
  homePersonalization: true,
  homeTrustContent: true,
  analytics: true,
} as const;

const REPO_ROOT = path.resolve(__dirname, "../../../..");

describe("feature config snapshot (ADR-022)", () => {
  it("pins every live flag value; a flip must update this record and the readiness docs in the same commit", () => {
    expect(featureConfig).toEqual(PINNED_FEATURE_CONFIG);
    expect(Object.keys(featureConfig)).toHaveLength(43);
  });

  it("pins the protected capabilities", () => {
    expect(protectedCapabilities).toEqual([
      "quranReader",
      "arabicText",
      "surahNavigation",
      "juzNavigation",
      "legalPages",
    ]);
  });

  it("keeps social OAuth off pending separate approval", () => {
    expect(featureConfig.authGoogle).toBe(false);
    expect(featureConfig.authMicrosoft).toBe(false);
    expect(featureConfig.authFacebook).toBe(false);
  });

  it("keeps the readiness record and flag inventory stating the ADR-022 policy", () => {
    const readiness = fs.readFileSync(
      path.join(REPO_ROOT, "docs/FEATURE_READINESS.md"),
      "utf8",
    );
    const inventory = fs.readFileSync(
      path.join(REPO_ROOT, "docs/feature-flags.md"),
      "utf8",
    );
    for (const doc of [readiness, inventory]) {
      expect(doc).toContain("ADR-022");
      expect(doc).toContain("owner decision, not a readiness verdict");
    }
    expect(readiness).toContain("enabled in code by owner decision");
    expect(inventory).toContain("40 of the 43 values in `featureConfig` are `true`");
  });
});
