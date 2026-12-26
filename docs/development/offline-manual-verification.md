# Offline and sync manual verification checklist (issue #11, phase 4)

Status: **not run.** This is a script for checks that automation cannot do: real network loss, a normal browser profile,
storage limits, other browsers and devices, and two-device behavior. The Chromium suite (`bun run test:e2e:offline`) and
the unit tests are described in `docs/OFFLINE_AND_SYNC.md`; they use a simulated offline switch and do not replace this.
Record results in section 9. Expected results below come from reading the code and are **expectations, not observed
results**; where the code does not say, the step says "record what happens".

## Rules

- Use only the local Supabase stack and its synthetic seed users (`docker-local-development.md`). Never use the production
  site or hosted project, real learner data, or real mailboxes.
- Do not write passwords, tokens or keys into this file, issues, PRs or logs. The local seed passwords are documented
  public test values; do not reuse them anywhere else.
- Some steps change local data. Run `bun run db:reset` to start clean; it destroys local database content only.

## 1. Set up the build under test

Feature flags (in code) and the Supabase URL (environment) are compiled into the build, so change them first, then rebuild.

1. `bun run supabase:start`, then `bun run supabase:status` for the local API URL and publishable key.
2. In `apps/web/.env.local` (ignored by Git) set the local values from `docker-local-development.md`. Then, **temporarily and without committing**, set
   `offline`, `bookmarks`, `notes`, `readingProgress` and `authEmailPassword` to `true` in `featureConfig`
   (`apps/web/src/lib/features/features.ts`), or run the build with `NEXT_PUBLIC_TEST_FEATURES=offline,bookmarks,notes,readingProgress,authEmailPassword`
   together with `PLAYWRIGHT_NEXT_DIST_DIR=.next-manual`.
3. `bun run db:reset` to load the seed users (A: 3 bookmarks, 1 note, progress; B: 1 bookmark).
4. In `apps/web`: `bun run build`, then `bun run start`. Use a production build: the service worker caches build assets,
   and the development server serves different ones. Open `http://localhost:3000` (use `localhost`, not a LAN address).
5. Use a **normal profile with your usual extensions** for most steps (that is what readers have), and a second, clean
   profile where a step says so.

Service workers need a secure context. `localhost` qualifies; a phone reaching your PC at `http://<LAN address>` does
**not**, so the worker would never register. Phone and tablet checks need an HTTPS origin running a build with these
flags and a Supabase project it may use. Which origin that is, is the owner's call; record it in section 9.

## 2. Real network loss (not the DevTools switch)

Turn the network off for real: disable Wi-Fi or the adapter, or use airplane mode. Do not rely on the DevTools "Offline"
checkbox; it is what the automated suite already does.

| ID | Steps | Expected |
|---|---|---|
| N1 | Online: open `/`, `/quran`, `/surah/2`. Wait until DevTools, Application, Service Workers shows an activated worker. Turn the network off. Reload `/surah/2` and `/quran`. | Both render from cache. |
| N2 | Offline: open `/surah/3`, which you never visited. | The page "You’re offline right now." with a "Try again" link, not a broken reader. |
| N3 | Offline: open `/account` and `/sign-in`. | The same offline page; nothing private is shown. |
| N4 | Turn the network on and follow "Try again". | The home page loads normally. |
| N5 | Online: open `/surah/2` after N1 and compare with a hard reload. | Record whether a page cached earlier shows stale content. (Known: cached reader data is never revalidated; see section 4 of `OFFLINE_AND_SYNC.md`.) |

## 3. Cache Storage in a normal browser profile

DevTools, Application, Cache Storage.

| ID | Steps | Expected |
|---|---|---|
| C1 | After N1, list the caches. | Only `qiraathub-public-<release version>` among the app's caches. |
| C2 | Inspect its entries. | Only `/offline.html`, icons, `/manifest.webmanifest`, `/quran`, `/surah/<n>` pages you read, `/_next/static/` assets and `/quran-data/` files. |
| C3 | Sign in as A, visit `/account`, `/sign-in`, trigger `/account/export` and `/api/offline-availability`, then list the entries again. | None of `/account`, `/sign-in`, `/account/export`, `/api/…`, `/auth/…` appears. |
| C4 | Read as many surahs as you reasonably can. Whether this reaches the 256-entry cap is not measured; if the count gets there, check it. | The entry count never exceeds 256; older entries are dropped. |
| C5 | Note any other caches on the origin from other tools. | The app does not delete caches it does not own, apart from obsolete `qiraathub-*` or `muslim-ayat-*` ones. |

## 4. Personal-data synchronization with real network loss

Sign in as seed user A (`seed-a@example.test`) on a surah page. Status text appears under the ayah actions.

| ID | Steps | Expected |
|---|---|---|
| S1 | Online: add a bookmark, a note, and set progress. | "Saved and synced to your account." Rows exist on the server (Studio, or sign in on a second profile). |
| S2 | Network off: add a bookmark and a note, reload the page. | "Saved locally. Changes will sync when your account is online." Items still show after reload. |
| S3 | Network on (no reload). | "Syncing your changes…", then "Saved and synced to your account." Rows now exist on the server, once each. |
| S4 | Online but Supabase stopped (`bun run supabase:stop`): save a change. | "Saved locally…" (not "synced"). |
| S5 | Start Supabase again (`bun run supabase:start`) and wait without reloading. | The change syncs by itself after a delay. Expected delays after consecutive failures: about 2 s, 4 s, 8 s and so on, capped at 5 minutes. **Record how long it took.** |
| S6 | Open the same account in two tabs. Save a change in one. | No duplicate rows on the server; both tabs end consistent. In DevTools Console, `await navigator.locks.query()` while syncing may list a `personal-sync:<owner id>` lock. |
| S7 | Offline in two separate browser profiles (A in each): edit the same note differently in each, then reconnect one profile, then the other. | Record which text survives and whether either profile showed any sign of the other edit. Input for ADR-019, decision 4. |
| S8 (optional) | Offline: bookmark 60 different ayahs, then reconnect. | All 60 sync; server row count matches. (Unit tests cover 120 operations; this checks it end to end.) |

