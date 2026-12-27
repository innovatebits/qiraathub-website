import { z } from "zod";

// Zod 4 JIT-compiles schemas with the Function constructor, which the
// site CSP (no 'unsafe-eval') blocks in the browser; jitless keeps
// validation working under the policy.
z.config({ jitless: true });

export const AyahReferenceSchema = z
  .object({
    surahNumber: z.number().int().min(1).max(114),
    ayahNumber: z.number().int().min(1).max(286),
  })
  .strict();

export type AyahReference = z.infer<typeof AyahReferenceSchema>;

export type {
  AyahNumber,
  ContentProvenance,
  SurahMetadata,
  SurahNumber,
} from "./contracts";

export const ProfilePreferencesSchema = z
  .object({
    preferredLanguage: z.string().trim().regex(/^[A-Za-z]{2}(?:-[A-Za-z0-9]{2,8})*$/u).max(35),
  })
  .strict();

export type ProfilePreferences = z.infer<typeof ProfilePreferencesSchema>;

export const ReaderPreferencesSchema = z
  .object({
    readingMode: z.enum(["continuous", "mushaf"]),
    // Data-driven catalogue id (ADR-030, #81): any edition slug or "none".
    // The catalogue lives in @qiraathub/quran-data; this schema must not
    // hard-code edition ids. Note the hosted DB constraint still limits
    // synced values to saheeh-international/none until a migration widens
    // it (extra editions stay device-local meanwhile).
    translationId: z.string().regex(/^[a-z0-9-]+$/u).max(64),
    showTransliteration: z.boolean(),
    arabicFontSize: z.enum(["comfortable", "large"]),
  })
  .strict();

export type ReaderPreferences = z.infer<typeof ReaderPreferencesSchema>;

export const BookmarkInputSchema = AyahReferenceSchema;

export const UserNoteInputSchema = AyahReferenceSchema.extend({
  content: z.string().trim().min(1).max(10_000),
}).strict();

export const PersonalRecordIdSchema = z.object({ id: z.string().uuid() }).strict();

const SyncOperationMetadataSchema = z.object({
  operationId: z.string().uuid(),
  ownerId: z.string().min(1).max(128),
  changedAt: z.string().datetime(),
});

/**
 * Optional lineage of a bookmark or note edit (ADR-020): the server version it was based on, and the operations it
 * replaced in the queue. Absent for a create and for operations queued before this existed. The cap keeps a long
 * offline chain of edits from growing an operation without bound.
 */
export const MAX_SUPERSEDED_OPERATIONS = 50;
const SyncOperationLineageSchema = z.object({
  baseOperationId: z.string().uuid().optional(),
  supersedes: z.array(z.string().uuid()).max(MAX_SUPERSEDED_OPERATIONS).optional(),
});

export const PersonalSyncOperationSchema = z.discriminatedUnion("type", [
  SyncOperationMetadataSchema.merge(SyncOperationLineageSchema).extend({
    type: z.literal("bookmark-upsert"),
    surahNumber: z.number().int().min(1).max(114),
    ayahNumber: z.number().int().min(1).max(286),
  }).strict(),
  SyncOperationMetadataSchema.merge(SyncOperationLineageSchema).extend({
    type: z.literal("bookmark-delete"),
    surahNumber: z.number().int().min(1).max(114),
    ayahNumber: z.number().int().min(1).max(286),
  }).strict(),
  SyncOperationMetadataSchema.merge(SyncOperationLineageSchema).extend({
    type: z.literal("note-upsert"),
    clientId: z.string().uuid(),
    surahNumber: z.number().int().min(1).max(114),
    ayahNumber: z.number().int().min(1).max(286),
    content: z.string().trim().min(1).max(10_000),
  }).strict(),
  SyncOperationMetadataSchema.merge(SyncOperationLineageSchema).extend({
    type: z.literal("note-delete"),
    clientId: z.string().uuid(),
    surahNumber: z.number().int().min(1).max(114),
    ayahNumber: z.number().int().min(1).max(286),
  }).strict(),
  SyncOperationMetadataSchema.extend({
    type: z.literal("progress-upsert"),
    surahNumber: z.number().int().min(1).max(114),
    ayahNumber: z.number().int().min(1).max(286),
  }).strict(),
]);

export const PersonalSyncBatchSchema = z.array(PersonalSyncOperationSchema).max(100);

export type PersonalSyncOperation = z.infer<typeof PersonalSyncOperationSchema>;

export const ReadingPositionSchema = AyahReferenceSchema.extend({
  updatedAt: z.string().datetime().optional(),
});

export type ReadingPosition = z.infer<typeof ReadingPositionSchema>;

export const PlanSlugSchema = z
  .object({ slug: z.string().trim().regex(/^[a-z0-9-]{1,64}$/u) })
  .strict();

export const ReadingActivitySchema = z
  .object({
    day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/u),
    ayahs: z.number().int().min(0).max(286),
    seconds: z.number().int().min(0).max(3600),
  })
  .strict();

export type ReadingActivity = z.infer<typeof ReadingActivitySchema>;
