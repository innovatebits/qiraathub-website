# ADR-020: Offline sync: base-version design for hard delete and note conflicts

- Status: **Accepted on 2026-12-08** (see "Decision recorded" at the end), staged in four steps; step 1 is merged (#165), step 2 is being implemented in parts (2a merged (#166): the conflict rule and keeping both copies; 2b merged (#167): the quarantine list; 2c: the notices and the list screen, with placeholder wording), steps 3 and 4 are not started. Recommendations in the options text are the author's.
- Date proposed: 2026-12-08
- Decision owner: product owner
- Governing issue: [#11](https://github.com/innovatebits/qiraathub-website/issues/11). Follows from two directions already decided in [ADR-019](ADR-019-offline-sync-data-lifecycle-and-conflict-policy.md): decision 1 (tombstones are hard-deleted at once) and decision 4 (both versions of a conflicting note are kept; a permanently rejected operation is quarantined).

## Context

ADR-019 recorded those directions but left two things open that cannot be coded yet:

1. **Hard delete lets deleted records come back.** Today a delete is an upsert with `is_deleted = true`, and the RPCs apply a write only if `(client_updated_at, sync_operation_id)` is greater than the stored pair (`supabase/migrations/20261125000001_personal_sync_functions.sql`). The tombstone is what makes an older queued write lose. If the row is removed, a second device that was offline with an older pending upsert of the same record finds no row, inserts it, and the delete is lost. For a note the older **text comes back**, although the delete had overwritten it with "Deleted note".
2. **Keeping both copies of a conflicting note needs to know that a conflict happened.** The server sees only the incoming write and the stored row. It cannot tell "the device edited the version it last saw" from "the device edited a version that has since been replaced".

Both are the same missing fact: **which server version a queued edit was based on.** This note proposes one mechanism for both.

Not verified here: behavior on real devices and the hosted project, hosted row counts, and any legal position on erasure (assumptions only; nothing here is a compliance claim).

## How the system behaves today (facts, from source read on 2026-12-08)

- A queued operation carries `operationId`, `ownerId`, `changedAt` and the record's fields (`PersonalSyncOperationSchema`, `packages/shared/src/index.ts`). It does **not** carry a base version.
- A local record's `syncOperationId` is overwritten by every local edit (`saveLocalBookmark`, `saveLocalNote`), so after an edit the device no longer holds the operation id of the last version the server acknowledged. A record taken from a server reply or snapshot does hold it.
- The outbox is coalesced per record: a new edit removes the previous queued operation for that record (`queueRecord`).
- The pull is a full snapshot and, since #159, a complete pull drops local bookmarks and notes the server no longer holds unless they have a queued change. So a device **without** pending changes learns of a hard delete from the snapshot alone. The unsolved case is a device **with** a pending change for that record.
- Bookmarks are keyed by `(user, surah, ayah)`, so the same key can be deleted and created again; notes are keyed by a client-generated id and never reused.
- The RPCs return the stored row; for a delete today that is the tombstone, which the client stores and acknowledges against. A replayed operation is a no-op that returns the stored row (`supabase/tests/sync-retry-idempotency.test.sql`).
- Authenticated users can also write the three tables directly (limited to their own rows by RLS). A direct delete would also remove a row and bypass any rule placed only in the RPCs. This is already true of the compare-and-set rule (ADR-019, decision 2 note).

## Options for the resurrection rule

**A. Short-lived tombstone, then remove.** Keep the tombstone for a fixed period, then purge. Resurrection stays impossible inside the period and becomes possible after it. It needs the same per-record knowledge on the device to handle a device that is offline for longer than the period, so it does not avoid the mechanism below; it only delays the need. This is the purge-window option ADR-019 decision 1 did not choose.

**B. Base-version check (recommended).** Each queued edit records the operation id of the last server version the device saw (`base`). The RPC takes it as a new optional parameter and decides, when the row is missing or its stored operation id differs from `base`, instead of applying silently. Details below.

**C. Accept resurrection.** No tombstone and no base. Simplest, and tolerable for a bookmark (a position, one tap to remove). Not tolerable for notes: deleted text returns, and it is the user's own text that they asked to remove.

**D. A per-user cleanup floor** (refuse writes older than the user's last hard delete). **Rejected.** It would refuse unrelated, honest offline creations that merely predate some other delete by the same user (a bookmark added on a tablet while the phone deleted a different one), turning the cure into data loss. Withdrawn, including as the suggestion I made in chat on 2026-12-08.

## Proposed design (option B)

**Client**
- A record taken from the server (a reply, or a snapshot) is stored with `baseOperationId` = its `syncOperationId`. A record that has never been acknowledged has none (`null`, meaning "create").
- A local edit keeps the record's existing `baseOperationId`; it is **not** changed by the edit, and the queued operation carries it as optional `baseOperationId` (plus `supersedes`, below) (absent for a create, and for operations queued before this change).
- Coalescing keeps the **oldest** base for a record, because the first edit of a chain is the one that was made against a server version. It also records the ids of the operations it replaces as `supersedes`. Without that, a lost response for an earlier edit followed by a second edit would make the server see the device's **own** earlier write as another device's change and report a false conflict.
- Stored as extra, non-indexed fields, so the IndexedDB version needs no bump; the operation schema gains two optional fields (`baseOperationId`, `supersedes`).

**Server** (new RPC parameters `p_base_operation_id uuid default null` and `p_supersedes uuid[] default null`; the current signatures stay, so a device running an older build keeps working with today's behavior)
- Row missing, `base` null: insert (a normal create).
- Row missing, `base` not null: **the record was removed after this device last saw it.** The write is not applied; the RPC returns a status `gone` and the device decides (below).
- Row present, and the stored operation id equals `base`, **or** is the incoming operation's own id, **or** is one of its `supersedes`: nothing foreign happened. Apply under today's newest-wins rule; a replay of the same operation is still a no-op.
- Row present, and the stored operation id is none of those: another device changed it since. For a bookmark or progress this stays newest-wins (the owner's decision). For a note the write is not applied over the other version and the RPC returns status `conflict` with the stored row, so the device can keep both.
- A delete of a missing row is a success with a synthesized deleted row (not stored), so the device acknowledges it exactly as today. The device then stores it locally as a tombstone, and the next complete pull drops it (#159).
- The status is returned in a way that keeps today's callers working (a composite result or a separate function name); the exact shape is a detail for the implementing PR.

**Device handling of the new statuses**
- `gone` for an edit: the record was deleted elsewhere. Recreate the user's edit as a **new** record and tell the user ("deleted on another device; your edit was kept as a new note"). It is the user's latest intent and is never dropped.
- `gone` for a delete: nothing to do; acknowledge.
- `conflict` for a note: keep the server version under the original id and save the device's text as a second note marked as a conflict copy, with a visible notice. Wording and where it appears are not decided here.

This is the same mechanism ADR-019 decision 4 needs, so it is built once. It also gives the quarantine a precise trigger: an operation the server answers with a permanent error (such as `42501` or a constraint violation) moves to the "not saved" list; `gone` and `conflict` are not errors.

## What this does not fix (residual risks, stated)

1. **Lost response, then a delete by another device.** Device B's edit succeeded but B never heard back; device A then deletes the record; B retries the same operation. The row is missing and `base` is not null, so the server answers `gone` although the edit had been applied, and B recreates it as a new record. This needs a lost response, a second device and a later delete; the user sees the notice. Closing it needs the server to remember applied operation ids for a while, which is ADR-019's still-open idempotency-key lifetime question. Not proposed here.
2. **Devices on an older build** send no base. For them a missing row is a create, so they can still resurrect a record. This lasts until their cached app updates, and applies only to a device with a pending older edit.
3. **A bookmark deleted and created again** on another device has a different operation id from the device's `base`; the write is newest-wins, which is harmless for a bookmark.
4. **Direct table writes bypass all of it**, as they already bypass the compare-and-set rule. Closing that is a grants question and is not part of this note.
5. **Server backups** (ADR-012's manual logical backups) still contain deleted rows. Hard delete is not erasure from backups.

## Cost

- **Schema:** none for the tables; new RPC parameters and a result status. A one-off migration to remove existing tombstones is separate and optional; it carries the same resurrection risk for devices with pending older edits, so it should be run only after the staged work below and ideally with the hosted counts in hand.
- **Client:** one stored field, one operation field, handling of two statuses, and two small UI messages.
- **Storage and egress:** tombstones stop accumulating and stop being downloaded on every sync. No per-operation receipts are added.

## Staging (each step safe on its own; tombstones stay until step 3)

1. Client records `baseOperationId` and sends it; the RPCs accept and ignore it. No behavior change; tests for coalescing and for old operations without a base.
2. Note conflicts (ADR-019 decision 4): the `conflict` status, the conflict copy, the quarantine list. The notice wording is the owner's.
3. Hard delete: the RPCs remove the row on a delete and apply the `gone` rule, with pgTAP tests for every row of the table above, including both residual cases pinned as they are.
4. Optional one-off removal of existing tombstones.

## Tests the implementation must include

pgTAP for each server outcome above (missing row with and without a base, matching and differing base, a stored id that is the device's own earlier operation, replay, delete of a missing row, direct-write caveat noted). Client tests for base capture from a reply and from a snapshot, coalescing keeping the oldest base, `gone` recreating the edit, `conflict` keeping both notes, and a device with no base. A browser test with two contexts against the local stack for the resurrection scenario itself, since that is the scenario this note exists to prevent.

## Needed from the owner

1. **Accept option B** (or choose A or C). C is acceptable for bookmarks only if you prefer less work there; for notes it returns deleted text.
2. **Is it acceptable that `gone` recreates a deleted note as a new note with a notice**, rather than discarding the edit? (Recommended: yes, never drop a user's edit.)
3. **Residual risks 1 and 2:** acceptable, or should the idempotency-key lifetime be decided first?
4. **The one-off removal of existing tombstones (step 4):** wanted at all, and only after hosted counts?
5. The wording of the two notices and where the conflict copy and "not saved" list live (can follow the design).

## Consequences

- Until accepted, behavior is unchanged: tombstones stay and last writer wins.
- Accepting this makes ADR-019 decisions 1 and 4 implementable as the four steps above, each a small PR with tests.
- It touches the RPC contract, so it should be coordinated with any change to the synced tables (ADR-012 operating model).
- This proposal supersedes no accepted ADR.

## Evidence

Source read on 2026-12-08: `supabase/migrations/20261125000001_personal_sync_functions.sql`, `packages/shared/src/index.ts`, `apps/web/src/lib/offline/{repository,sync}.ts`; tests `sync-reconcile.test.ts`, `sync-lost-response.test.ts`, `sync-retry-idempotency.test.sql`, `sync-timestamp-edge-cases.*`. The design has not been prototyped.

## Decision recorded (2026-12-08)

The product owner **accepted ADR-020** in chat on 2026-12-08 ("Accept ADR-020, start step 1"), as written: option B, the base-version check, staged in the four steps above.

What the acceptance covers and what it leaves open:

- **Covered:** option B; the recommended answer to question 2 (a `gone` edit is recreated as a new note with a notice, never dropped); the residual risks listed above (question 3), by accepting the ADR as written; and starting step 1.
- **Not decided, still the owner's:** step 4 (the one-off removal of existing tombstones, question 4) and the wording and placement of the notices and lists (question 5). Step 3 (hard delete) should not start before the hosted tombstone counts are taken and step 2 is merged.
- Each step is its own small PR with tests. Step 1 changes no behavior.

### Implementation note, step 1

The base version does not need a new stored field. A local record that has no queued operation is, by construction, in the acknowledged state (every local save queues an operation in the same transaction; only server replies and snapshots store a record without one), so its `syncOperationId` **is** the last server version the device saw. The base for a new edit is therefore taken at queue time: the previous queued operation's base if there is one (coalescing keeps the oldest), otherwise the record's `syncOperationId`. No IndexedDB version bump and no change to records already on devices. `supersedes` is capped (the most recent 50 ids), so a long offline chain cannot grow an operation without bound.

The RPCs gain the two parameters by replacing the existing functions (dropping the old signature and creating the extended one, with the new parameters defaulted), not by overloading: PostgREST cannot choose between overloads whose defaults overlap. Existing six- and eight-argument callers keep working. A client that sends the new parameters to a database that has not yet had the migration gets a "function not found" error, so the client falls back to the old call once for the session and logs nothing sensitive; that shim is temporary and is removed once the hosted project has the migration.

### Implementation note, step 2a (note conflicts)

Step 2 is split so each PR stays small. **2a** is the data behavior; **2b** is the list of operations the server permanently rejects (quarantine); **2c** is the visible notices. Nothing is user-visible yet beyond the two notes themselves.

- **Server.** `sync_note` (same signature, `create or replace`, migration `20261210000000`): when the call carries a base and the stored row's operation id is none of the base, the call's own id, or a superseded id, the write is **not applied** and the stored row is returned. This applies to deletes too. No base means today's newest-wins. A missing row is still an insert (`gone` is step 3). Bookmarks and progress are unchanged.
- **Answer shape.** No new status or return type. The client treats "the row that came back is not my operation, not my base and not one I replaced" as a conflict. That keeps every existing caller working, and against a database without this migration an edit that is older than the other version is still caught (today's rule does not apply it either).
- **Client.** In one transaction the server version is stored under the original id, the conflicting operation leaves the outbox, and the device's text is saved as a **new note** (new id, queued as a create), so no text is lost. A conflicting **delete** is not applied: the server version stays and nothing is copied. If the user edited the note again while the operation was in flight, nothing is done for the replaced operation; the newer one is settled when it syncs.
- **Decision made here, for the owner to confirm:** a delete that meets another device's edit keeps the edit (the note is not deleted). The ADR text covers writes in general; this reading favours not losing text over honouring the delete. Reversing it is one condition in the function.
- **Reachability today.** The notes screen can only add and delete notes, so a conflict can arise only from a delete meeting another device's change (or a direct API write). The edit-against-edit path is built and tested but has no UI trigger until notes become editable.
- **Still the owner's:** the wording and placement of the notices (2c) and the "not saved" list (2b). Rollout: apply `20261210000000` after `20261209000000`; rollback is the previous `sync_note` definition.

### Implementation note, step 2b (quarantine list)

Client only; no database change.

- **What is quarantined.** A queued change the server answers with a permanent database error: SQLSTATE class 22 (data exception), class 23 (integrity constraint) or `42501` (insufficient privilege). Everything else stays temporary and is retried with backoff exactly as before: no network, timeouts, an expired session (`PGRST301`), server and serialization errors, a missing function during a rollout (`PGRST202`). The list of codes is deliberately short; a code not on it is retried, never quarantined.
- **How.** The change moves from the outbox to a new `quarantine` store (IndexedDB version 3, added on upgrade; queued changes and records are untouched) in one transaction. It is stored whole, with only the error code as the reason, never the server message. The queue behind it keeps syncing. If the user replaced the change with a newer edit while it was in flight, nothing is quarantined: the newer edit is their latest intent.
- **Never dropped, never silently wiped.** A quarantined change counts as waiting: sign-out does not clear the device while one exists, and a complete pull does not remove the local record it belongs to. Only an explicit discard, or removing the owner's local data (account deletion), clears it.
- **Base of a later edit.** A rejected change leaves its never-acknowledged id on the local record, which would break the step 1 rule that a record with nothing queued carries a server version. While the record still carries that id, the base of the next edit is the rejected change's own base (none if it was a create).
- **Not changed.** A queued change that is not a valid operation at all still fails the run and stays queued, as pinned by the timestamp tests in #160. Quarantining those is a separate decision.
- **Not built (2c, the owner's):** any screen. Nothing tells the user yet that a change was set aside, and there is no retry or discard button. The count and list are available to the UI (`getOwnerQuarantine`, and the sync result carries `quarantined` when it is above zero).

### Implementation note, step 2c (notices and the "not saved" list, placeholder wording)

Client only; no database change. **All wording is placeholder and unapproved.** It lives in one file, `apps/web/src/lib/offline/attention-copy.ts`, so rewording changes no behaviour. Placement is also a proposal: a section on the account page, plus a one-line pointer under the personal actions on a surah page.

- **Where.** A "Needs your attention" section on the account page (`SyncAttention`). It renders nothing when there is nothing to show. After a sync run that set something aside or settled a note conflict, the personal actions on a surah page show a short "see what happened" link to it.
- **Notices.** Two kinds, stored in a new `notices` store (IndexedDB version 4, additive): both versions of a note were kept (with a variant for "the other device had deleted it, so your edit came back as a new note"), and a delete was not applied because another device had changed the note. A notice is written in the same transaction as the conflict it describes. It holds ids and the ayah position only, never note text. It is informational: it is not a pending change, never blocks sign-out, and the user dismisses it.
- **Quarantine list.** Each change the server refused is listed with **Try again** and **Discard**. *Try again* puts it back in the outbox and runs a sync, but only when no change for the same record is queued (a queued one is the user's newer edit; the older one stays listed). If the server refuses it again it returns to the list. *Discard* asks for confirmation, deletes the change, and deletes the local record when that record still carries the discarded change, so the next complete pull brings back the server's version rather than leaving a copy the server will never have.
- **Privacy.** Both new stores are cleared with the rest of the owner's device data (sign-out when nothing is pending, account deletion).
- **Still the owner's:** the wording, the placement, whether a notice should also show where the note itself is, and whether the quarantine list needs a bulk action.