A remote snapshot over 1,000 rows is covered by `sync-paging.test.ts`; it is not a manual step because no tested seed
script exists to create that volume.

## 5. Sign-out and shared device (F1, ADR-019 decision 3)

| ID | Steps | Expected |
|---|---|---|
| F1 | As A, add a bookmark and a note and let them sync, then sign out from `/account`. In DevTools, Application, IndexedDB, `qiraathub-offline-v1`, look at `bookmarks`, `notes` and `outbox`. | Nothing was waiting, so A's records are gone (ADR-019). Record what is visible. |
| F1b | As A, make a change while Supabase is stopped (it stays queued), then press Sign out. | A prompt says "1 change hasn’t been saved to your account" with sync now, keep, discard (with a second confirmation) and Cancel. Try each; after "keep", the record and queued change remain in IndexedDB. |
| F2 | Sign in as B on the same profile. | B sees only B's items; none of A's. |
| F3 | As A, make a change that stays queued, choose "Sign out and keep it on this device", then sign in as A again online. | The queued change syncs under A. |
| F3b | As A with a queued change, go offline (network really off) and press Sign out. | "You’re offline, so you can’t sign out right now." You stay signed in and nothing is cleared. Sign-out cannot complete offline. |
| F4 | Create a throwaway synthetic user (not a seed user) and delete it through the app on this device. | That device's local copy is cleared and the sign-in page shows the notice. Check IndexedDB. |

## 6. Account deleted on another device (ADR-019 decision 3)

Needs two profiles signed in as the same synthetic user (create a throwaway user rather than using the seed users).

1. Profile 2 goes offline and saves a change (it stays queued).
2. Profile 1 deletes the account through the app.
3. Profile 2 goes online. **Record:** the status text, any console errors, whether the queued change and local records
   remain, and whether anything retries indefinitely. The code does not define this; it is the open question.

## 7. Storage limits and eviction

The app never requests persistent storage (no `navigator.storage.persist` call), so the browser may evict its data under
pressure. Real eviction is hard to trigger on purpose; use these approximations and record what you see.

| ID | Steps | Expected |
|---|---|---|
| E1 | With the worker active, DevTools, Application, Storage, "Clear site data". Go offline and reload `/surah/2`. | The offline page ("You're offline right now."), served by the worker even though its cache was cleared. If the worker itself was also removed, the browser's own offline error page. A first visit with no worker cannot be served by anything; this is a documented limit. |
| E2 | Online after E1, reload. | The worker reinstalls and caches again. |
| E3 | If your browser offers "Simulate custom storage quota" (Chrome, Application, Storage), set a very small quota and save notes while signed in. | The reader shows "Could not save this change locally. Check browser storage availability and try again." Public reading still works. Record what you see. |
| E4 | Block site data for the origin in browser settings, reload, and read a surah. | Public reading works. Record what the personal actions show (per the code, the "Could not save…" message). |

## 8. Browser and device matrix

The repository has no supported-browser policy (no `browserslist` and no written list). The table lists **candidates**
to test; which of them the product supports is the owner's decision. Run N1 to N4, C1 to C3, S1 to S3 and F1 on each,
and S6 where the browser has the Web Locks API (otherwise the one-tab fallback runs, which does not prevent cross-tab
duplicate runs; record it).

| Candidate | N | C | S | F1 | Notes |
|---|---|---|---|---|---|
| Chrome, desktop | | | | | |
| Edge, desktop | | | | | |
| Firefox, desktop | | | | | |
| Safari, macOS | | | | | |
| Safari, iOS | | | | | HTTPS origin needed |
| Chrome, Android | | | | | HTTPS origin needed |

## 8b. Install and update (#79)

Needs an HTTPS origin on the device. The automated tests only check that the manifest is complete and its icons load (`e2e-offline`); nothing automated installs the app or exercises a waiting worker.

| ID | Do | Expect |
|---|---|---|
| I1 | In a browser that offers it, install the app (address-bar install, "Add to Home Screen" or "Add to Dock"). Open it from the icon. | It opens standalone at `/`, with the app name, theme colour and icon (check the maskable icon is not cropped badly on Android). |
| I2 | In the installed app, read a surah online, switch the device to airplane mode, reopen the app and open that surah. | The surah shows. A surah never opened shows the offline page, not a blank screen. |
| I3 | Deploy (or serve) a new build with a changed `public/sw.js`, then open the installed app. The worker calls `skipWaiting`, so there is no "waiting" state. | The new worker takes over on the next load; old `qiraathub-*` caches are removed and the new one fills; reading still works throughout. Record any page that stayed stale. |
| I4 | Uninstall the app, then open the site in the browser tab. | The site works as before; record whether the cached pages remain. |

## 9. Results

Record each run here, then link it from #11. Mark anything not run as "not run".

| Date | Check IDs | Browser, version, OS | Origin | Result and notes | Run by |
|---|---|---|---|---|---|
| | | | | | |

When results are in, update the "Still not covered by any automated test" paragraph and the state-transition matrix in
`docs/OFFLINE_AND_SYNC.md` to say which items are now verified, by what, and when. Findings that need a fix become issues
linked to #11; findings about retention, sign-out, deletion or conflicts feed ADR-019.
