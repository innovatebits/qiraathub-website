# Offline reading and personal-data synchronization: verified behavior (issue #11)

Status: **re-audited 2026-12-30 against main `0a0ac64` for issues #11 and #79** (inventory first written 2026-12-08;
sync phases 2-4, ADR-019 and ADR-029 since). Section 6 records the PWA install/update lifecycle and platform matrix. Section 5 lists what the Chromium end-to-end suite (`bun run test:e2e:offline`) checks. Offline is
simulated with the browser context's offline switch in Chromium only; real network loss, other browsers and storage
eviction are not validated. Gaps and undecided policy are listed explicitly at the end.
Companion documents: `docs/architecture.md` (summary), `docs/SECURITY_ACCESS_CONTROL.md` (F1, F2),
`docs/CAPABILITY_MATRIX.md` (offline is still "Needs validation").

Two separate systems, by design (ADR-001, ADR-002): the **public-content cache** (service worker, no sign-in, no Supabase)
and **personal-data sync** (IndexedDB plus an outbox, signed-in owner only).

## 1. Public content: service-worker cache matrix

Source: `apps/web/public/sw.js`, `PwaRegistrar.tsx`, `api/offline-availability/route.ts`, `next.config.ts`.

Registration: the layout passes `offline` to `PwaRegistrar`. If the flag is off and no
`/sw.js` worker exists, nothing is registered. If it is on, the page asks `/api/offline-availability` (no-store); the
worker is registered as `/sw.js?offline=true` only when that answers `available: true` (flag plus rights check),
otherwise as `?offline=false`.

| Resource class | Offline on | Offline off or unavailable |
|---|---|---|
| Precache (`/offline.html`, `/icons/icon.svg`, `/manifest.webmanifest`, `/quran`, `/surah/1`) | Cached at install, best-effort per URL (2026-12-30: was atomic `cache.addAll`, so one failed fetch failed the whole install) | Not cached |
| Public reader pages (navigation to `/quran`, `/surah/<n>`) | Network first. A response is cached only if it is OK, has header `X-Qiraathub-Cache: public`, no `private`/`no-store` and no `Set-Cookie`. On network failure: cached copy, else `/offline.html` | Not intercepted |
| Other navigations (account, sign-in, anything not a public reader path) | Network only. On failure: `/offline.html`. **Never cached** | Not intercepted |
| Static assets (`/_next/static/`, `/quran-data/`, `/icons/`, `/manifest.webmanifest`) | Cache first. Stored if OK, not `private`/`no-store`, no `Set-Cookie`. **Not revalidated once cached** | Not intercepted |
| Public reader data (non-navigation GETs on reader paths) | Cache first, same header rule as reader pages | Not intercepted |
| All other same-origin GETs (`/api/*`, `/account/export`, `/auth/*` and so on) | Not intercepted, so the browser's normal HTTP caching applies (the export sends `no-store, private`) | Not intercepted |
| Non-GET requests and cross-origin requests (Supabase, audio CDN, analytics) | Not intercepted; **never stored by the worker** | Not intercepted |

Cache lifecycle:

- One cache, `qiraathub-public-<release version>` (the version PwaRegistrar passes as `?v=` to `sw.js`, from `lib/platform/version.ts`; each release starts a fresh cache and activation deletes the previous one), capped at 256 entries; when exceeded the oldest entries by insertion order are deleted.
- On `activate` every other cache starting `qiraathub-` or `muslim-ayat-` is deleted, and, when offline is off, the current
  cache as well. The worker calls `skipWaiting` and `clients.claim`.
- Storage or cache failures fall back to a plain network fetch (unit-tested), so online reading is not broken.
- Versioning is by cache name only: changing public content or assets without bumping `CACHE_NAME` leaves cache-first
  entries in place until eviction. (A hashed `/_next/static/` URL changes on deploy; reader data does not.)
- Audio is cross-origin and therefore never cached by the worker.

## 2. Personal data: IndexedDB model

Source: `apps/web/src/lib/offline/repository.ts`, `sync.ts`, `components/quran/PersonalAyahControls.tsx`.

- Database `qiraathub-offline-v1`, version 2. Stores: `bookmarks`, `notes`, `progress`, `outbox`. Records carry the
  `ownerId` and are read through an owner index; progress is keyed by owner. The old `publicQuran` store is deleted on
  upgrade, so **the database holds personal records only, not public Surah content**.
