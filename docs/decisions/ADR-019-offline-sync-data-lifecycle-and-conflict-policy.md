# ADR-019: Offline personal-data synchronization: data lifecycle and conflict policy

- Status: **Decided in direction on 2026-12-08, with design notes outstanding.** Decision 2 (client clock trust) and decision 3, the sign-out part, are decided and implemented. Decision 1 (hard delete at once), decision 4 (keep both copies of conflicting notes; quarantine rejected operations) and decision 3, the account-deletion part (wait for phase 4), were decided in direction on 2026-12-08 and recorded below; decisions 1 and 4 are **not implementation instructions** until a design note is accepted (ADR-004). Recommendations in the options text remain the author's.
- Date proposed: 2026-12-08
- Decision owner: product owner (not yet decided)
- Governing issue: [#11 — validate offline reading, caching and personal-data synchronization](https://github.com/innovatebits/qiraathub-website/issues/11); related [#10](https://github.com/innovatebits/qiraathub-website/issues/10), ADR-012, `docs/OFFLINE_AND_SYNC.md`, `docs/SECURITY_ACCESS_CONTROL.md` (F1)

## Context

Personal data (bookmarks, notes, reading progress) is stored in IndexedDB on each device, queued in an outbox, and synchronized to Supabase through three RPCs. Phase 0 to 2 of #11 documented that behavior and fixed the mechanical defects (paging, per-owner lock, batching, backoff). Four questions remain that are **product and privacy policy, not engineering defaults**, so they were deliberately left unimplemented. This ADR states what the code does today (read from source on 2026-12-08), the options, and a recommendation for each, so the owner can decide.

Not verified here: behavior on real devices, hosted-project data volume, and any legal or regulatory position (retention and erasure obligations are **assumptions** until reviewed by whoever owns that review; nothing below is a compliance claim).

## How the system behaves today (facts)

- **Conflict rule.** Each record carries `client_updated_at` and `sync_operation_id`. The RPCs `sync_bookmark`, `sync_note` and `sync_reading_progress` apply a write only if `(client_updated_at, sync_operation_id)` is greater than the stored pair, so the newest client timestamp wins and ties go to the larger operation id (`supabase/migrations/20261125000001_personal_sync_functions.sql`). The client merge applies the same comparison (`compareRecordVersions`).
- **Timestamps come from the device.** `changedAt` is `new Date().toISOString()` on the client. No SQL in `supabase/migrations` compares it with server time or limits it.
- **Deletes are tombstones.** A delete is an upsert with `is_deleted = true`. Nothing in the migrations purges, expires or compacts rows. A deleted note's text is overwritten with the literal "Deleted note" (client and server action); a deleted bookmark keeps its surah and ayah. The sync pull downloads tombstones too; the account export and the lists the reader sees filter them out.
- **Sign-out** (`signOutAction`) ends the server session only. IndexedDB records and the outbox stay on the device, partitioned by owner (F1).
- **Account deletion** deletes the user server-side (cascade removes the rows), then clears the *deleting device's* local copy (`DeleteAccountForm`). Any other device's local copy and outbox are not touched by anything.
- **Queue blocking.** Replay stops at the first failing operation, so one permanently rejected operation holds back every later one (retries are now spaced by backoff, but it is still blocked).
- A local record that is absent from the server was not reconciled by the merge (known gap 4 in `OFFLINE_AND_SYNC.md`). **Now implemented** (2026-12-08, after this ADR's analysis): after a complete pull, local bookmarks and notes absent from the snapshot and without a queued change are removed, with a second session check after the pull. It has no effect on today's data because the server never removes rows; it is the prerequisite the retention option below depends on.

## Decision 1: Tombstone retention and compaction

**Why it matters.** Tombstones grow without bound against the Free-tier database budget (ADR-012), every sync downloads them, and a deleted bookmark's position remains stored after the user "deleted" it.

**Options**
1. **Keep forever (today).** Simplest and safest for ordering; growth and retained positions are accepted.
2. **Purge tombstones older than a window.** Bounds growth. Risk: a device that stayed offline longer than the window still holds the live record. It is not re-uploaded by itself (the merge does not reconcile absent records), but it keeps showing a deleted item, and any later edit of it recreates it on the server. Safe only together with a rule that a device offline longer than the window re-pulls and drops local records the server no longer has.
3. **Hard delete at once, with a per-device "last synced" watermark.** Smallest retention, largest change (schema, RPC and client protocol).

**Recommendation.** Option 2, but only after the reconciliation rule (gap 4) exists and has tests; keep option 1 until then. The window length is **the owner's choice**: it should exceed the longest period a device is plausibly offline for this product. I am not proposing a number.

**Needed from the owner:** option, window length (if option 2), and whether retaining a deleted bookmark's position for the window is acceptable.

### Decision 1, decision-ready analysis (added 2026-12-08, from source; still Proposed)

Read from `apps/web/src/lib/offline/sync.ts`, `supabase/migrations/20261124000000_initial_schema.sql` and `20261125000000_offline_personal_sync.sql`. Recommendations are the author's.

**What the source shows that changes the options**

1. **Every sync downloads the owner's whole set, tombstones included.** The pull is a paged snapshot (`select * where user_id = …`, keyset by `id`), not a delta. So tombstones cost egress on every sync, which is the real Free-tier argument for purging (ADR-012: 5 GB egress, 500 MB database), and a returning device always receives a complete picture of what the server holds.
2. **That makes reconciliation (gap 4) small, and it is the prerequisite for any purge.** After a complete pull, a local record that is absent from the snapshot is one the server does not have. Today the merge only adds or updates and never removes (`mergeRemoteSnapshot`), so such a record stays on the device. Proposed rule: after a complete pull, drop local bookmarks and notes that are absent from the snapshot **and have no queued operation**, checked in the same IndexedDB transaction as the drop (the pattern of `clearOwnerOfflineDataIfNoPending`), so an edit saved a moment earlier cannot be lost. Reading progress is one row per user and never a tombstone, so it is out of scope. This also covers a record purged or deleted while a device was offline, with no extra protocol.
3. **Bookmarks have no server-time modification column.** `bookmarks` has `created_at` and the device-supplied `client_updated_at` only (notes and progress have a server `updated_at`). A purge window measured from the client timestamp would be wrong: a device that was offline for months and then syncs an old delete would produce a tombstone that is already past the window. Any purge needs a server-time `deleted_at` (or `updated_at`) on bookmarks first. This is a schema change, so it is not free.
4. **No scheduler exists in the repository** (no `pg_cron` usage). A purge can instead run **inside the sync RPCs for the calling owner** (delete that owner's own tombstones older than the window when they write), which needs no job and no new privilege. Cost: a user who never syncs again keeps their tombstones, which is a small, bounded amount. Using `pg_cron` on the Free plan is an assumption not checked here.
5. **Size is not measured.** I have no hosted row counts. Before choosing a window, count them on the hosted project (read-only): `select count(*) filter (where is_deleted), count(*) from public.bookmarks;` and the same for `user_notes`. Do not pick a window from a guess.

**Options, restated with the above**

| | Keep forever (today) | Purge after a window (owner-scoped, in the sync RPCs) | Hard delete at once with a per-device watermark |
|---|---|---|---|
| Growth and egress | Unbounded; every sync pays for all tombstones | Bounded by the window | Smallest |
| Deleted bookmark's position retained | Forever | For the window | Not retained |
| Needs reconciliation (gap 4) first | No | **Yes** | Yes, plus a device protocol |
| Schema change | None | `deleted_at` on bookmarks, an index, a purge statement | New table or columns and client protocol |
| Offline device returning after the window | Not affected | Handled by reconciliation: it drops the record on its next complete pull, unless it edited it meanwhile (then the edit recreates it, which is the user's latest intent) | Same |
| Size of change | None | Medium: migration, RPC change, client reconcile, tests | Large |

**Recommendation (unchanged, now with a path).** Keep forever until reconciliation exists. Then adopt the window option as three small PRs, in this order: (1) client reconciliation with the same-transaction rule and tests; (2) migration adding the server-time deletion column on bookmarks; (3) owner-scoped purge in the sync RPCs, with pgTAP tests (purges only the caller's tombstones, only past the window, never a live row). The window length is **the owner's choice**; it must comfortably exceed the longest plausible offline period for this product, and the hosted counts above should inform it. I am not proposing a number.

**Needed from the owner (unchanged):** option, window length if purging, and whether retaining a deleted bookmark's position for the window is acceptable. One new, smaller question: is it acceptable that the reconciliation rule (1) ships on its own, ahead of any purge? It changes behavior for a device whose server record is gone (it now disappears locally), which is correct but visible.

**Not verified:** real-device behavior; hosted row counts and egress; whether `pg_cron` is usable on the Free plan; any legal or regulatory retention or erasure requirement (assumption only, not a compliance claim).

### Decision recorded: tombstone retention (2026-12-08)

Recorded from the product owner's answers given in chat on 2026-12-08:

1. **Option 3: hard delete at once.** A deleted bookmark or note is removed from the server instead of being kept as a tombstone.
2. The follow-up question "if purging, how long?" was answered **90 days**. That window belongs to option 2 (purge after a window), which was not chosen, so it is **not recorded as a decision**. The owner **confirmed in chat on 2026-12-08 that hard delete was meant**, not a 90-day purge; the 90-day figure does not apply.

What this changes, and what it does not decide (author's analysis, from the source; not decisions):

- **The per-device watermark in the option text is probably unnecessary.** The pull is a full snapshot and reconciliation (#159) already drops local records the server no longer holds, so a returning device learns of a removal from the snapshot. That was not true when the option was written.
- **The real risk is resurrection.** Tombstones are what stop an older queued write from recreating a deleted record. Without one, a second device that was offline with an older pending upsert of the same record will recreate it on its next sync, and the delete is lost. The same applies to a replayed older upsert. A safe hard delete needs an explicit rule for this (for example a short-lived tombstone, or refusing writes older than a per-user compaction point, or accepting resurrection). **That rule is not decided and needs a design note and owner review before any code.**
- **Privacy gain:** a deleted bookmark's position is no longer retained on the server.
- **Cost gain:** tombstones stop growing and stop being downloaded on every sync.
- Reconciliation (#159) is already merged and is the prerequisite either way.

Status: direction decided; implementation is **not authorised** until the resurrection rule is decided (ADR-004). Hosted tombstone counts are still worth taking, to size the one-off cleanup of existing tombstones.

## Decision 2: Trust in the client clock

**Why it matters.** Because the device supplies the timestamp, a device whose clock is far ahead writes a record that wins every comparison until a correct-clock edit exceeds it, so the user's later edits from other devices silently lose. Impact is limited to that user's own data (every RPC requires `auth.uid()` to equal the owner); it is a correctness problem, not a cross-user one.

**Options**
1. **Accept and document (today).**
2. **Clamp on the server:** the RPC stores `least(client_updated_at, now() + tolerance)`, still ordering by client time. Small SQL change plus a pgTAP test; the client already stores the returned row.
3. **Server-assigned versions** (server time or a counter, with compare-and-set on a base version). Strongest, but offline edits would then be ordered by arrival, not by when the user made them, which changes the product behavior and needs a protocol change.

**Recommendation.** Option 2. The tolerance is **the owner's choice** (it trades rejecting a skewed-but-honest clock against how long a bad clock can hold a record).

**Needed from the owner:** option and tolerance.

### Decision recorded: clock trust (2026-12-08)

Recorded from the product owner's answers given in chat on 2026-12-08:

1. **Option 2: clamp on the server (the recommendation).**
2. **Tolerance: 5 minutes.** A client timestamp more than 5 minutes ahead of server time is stored at server time plus 5 minutes. Timestamps within the tolerance, and all past timestamps, are stored exactly as sent, so ordering still follows client edit time and offline edits keep their order.

Implementation (migration `20261208000000_clamp_future_client_timestamps.sql`):

- It is a `BEFORE INSERT OR UPDATE` trigger on `bookmarks`, `user_notes` and `reading_progress`, not a change inside the three sync RPCs, because authenticated users also hold direct INSERT/UPDATE on those tables (limited to their own rows by RLS) and a clamp inside the RPCs alone could be bypassed. The RPCs' conflict comparison sees the clamped value, and they return it, so the device stores what the server holds.
- The trade-off stays as accepted: a record written beyond the tolerance is stored at the cap, so an honest edit made within the next few minutes can still lose to it. A pgTAP test pins this.
- **Not done, and the owner's call:** rows that already hold a timestamp beyond the cap are not rewritten by the migration (the migration header has a read-only query to count them). Applying the migration to the hosted test project is the owner's step; it was not run from here and the hosted bootstrap SQL does not include it.
- **Observed, not changed:** because users can write the three tables directly, a direct write can also set an *older* timestamp over a newer record, bypassing the RPCs' compare-and-set. This follows from the grants and was not tested; it affects only the writing user's own data and is not covered by this decision.
- Six existing pgTAP assertions used far-future literals (2098 and 2099) to mean "newer" and "older"; both became the same capped value, so ordering fell to the tie-break. The fixtures were re-expressed inside the tolerance (now plus 2 minutes and now plus 1 minute); the assertions are unchanged.

## Decision 3: Pending changes on sign-out and account deletion (F1)

**Why it matters.** On a shared device the previous user's notes (plain text) stay readable in IndexedDB after sign-out. Clearing on sign-out would discard unsynced offline edits.

**Options for sign-out**
1. **Keep local data (today).** Edits survive; F1 stays open.
2. **Clear only when safe.** If the outbox is empty, clear that owner's local data on sign-out. If changes are pending, tell the user how many and offer: sync now, sign out and keep them on this device, or sign out and discard them.
3. **Always clear.** Strongest privacy; offline edits that never synced are lost, and signing out while offline would have to block or discard.

**Account deletion on other devices.** Today only the deleting device is cleaned. Whether another device with pending changes should keep, discard or ask is open; it also depends on how that device behaves once its session is invalid (not verified; a manual check is in phase 4).

**Recommendation.** Option 2 for sign-out, implemented client-side before the sign-out form submits (as `DeleteAccountForm` does for deletion). For other devices after deletion, do nothing special until the invalid-session behavior is verified, because a revoked session and a deleted account cannot yet be told apart safely.

**Needed from the owner:** option, and the wording the user should see when changes are pending.

### Decision recorded: sign-out (2026-12-08)

Recorded from the product owner's answers given in chat on 2026-12-08 to two questions, both taking the recommended option:

1. **Sign-out clears local data when safe (option 2).** If the outbox for that owner is empty, sign-out clears that owner's local personal data on the device (bookmarks, notes, reading progress and the outbox). If changes are pending, the user is told how many and offered: sync now, sign out and keep them on this device, or sign out and discard them.
2. **Signing out offline with changes pending: keep on device and tell the user.** Sign-out proceeds, the pending changes stay on the device, and the user is told they will sync the next time that account signs in online. Nothing is lost.

Scope and what is still open:

- The warning and confirmation wording is **not yet decided**; the implementing PR proposes strings for the owner's review.
- Whether "discard" is also offered while offline is not stated in the answers. The default offline outcome is keep-and-tell; the implementing PR should show the owner the exact offline prompt.
- Reader preferences and announcement dismissals live in `localStorage`, are not owner data, and are not cleared by this decision.
- Public content cached by the service worker is not personal data and is unaffected.
- The account-deletion part of decision 3 (another device's pending changes after the account is deleted) is **not decided** and still depends on the phase 4 manual check (section 6 of `docs/development/offline-manual-verification.md`).
- Implementation is client-side, before the sign-out form submits (as `DeleteAccountForm` does for deletion), with tests. F1 in `docs/SECURITY_ACCESS_CONTROL.md` is updated from the verified result.

#### Implementation note: offline sign-out (found while implementing, owner review needed)

The second answer (offline with changes pending: sign out, keep, tell the user) **could not be implemented as stated.** Ending the session is a request to the server, so it cannot complete offline. This was observed in a real browser against the local stack: pressing Sign out offline shows the app's offline error page and the user stays signed in (auth cookie still present, local data untouched). This is not new; sign-out has never worked offline.

What was implemented instead, as the safe default: offline, the user is told that signing out needs a connection and that any waiting changes are safe on the device; nothing is cleared and no sign-out is attempted. This is effectively the "block until online" option from the question, chosen because the alternative does not exist, not because the owner preferred it.

The only way to make an offline sign-out real is a **local-only sign-out** (end the session in this browser without revoking it on the server). That leaves the refresh token valid on the server, which is a security trade-off and a separate decision for the owner; it was not made here.

### Decision recorded: account deletion on other devices (2026-12-08)

Recorded from the product owner's answer on 2026-12-08, taking the recommended option: **do nothing special for other devices after an account is deleted until the invalid-session behaviour is verified** (phase 4, section 6 of `docs/development/offline-manual-verification.md`). A revoked session and a deleted account cannot yet be told apart safely, so a device with pending changes keeps them for now. Revisit after the manual check has been run.

## Decision 4: Which conflicts need user intervention

**Why it matters.** Last-writer-wins is silent. For bookmarks and progress that is usually harmless. For notes, two devices that edit the same note offline lose one version without any sign.

**Options**
1. **Last-writer-wins everywhere (today).**
2. **Last-writer-wins for bookmarks and progress; keep both for notes** when a note was changed on two devices since they last synced (for example by saving the losing text as a separate conflict copy). Needs the client to record the server version it last saw and the RPC to accept it as the expected base (schema and protocol change), so it needs its own design before any code.
3. **Ask the user for every conflict.** Most control, most interruption.

**Separate question: a permanently rejected operation.** Options: leave it blocking and show an error (today); or recognise errors that can never succeed, move that operation to a visible "not saved" list, and let the rest continue (never silently dropped).

**Recommendation.** Option 2 for the conflict rule and quarantine, not drop, for rejected operations. Both need a design note and tests first.

**Needed from the owner:** option, and whether a user may ever lose a note edit without being told.

### Decision recorded: conflicts and rejected operations (2026-12-08)

Recorded from the product owner's answers given in chat on 2026-12-08, both taking the recommended option:

1. **Conflicts: option 2.** Last writer wins for bookmarks and reading progress. For notes changed on two devices since they last synced, **both versions are kept** (the losing text is saved as a separate conflict copy).
2. **A permanently rejected operation is quarantined, not dropped.** An operation that can never succeed moves to a visible "not saved" list and the rest of the queue continues; nothing is silently discarded.

What this does not decide:

- **Both need a design note and tests before any code.** The conflict rule needs the client to record the server version it last saw and the RPC to accept it as the expected base (a schema and protocol change); the quarantine needs a rule for which errors can never succeed.
- Not decided: the wording and placement of the conflict copy and the "not saved" list, and how a user resolves or clears either.
- The answers imply a user should not lose a note edit without being told. That is the author's reading of "keep both copies", not an explicit statement; the owner should confirm it.

Status: direction decided; implementation is **not authorised** until the design note is accepted (ADR-004). Until then behaviour is unchanged (last writer wins; one rejected operation blocks the queue, pinned by `sync-timestamp-edge-cases.test.ts`).

## Consequences

- Until decided, behavior is unchanged and `OFFLINE_AND_SYNC.md` keeps these items as undecided.
- Each accepted decision becomes a small PR with tests; decisions 1 and 4 depend on the reconciliation work (gap 4) and a base-version design respectively.
- This proposal supersedes no accepted ADR. If decision 1 is accepted with a purge window, ADR-012's operating model gains an explicit retention rule, which should be cross-referenced then.

## Evidence

Source read on 2026-12-08: `supabase/migrations/20261125000001_personal_sync_functions.sql`, `apps/web/src/lib/offline/{repository,sync}.ts`, `apps/web/src/app/actions/{auth,account,personal-data}.ts`, `apps/web/src/components/account/DeleteAccountForm.tsx`, `apps/web/src/app/account/export/route.ts`. Mechanical fixes already merged: #148 (paging), #149 (per-owner lock), #150 (batching and backoff).
