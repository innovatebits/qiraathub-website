import { describe, expect, it } from "vitest";
import { QuranRightsReviewSchema, UNKNOWN_QURAN_RIGHTS_REVIEW } from "./index";
import {
  canTransition,
  CONTENT_CLASSES,
  EDITORIAL_STATES,
  EDITORIAL_TRANSITIONS,
  publicationBlockers,
  REQUIRED_REVIEWS,
  validateTransition,
  type EditorialRecord,
} from "./editorial";

const clearedRights = QuranRightsReviewSchema.parse({
  reviewStatus: "reviewed",
  rightsHolder: "Example Holder",
  evidence: [
    {
      kind: "license",
      label: "Example licence",
      reference: "synthetic-test-fixture",
    },
  ],
  attribution: { status: "required", text: "Example attribution" },
  reviewerRole: "synthetic reviewer role",
  reviewedAt: "2026-12-01T00:00:00.000Z",
  permissions: {
    publicDisplay: "permitted",
    redistribution: "permitted",
    offlineCaching: "permitted",
    commercialUse: "unknown",
  },
});

function record(overrides: Partial<EditorialRecord> = {}): EditorialRecord {
  return {
    resourceId: "synthetic-translation-1",
    contentClass: "translation",
    version: "1",
    state: "editorial-review",
    source: {
      provider: "Synthetic provider",
      edition: "Synthetic edition",
      checksum: "a".repeat(64),
    },
    rightsReview: clearedRights,
    proposedBy: "proposer-1",
    reviews: [
      {
        kind: "quranic-scholarly",
        decision: "approved",
        version: "1",
        reviewer: "reviewer-1",
        reviewedAt: "2026-12-02T00:00:00.000Z",
      },
      {
        kind: "linguistic",
        decision: "approved",
        version: "1",
        reviewer: "reviewer-2",
        reviewedAt: "2026-12-02T00:00:00.000Z",
      },
    ],
    ...overrides,
  };
}

const codes = (r: EditorialRecord) =>
  publicationBlockers(r).map((blocker) => blocker.code);

describe("editorial state machine (#76)", () => {
  it("defines transitions for every state and only to known states", () => {
    for (const state of EDITORIAL_STATES) {
      for (const next of EDITORIAL_TRANSITIONS[state])
        expect(EDITORIAL_STATES).toContain(next);
    }
  });

  it("cannot jump from an import to publication", () => {
    expect(canTransition("imported", "published")).toBe(false);
    expect(canTransition("rights-pending", "published")).toBe(false);
    expect(canTransition("editorial-review", "published")).toBe(false);
  });

  it("returns a withdrawn resource to review instead of restoring it directly", () => {
    expect(canTransition("suspended", "published")).toBe(false);
    expect(canTransition("suspended", "editorial-review")).toBe(true);
    expect(canTransition("superseded", "published")).toBe(false);
    expect(EDITORIAL_TRANSITIONS.superseded).toEqual([]);
  });

  it("requires at least one kind of review for every content class", () => {
    for (const contentClass of CONTENT_CLASSES) {
      expect(REQUIRED_REVIEWS[contentClass].length).toBeGreaterThan(0);
    }
  });
});

describe("publication blockers", () => {
  it("passes a complete, approved, rights-reviewed record", () => {
    expect(codes(record())).toEqual([]);
  });

  it("blocks missing metadata", () => {
    expect(codes(record({ resourceId: " ", version: "" }))).toEqual(
      expect.arrayContaining(["missing-resource-id", "missing-version"]),
    );
    expect(
      codes(record({ source: { provider: "", edition: "x", checksum: null } })),
    ).toEqual(expect.arrayContaining(["missing-source", "missing-checksum"]));
  });

  it("blocks unreviewed rights, unknown attribution and unpermitted display or offline caching", () => {
    expect(
      codes(record({ rightsReview: UNKNOWN_QURAN_RIGHTS_REVIEW })),
    ).toEqual(
      expect.arrayContaining([
        "rights-unreviewed",
        "attribution-unknown",
        "display-not-permitted",
        "offline-not-permitted",
      ]),
    );
    const noOffline = QuranRightsReviewSchema.parse({
      ...clearedRights,
      permissions: {
        ...clearedRights.permissions,
        offlineCaching: "not-permitted",
      },
    });
    expect(codes(record({ rightsReview: noOffline }))).toEqual([
      "offline-not-permitted",
    ]);
  });

  it("blocks a missing or rejected specialist review", () => {
    const [first] = record().reviews;
    expect(codes(record({ reviews: [first!] }))).toEqual(["review-missing"]);
    expect(
      codes(
        record({
          reviews: [{ ...first!, decision: "rejected" }, record().reviews[1]!],
        }),
      ),
    ).toContain("review-rejected");
  });

  it("invalidates approvals when the version changes", () => {
    expect(codes(record({ version: "2" }))).toEqual([
      "review-missing",
      "review-missing",
    ]);
  });

  it("requires a different approver for high-risk classes only", () => {
    const selfApproved = record({ proposedBy: "reviewer-1" });
    expect(codes(selfApproved)).toEqual(["approver-not-separate"]);
    const lowRisk = record({
      contentClass: "word-by-word",
      proposedBy: "reviewer-2",
      reviews: [record().reviews[1]!],
    });
    expect(codes(lowRisk)).toEqual([]);
  });
});

describe("validateTransition", () => {
  it("rejects a structurally invalid move with a clear reason", () => {
    expect(
      validateTransition(record({ state: "imported" }), "published"),
    ).toEqual({
      ok: false,
      reasons: ["imported cannot move to published."],
    });
  });

  it("blocks approval and publication while blockers remain", () => {
    const blocked = record({
      state: "editorial-review",
      rightsReview: UNKNOWN_QURAN_RIGHTS_REVIEW,
    });
    expect(validateTransition(blocked, "approved").ok).toBe(false);
    const approved = record({
      state: "approved",
      rightsReview: UNKNOWN_QURAN_RIGHTS_REVIEW,
    });
    expect(validateTransition(approved, "published").ok).toBe(false);
  });

  it("allows approval then publication when there are no blockers, and withdrawal afterwards", () => {
    expect(
      validateTransition(record({ state: "editorial-review" }), "approved"),
    ).toEqual({ ok: true, reasons: [] });
    expect(
      validateTransition(record({ state: "approved" }), "published").ok,
    ).toBe(true);
    expect(
      validateTransition(record({ state: "published" }), "suspended").ok,
    ).toBe(true);
  });

  it("never needs Quran text: records carry no text field", () => {
    expect(Object.keys(record())).not.toContain("text");
  });
});