- Records contain ids, positions, note text and timestamps. The module stores no passwords, OTPs or tokens.
- The outbox is coalesced per record: a new edit replaces any queued operation for the same record and owner.
- Guests: no IndexedDB personal records are loaded or written (status "local-only"). Reader preferences are stored in
  `localStorage` (`ReaderPreferences`), and announcement dismissals in `localStorage`; neither is owner-partitioned.
- The `offline` flag controls only the service worker. Personal capabilities follow their own flags
  (bookmarks, notes, reading progress); the personal-data path does not depend on `offline`.

## 3. Account and sync state-transition matrix

| Transition | Behavior in the code | Tested by |
|---|---|---|
| Signed-in, online, load | Read the owner's local records, then sync | the sync run itself: `sync.test.ts`; the component that triggers it (`PersonalAyahControls`) has no unit test |
| Signed-in, offline | Load local records, status "pending"; edits go to IndexedDB plus the outbox | storage and outbox: `repository.test.ts`, `sync.test.ts` ("leaves edits queued offline"); status handling is component logic, not unit-tested |
| Browser `online` event | Sync the active owner | not unit-tested |
| Sync run | Verify the session user with `auth.getUser()` and compare to the owner; replay outbox oldest first (time, then operation ID); acknowledge each operation after the RPC succeeds; then pull remote rows and merge | `sync.test.ts`, `account-isolation.test.ts` |
| Failure part-way | Operations already acknowledged stay acknowledged; the failing operation and later ones remain queued | `account-isolation.test.ts` |
| Replay of an already-synced queue | Idempotent | `account-isolation.test.ts` |
| Session expired, revoked or refresh fails | Sync does not send; operations stay queued | `account-isolation.test.ts`; local rehearsal (manual) |
| Sign-out (account page) | Online, nothing queued: the owner's local records and outbox are cleared in one transaction, then the session ends. Online with changes queued: the user chooses sync then sign out, keep on the device, or discard (after a second confirmation). Offline: **sign-out cannot complete** (it is a server request; observed in a browser: the offline error page appears and the user stays signed in), so the user is told it needs a connection, their changes are safe on the device, and nothing is cleared. Without JavaScript the form still signs out and leaves local data. A failure to clear never blocks sign-out. Other ways a session ends (expiry, revocation, another tab or device) do not clear (F1) | `sign-out-flow.test.ts`, `sign-out-clear.test.ts` (including the atomic clear and a save racing it), `e2e-account/sign-out.spec.ts` (7 tests, local Supabase) |
| User B signs in after A on the same browser | B loads only B's partition and syncs only B's outbox. A's queue is not replayed as B | `account-isolation.test.ts`; local rehearsal (manual) |
| A signs back in | A's queue syncs under A | local rehearsal (manual) |
| Account deletion | Server deletion, then `clearOwnerOfflineData(ownerId)` (errors are swallowed), then redirect | `repository.test.ts`; `e2e-account` (server side) |
| Remote deletion | Arrives as a tombstone row (the pull selects all rows, including soft-deleted ones); the merge applies it when newer | no test targets this case |
| Conflict between local and remote | The client-recorded timestamp decides (`compareRecordVersions`); ties are broken by operation ID | `sync.test.ts`; pgTAP for the server RPCs (older versus newer) |
| Feature flag off (offline) | Worker does not cache and clears its cache; the online reader still works | `service-worker.test.ts`, `offline-availability/route.test.ts` |

"Local rehearsal (manual)" means the manual run recorded in `docs/development/hosted-supabase-verification.md`; it is not
automated. Test names above were read, not re-run for this document.

## 4. Known gaps and undecided policy (not remediated here)

Confirmed in the code on 2026-12-08:

1. ~~The remote pull read bookmarks and notes with `.limit(1000)` and no paging.~~ **Fixed (phase 2).** The pull now pages
   by `id` (keyset, 500 rows per request) until the server returns an empty page, so a server-side row cap below the page
   size cannot be mistaken for the end. Any page error, or exceeding 200 pages, throws, so a partial snapshot is never
   merged. Tested in `sync-paging.test.ts` (2,350 rows, exact multiples, row cap, owner isolation, mid-pull failure,
   ignored cursor). Reading progress is a single row and is not paged.
