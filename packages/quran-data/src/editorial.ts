import {
  isQuranContentDisplayPermitted,
  isQuranUsePermitted,
  type QuranRightsReview,
} from "./index";

/**
 * Editorial lifecycle contract for content resources (#76).
 *
 * This is a tested contract, not runtime enforcement: nothing calls it yet. Runtime availability still
 * comes from the existing rights helpers and feature flags. It never reads, changes or approves Quran
 * text, and review "kinds" are required kinds of review, not named people or a staffing model. The
 * required kinds below are proposals for owner approval (docs/EDITORIAL_WORKFLOW.md).
 */
export const CONTENT_CLASSES = [
  "canonical-text",
  "translation",
  "transliteration",
  "tafsir",
  "word-by-word",
  "audio",
  "lesson",
  "ui-localization",
  "editorial-copy",
] as const;
export type ContentClass = (typeof CONTENT_CLASSES)[number];

export const EDITORIAL_STATES = [
  "imported",
  "metadata-incomplete",
  "rights-pending",
  "editorial-review",
  "specialist-review-required",
  "approved",
  "published",
  "suspended",
  "superseded",
] as const;
export type EditorialState = (typeof EDITORIAL_STATES)[number];

export const EDITORIAL_TRANSITIONS: Readonly<
  Record<EditorialState, readonly EditorialState[]>
> = {
  imported: ["metadata-incomplete", "rights-pending", "editorial-review"],
  "metadata-incomplete": ["rights-pending", "editorial-review"],
  "rights-pending": ["editorial-review", "metadata-incomplete"],
  "editorial-review": [
    "specialist-review-required",
    "approved",
    "metadata-incomplete",
    "rights-pending",
  ],
  "specialist-review-required": ["approved", "editorial-review"],
  approved: ["published", "editorial-review"],
  published: ["suspended", "superseded"],
  // A withdrawn resource is never restored directly: it returns to review and must pass again.
  suspended: ["editorial-review", "superseded"],
  superseded: [],
};

export type ReviewKind =
  | "quranic-scholarly"
  | "linguistic"
  | "educator"
  | "recitation-quality"
  | "editorial";

/** Proposed review kinds each content class needs before approval. Legal and rights review is separate. */
export const REQUIRED_REVIEWS: Readonly<
  Record<ContentClass, readonly ReviewKind[]>
> = {
  "canonical-text": ["quranic-scholarly"],
  translation: ["quranic-scholarly", "linguistic"],
  transliteration: ["quranic-scholarly", "linguistic"],
  tafsir: ["quranic-scholarly"],
  "word-by-word": ["linguistic"],
  audio: ["recitation-quality"],
  lesson: ["educator", "linguistic"],
  "ui-localization": ["linguistic"],
  "editorial-copy": ["editorial"],
};

/** Classes where the person who proposed a version must not be the one who approves it. */
export const SEPARATE_APPROVER_CLASSES: readonly ContentClass[] = [
  "canonical-text",
  "translation",
  "transliteration",
  "tafsir",
  "lesson",
];

export interface ReviewApproval {
  kind: ReviewKind;
  decision: "approved" | "rejected";
  /** The resource version this decision applies to. A new version needs new decisions. */
  version: string;
  reviewer: string;
  reviewedAt: string;
}

export interface EditorialRecord {
  resourceId: string;
  contentClass: ContentClass;
  version: string;
  state: EditorialState;
  source: { provider: string; edition: string; checksum: string | null };
  rightsReview: QuranRightsReview;
  proposedBy: string;
  reviews: readonly ReviewApproval[];
}

export type BlockerCode =
  | "missing-resource-id"
  | "missing-version"
  | "missing-source"
  | "missing-checksum"
  | "rights-unreviewed"
  | "display-not-permitted"
  | "offline-not-permitted"
  | "attribution-unknown"
  | "review-missing"
  | "review-rejected"
  | "approver-not-separate";

export interface Blocker {
  code: BlockerCode;
  message: string;
}

export function canTransition(
  from: EditorialState,
  to: EditorialState,
): boolean {
  return EDITORIAL_TRANSITIONS[from].includes(to);
}

/** Reasons the record cannot be approved or published. Empty means none. Reports only; decides no policy. */
export function publicationBlockers(record: EditorialRecord): Blocker[] {
  const blockers: Blocker[] = [];
  const add = (code: BlockerCode, message: string) =>
    blockers.push({ code, message });

  if (!record.resourceId.trim())
    add("missing-resource-id", "Resource has no stable ID.");
  if (!record.version.trim())
    add("missing-version", "Resource has no version.");
  if (!record.source.provider.trim() || !record.source.edition.trim()) {
    add("missing-source", "Source provider and exact edition are required.");
  }
  if (!record.source.checksum)
    add(
      "missing-checksum",
      "A checksum or immutable source reference is required.",
    );

  const rights = record.rightsReview;
  if (rights.reviewStatus !== "reviewed")
    add("rights-unreviewed", "Rights review has not been recorded.");
  if (rights.attribution.status === "unknown")
    add("attribution-unknown", "Attribution requirement is unknown.");
  if (!isQuranContentDisplayPermitted(rights)) {
    add(
      "display-not-permitted",
      "Public display and redistribution are not both permitted.",
    );
  }
  if (!isQuranUsePermitted(rights, "offlineCaching")) {
    add(
      "offline-not-permitted",
      "Offline caching is not permitted, so the resource must stay out of caches.",
    );
  }

  const current = record.reviews.filter(
    (review) => review.version === record.version,
  );
  for (const kind of REQUIRED_REVIEWS[record.contentClass]) {
    const decisions = current.filter((review) => review.kind === kind);
    if (decisions.some((review) => review.decision === "rejected")) {
      add(
        "review-rejected",
        `A ${kind} review of version ${record.version} was rejected.`,
      );
    } else if (!decisions.some((review) => review.decision === "approved")) {
      add(
        "review-missing",
        `No ${kind} approval for version ${record.version}.`,
      );
    }
    if (
      SEPARATE_APPROVER_CLASSES.includes(record.contentClass) &&
      decisions.some(
        (review) =>
          review.decision === "approved" &&
          review.reviewer === record.proposedBy,
      )
    ) {
      add(
        "approver-not-separate",
        `The ${kind} approver is the person who proposed this version.`,
      );
    }
  }
  return blockers;
}

/** Whether moving to `to` is allowed now. Approval and publication also require no blockers. */
export function validateTransition(
  record: EditorialRecord,
  to: EditorialState,
): { ok: boolean; reasons: string[] } {
  if (!canTransition(record.state, to)) {
    return { ok: false, reasons: [`${record.state} cannot move to ${to}.`] };
  }
  if (to === "approved" || to === "published") {
    const blockers = publicationBlockers(record);
    if (blockers.length > 0)
      return { ok: false, reasons: blockers.map((blocker) => blocker.message) };
  }
  return { ok: true, reasons: [] };
}