2. ~~No lock or multi-tab guard around a sync run.~~ **Fixed (phase 2).** Runs are serialized per owner
   (`sync-lock.ts`): the Web Locks API lock `personal-sync:<ownerId>` gives exclusion across tabs of one browser profile.
   A run that finds the lock held waits its turn instead of being skipped, so an edit saved during an earlier run is
   still sent by the next one, which usually finds nothing left to send. Different owners never block each other, and a
   failed run releases the lock. Where `navigator.locks` is missing, an in-memory queue serializes runs within one tab
   only; **cross-tab exclusion is not provided in that case** (unit-tested with a fake lock manager and the fallback; not
   yet tested with two real browser tabs).
   **Retry backoff: fixed (phase 2).** After a failed run, further runs for that owner return `backoff` without touching
   the network until a delay has passed: 2 s, doubling per consecutive failure, capped at 5 minutes, spread by +/-20%
   (`sync-backoff.ts`). The gate is checked inside the lock, so a run queued behind a failing one does not retry at
   once. State is in memory per tab and resets on reload; the `online` event clears it, and a success resets it. The
   reader schedules one retry when the delay ends (`PersonalAyahControls`; the component itself has no unit test). The
   delays are engineering defaults, not product policy, and are assumptions until reviewed. Every failure is treated
   alike, so a permanently rejected operation, which blocks the queue behind it (replay stops at the first failure),
   costs one request per 5 minutes; deciding what to do with such operations is a phase 3 conflict-policy question.
   The reader also no longer shows "synced" when a run was `offline`, `different-user` or `backoff`
   (`sync-status.ts`): only a completed run does.
3. ~~The outbox is read in full per run, with no batch bound.~~ **Partly fixed (phase 2).** Replay runs in batches of
   50, oldest first, re-reading the outbox between batches (so an edit saved during a long replay joins the same run);
   a batch that acknowledges nothing ends the loop. **Not bounded at the storage layer:** each batch still reads the
   owner's whole outbox from IndexedDB and sorts it, because the only index is by owner (a bounded read needs an index
   by time, which is a schema version change not made here). The outbox is coalesced per record, so its size is bounded
   by the number of distinct records edited while offline.
4. ~~The merge only applies remote rows; a local record that is absent remotely is not reconciled.~~ **Fixed.** After
   every successful sync, once the complete paged snapshot has been merged, local bookmarks and notes that the snapshot
   does not contain are removed, **unless they have a queued change**. The check and the removal share one IndexedDB
   transaction (`reconcileOwnerRecordsAbsentFromRemote`), so an edit saved at the same moment survives. The signed-in
   user is verified again after the pull and nothing is removed if it no longer matches, because an expired session
   reads as zero rows with no error. Reading progress is not reconciled. Tests: `sync-reconcile.test.ts`. Today the
   server never removes rows (tombstones stay), so this only has an effect once a purge exists (ADR-019, decision 1)
   or when a row is removed by hand; it is the prerequisite for a purge. Not verified: behaviour on a real device.
5. F1: **partly remediated (ADR-019).** Signing out from the account page now clears this device's copy when nothing is queued, and otherwise asks (sync, keep, discard). Records still remain when the user keeps queued changes, when the session ends another way (expiry, revocation, another tab or device), and for other devices after account deletion. Sign-out offline is not possible and is reported honestly rather than attempted.
6. Cache-first entries are never revalidated (section 1).

Client side, confirmed: the local merge compares the client-recorded timestamp (`compareRecordVersions`), so a record
stamped with a far-future clock would win local comparisons until the server's reply replaces the local record. Server
side (read from `20261125000001_personal_sync_functions.sql`): the RPCs order writes by the client-supplied
`(client_updated_at, sync_operation_id)`. **Clock trust: decided and implemented (ADR-019, decision 2).** A trigger on
the three personal-data tables stores a client timestamp more than 5 minutes ahead of server time at server time plus 5
minutes; earlier timestamps are kept exactly, so ordering still follows client edit time (`20261208000000_clamp_future_client_timestamps.sql`,
`supabase/tests/sync-timestamp-clamp.test.sql`; the device stores the timestamp the server returns, tested in
`sync.test.ts`). A record written beyond the tolerance can still beat an honest edit made within the next few minutes
(accepted). Rows that already hold an out-of-range timestamp are not rewritten, and the migration is not yet applied to the
hosted test project (the owner's step). Tombstones are still kept forever; the direction (hard delete) is decided but not implemented (ADR-019, decision 1).
Invalid and skewed timestamps are pinned by `supabase/tests/sync-timestamp-edge-cases.test.sql` (a null timestamp is
refused by all three RPCs, a malformed one fails at the type boundary, `infinity` is clamped, `-infinity` is stored and
loses to any real timestamp, a device a day or two behind loses and is handed the stored winner) and by
`sync-timestamp-edge-cases.test.ts` (the operation schema refuses non-ISO-UTC timestamps; a corrupted queued timestamp
fails the run, sends nothing and stays queued, which blocks the queue until handled, ADR-019 decision 4; a slow clock
adopts the newer server record).
Retries after a lost response (the server committed, the device was never told) are covered by
`supabase/tests/sync-retry-idempotency.test.sql` (a replayed bookmark, note or progress operation changes nothing, creates no
second row and returns the stored record; a replayed older delete cannot undo a newer edit; at an equal timestamp the larger
operation id wins) and by `sync-lost-response.test.ts` (the device keeps the operation queued, resends the **same**
operation id, survives several lost responses in a row, and an edit made meanwhile replaces the queued operation and wins).
Not covered, so the idempotency-key lifetime question in ADR-019 stays open: how long the server must remember an operation
id (today it remembers only the last operation per record, so an old replay is simply older than the stored one). Also not
covered: a device clock far *ahead* between runs of the same edit, and real devices.

Decided in direction on 2026-12-08 but **not yet implementable** (ADR-004; see ADR-019): tombstones are to be hard-deleted at once, which first needs a rule for an older queued write recreating a deleted record; conflicting note edits keep both versions and a permanently rejected operation is quarantined, both needing a design note; account deletion on other devices waits for the phase 4 session check. Sign-out and clock trust are decided and implemented.

Still not covered by any automated test: refresh of a stale cached page when the connection returns (cache-first
entries are never revalidated, see above), real network loss, storage eviction, other browsers, and the
supported-browser matrix (a manual script for these is in
`docs/development/offline-manual-verification.md`, not yet run). A true first visit with no worker cannot be served offline by anything; the browser shows its
own error page, so it is a documented limit, not a testable behavior.

## 5. Browser test coverage (Chromium, `apps/web/e2e-offline`)

Runs against its own build with the offline flag on (`playwright.offline.config.ts`, port 3103); Supabase points at a
closed loopback port, so nothing leaves the machine. Each test uses a fresh browser context.

| Scenario (issue #11) | Test |
|---|---|
| 1 First visit online | The worker installs, takes control, and precaches only the public shell; the only cache is `qiraathub-public-<release version>` |
| 4 Repeat visit offline | A surah read online, the Quran index, and a precached page load while offline |
| 2 First visit offline (worker installed, page never read) | An unread surah shows `/offline.html`, not a broken reader |
| FR-01 Private data never cached | After visiting sign-in, account, an API route and the export, none is in any cache; offline `/account` shows the offline page |
| Reconnect | After the offline page, going online and following "Try again" returns to the home page |
| 7 Cache version change | Obsolete `qiraathub-*` caches are deleted when the worker re-activates; an unrelated cache is kept |
| 16 Supabase unavailable | Surahs read normally while the Supabase endpoint is unreachable, with no page errors |
| 15 Flag off | Covered by the default suite (`e2e/home.spec.ts`): no worker, no cache |

Two findings from writing these:

- Privacy depends on **two independent guards** in the worker: only reader paths are treated as public, and a response is
  stored only if it carries `X-Qiraathub-Cache: public`. Removing either alone does not leak `/account`; the privacy test
  fails only if both are removed (checked by temporarily editing the worker, then restoring it).
- The worker registers asynchronously after the page loads, so a test (or a very quick offline switch) before it controls
  the page gets no offline support. Tests wait for control and for the precache to exist.

## Reading history and learning plans (online-only, ADR-029)

The synced entity inventory is frozen by ADR-029: bookmarks, notes and reading
progress only, declared in `apps/web/src/lib/offline/sync-contract.ts` and pinned
by `sync-contract.test.ts` against the shared operation schema. Adding a synced
entity type requires the simplicity review ADR-029 defines.

`reading_days` (written through `record_reading()`) and `learning_plan_enrollments` are **not** part of the offline outbox. Reading activity is batched in the browser and sent while online; if a send fails it is dropped, and the guest reader and signed-in reading are never blocked by it. Enrolment changes are plain server actions. Both tables are removed with the account (`ON DELETE CASCADE`).

## 6. PWA installation, updates and platform matrix (issue #79, audited 2026-12-30)

Manifest (`apps/web/src/app/manifest.ts`): name/short name/description, stable `id`, `start_url`/`scope` `/`,
`display: standalone`, theme `#123d32` / background `#f7f6ef`, icons 192 + 512 PNG (`any`), 512 maskable, SVG.
Layout adds `appleWebApp` (capable, title) and an apple-touch icon. No screenshots or shortcuts (optional; not
claimed). Installability is covered by `e2e-offline/offline.spec.ts` ("manifest is complete enough to install and
its icons load", Chromium). There is **no custom install prompt**: installation uses the browser's own UI only,
so nothing intrusive can block reading.

Update lifecycle: the worker calls `skipWaiting` + `clients.claim`, so a new worker activates without waiting for
every tab to close, and the open page is **not** reloaded (reading position is kept). Cache name carries the
release version (`?v=` from `APP_VERSION`); activation deletes previous `qiraathub-*`/`muslim-ayat-*` caches and
leaves unrelated caches alone (unit + e2e tested). Known limit: the cache version only changes on a version
bump, so between releases same-name cache-first entries (fonts, icons, manifest) can be stale until eviction;
hashed `/_next/static/` assets, network-first reader pages and stale-while-revalidate content JSON are not
affected. A long-lived installed app now also checks for a worker update when it returns to the foreground
(throttled to hourly, `PwaRegistrar.tsx`, 2026-12-30), instead of relying only on navigation/daily checks.
A failed precache entry no longer fails installation (best-effort per URL, 2026-12-30); a missing
`/offline.html` degrades to a built-in minimal offline page, never to a blank navigation.

| Platform | Install | Offline behaviour | Evidence |
|---|---|---|---|
| Desktop Chromium (Chrome/Edge) | Browser install UI; standalone window | Full SW cache + IndexedDB sync as documented | Automated: Playwright Chromium (`test:e2e:offline`, 11 tests) + unit suites |
| Android Chrome | Browser install prompt / Add to Home screen; maskable icon | Same SW model; storage eviction under pressure is possible and untested | **Manual only** — `docs/development/offline-manual-verification.md`, not yet run on a real device |
| iOS/iPadOS Safari | No install prompt; Share → Add to Home Screen (apple-touch icon + `appleWebApp` metadata) | SW + Cache Storage supported with tighter storage limits/eviction; no background sync | **Manual only**, as above; do not promise prompt or background behaviour |
| Firefox / other | No Chromium install flow | SW supported; reader must not depend on install | Not tested; online reader is flag/SW-independent by design |
| No service-worker support / JS disabled | Not installable | Online reader works; no offline cache; sign-out form fallback leaves local data (F1) | Flag-off e2e (`e2e/home.spec.ts`); JS-disabled path documented, untested |

Criteria status (#79): manifest/icons/start/scope/display/theme validated (automated); install UX browser-native
and non-blocking (by construction); update activation keeps reading context (no reload; foreground update check
added); offline cold/repeat launch and reconnect tested in Chromium; cache migration + quota failure handled
(unit: quota put failure, precache failure, eviction cap; e2e: cache-clear recovery); private/rights-restricted
resources excluded (two independent guards, e2e + unit incl. the 2026-12-30 SWR private/no-store fix); offline
flag off leaves the online reader functional (e2e); guest reader independent of Supabase (e2e). **Remaining
manual/owner:** real install + update + eviction on Android Chrome and iOS Safari, recorded in the manual
checklist; supported-browser sign-off for #94. Nothing here claims tested behaviour on devices not yet run.

Criteria status (#11, unchecked items): cache refresh/version migration — handled as above with the
version-bump-only caveat; quota/eviction — handled without breaking online reading (unit), real eviction manual;
sign-out/switch/expiry/deletion — F1 partly remediated, remainder (keep-queued choice, expiry/revocation/other
tab or device, JS-disabled, other devices after deletion, offline sign-out impossible) stays with #11/#88 and is
a policy decision, not silently changed here; idempotent retries + conflict/tombstone determinism — covered by
pgTAP + unit suites named in section 4 (tombstone retention/compaction still undecided, ADR-019); flag-off —
tested, stored data not erased; no sensitive data in logs — no new logging added, sync payloads never cached.
