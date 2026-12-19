# Backup, restore and recovery runbook

**Issue:** [#75](https://github.com/innovatebits/qiraathub-website/issues/75) · **Release gate:** G12 in [RELEASE_CHECKLIST.md](RELEASE_CHECKLIST.md) (#74) · **Platform limits:** #103 (Supabase), #105 (Cloudflare)  
**Written against `main`:** 2026-12-13

> **Status: draft for owner review.** The recovery objectives below are **proposals, not approved targets**. One restore drill was run on the **local** stack with **synthetic** data (section 6). **No hosted project was backed up or restored, no Cloudflare rollback was rehearsed, and no SLA is claimed.** Owners are roles; the repository records no named people.

## 1. What needs a backup and what does not

| Asset                                                                    | Where it lives                                              | Reproducible from Git?                       | Needs a backup?                                         | Notes                                                                                                                     |
| ------------------------------------------------------------------------ | ----------------------------------------------------------- | -------------------------------------------- | ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Application source, migrations, tests, docs                              | GitHub repository                                           | Is the source of truth                       | Keep an independent clone or mirror (owner decision)    | A second copy guards against loss of the GitHub account or repository                                                     |
| Quran corpus and companion resources                                     | `packages/quran-data/src/data/`, source files and checksums | Yes                                          | No (Git is the copy)                                    | Recover from Git and re-run `validate:quran-data`; never treat a database backup as the canonical text (ADR-002, ADR-015) |
| Generated outputs (search index, Surah index, PWA icons)                 | Built by scripts                                            | Yes                                          | No                                                      | Regenerate from reviewed inputs                                                                                           |
| Account data (`profiles`, `bookmarks`, `user_notes`, `reading_progress`, `reading_days`, `learning_plan_enrollments`) | Supabase Postgres                                           | No                                           | **Yes**                                                 | The only user-owned, non-reproducible data                                                                                |
| Auth users and identities                                                | Supabase `auth` schema                                      | No                                           | **Yes**                                                 | Needed so restored rows keep their owners; contains password hashes, so treat the export as secret                        |
| `contact_reports`                                                        | Supabase Postgres                                           | No                                           | **Yes** (until the owner sets retention, see section 8) | Personal data if a reply email is given                                                                                   |
| Supabase Auth settings, email templates, redirect allow-list, SMTP       | Supabase dashboard                                          | Local templates only (`supabase/templates/`) | **Record by hand**                                      | Hosted settings are not in Git; keep a redacted settings record                                                           |
| Cloudflare Worker, build and flag values                                 | `apps/web/wrangler.jsonc`, build environment                | Config yes, flag values no                   | **Record by hand**                                      | Flag values must be in each release record                                                                                |
| Cloudflare DNS, domain, account access                                   | Cloudflare dashboard and registrar                          | No                                           | **Record by hand**                                      | Recovery of account access is separate from data recovery                                                                 |
| Secrets (Turnstile secret, contact salt, Supabase keys)                  | Worker secrets and dashboards                               | No                                           | Escrow with the owner, never in Git                     | Rotate after any suspected exposure                                                                                       |
| Rights and provenance evidence                                           | `docs/` and the rights register                             | Yes                                          | No                                                      |                                                                                                                           |

## 2. Proposed recovery objectives (not approved)

For owner review; the owner must approve them or set others (#75 acceptance). They assume the Supabase Free plan, where the provider documents that projects can be paused after about a week of low activity and that automatic daily backups are not included (as recorded on #74; **verify against the actual account**). Free-tier backups are therefore manual.

| Asset                | Proposed RPO (data you can lose)               | Proposed RTO (time to recover)                                  | Residual risk                                                               |
| -------------------- | ---------------------------------------------- | --------------------------------------------------------------- | --------------------------------------------------------------------------- |
| Source, corpus, docs | 0 (Git)                                        | Hours                                                           | Loss of the GitHub account without a mirror                                 |
| Account data         | One manual export interval, for example 7 days | 1 working day                                                   | Everything since the last export is lost; no point-in-time recovery on Free |
| Deployment (Worker)  | 0 (rebuild from Git)                           | Hours                                                           | Depends on Cloudflare account access                                        |
| Guest Quran reading  | Not applicable                                 | Unaffected by a Supabase outage by design (S2 in the checklist) | Needs verification on the deployed build                                    |

## 3. Manual export procedure (hosted, to be rehearsed)

Run from a trusted machine by a named maintainer, with credentials supplied at run time and never stored in the repository. **This has not been run against a hosted project.**

1. Export the schema state: the migrations in `supabase/migrations/` are the schema record; confirm the hosted project's applied migrations match (`supabase migration list` against the linked project).
2. Export data for the account tables and the auth tables (section 5 shows the local command; the hosted equivalent needs a connection string and the right role, and was not tested).
3. **Encrypt** the export immediately (for example with an `age` or GPG key whose private part is held separately), record its SHA-256, and store it in a location only named maintainers can read. Never commit it.
4. Delete the plain-text file. Record date, operator, size and checksum in the backup log (no content).
5. Keep a retention schedule approved by the owner (section 8); delete expired exports.

## 4. Restore sequence

1. **Declare the incident** and its trigger (section 7). Stop writes if corruption may be spreading (turn off the account flags and redeploy).
2. **Restore into an isolated environment first** (a new Supabase project or the local stack), never directly into production.
3. Apply the migrations, then load the data.
4. **Verify:** row counts and checksums against the export log; `bun run db:test` (RLS and grants); sign-in as a synthetic user; an isolation check that one user cannot read another's rows and that the anonymous key is refused.
5. Only then restore to production, or cut over, following owner approval; rotate any credential that may have been exposed.
6. Run the post-recovery smoke tests (S1 to S3, S5) and record the outcome.

## 5. Commands used in the local drill

The local database container is `supabase_db_qiraathub` (project id `qiraathub`). Synthetic seed users come from `supabase/seed.sql`.

```powershell
# Checksums per table (see section 6 for the query shape), before and after
docker exec -i supabase_db_qiraathub psql -U supabase_admin -d postgres -tA

# Data-only export of the account tables and the auth users and identities
docker exec supabase_db_qiraathub pg_dump -U supabase_admin -d postgres --data-only --disable-triggers -t 'public.*' -t auth.users -t auth.identities
```

Combine `-t` patterns as above. In the drill, `-n public` together with `-t auth.users` exported only the auth tables and silently left the account data out, so an export must always be checked for the tables it contains.

## 6. Drill record: 2026-12-13 (local, synthetic)

| Field               | Value                                                                                                                                                                                                                                        |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Environment         | Local Supabase stack, never connected to a hosted project                                                                                                                                                                                    |
| Data                | Synthetic seed users (`example.test` addresses) plus one extra marker bookmark; no real data                                                                                                                                                 |
| Operator            | Claude Code session at the owner's request; no named maintainer rehearsed it                                                                                                                                                                 |
| Method              | Per-table row count and MD5 of the ordered rows for `auth.users`, `auth.identities`, `profiles`, `bookmarks`, `user_notes`, `reading_progress`, `reading_days`, `learning_plan_enrollments`, `contact_reports` → data-only export → delete all rows → restore from the export → recompute |
| Result              | **Counts and checksums identical** for all 7 tables (2, 2, 2, 5, 1, 1, 0 rows)                                                                                                                                                               |
| Post-restore checks | `bun run db:test`: 9 files, 130 tests pass (RLS and grants unchanged). Seed user signed in with its password. As that user, the API returned only that user's 2 bookmark rows; the anonymous key was refused (401)                           |
| First attempt       | Failed: the export used `-n public` with `-t auth.users` and omitted the account tables, so only auth data came back and the checksums differed. Found by the checksum comparison; the corrected command is in section 5                     |
| Export size         | About 6.6 KB, deleted after the drill; it was not encrypted                                                                                                                                                                                  |

**What this does not show:** a hosted project backup or restore; encryption and key handling; restore into a fresh, separate project; Storage (the project uses none); behaviour at realistic data size; time to recover; recovery from a failed Worker deployment; or the guest reader during a real Supabase pause. G12 stays **not passed** until a named maintainer rehearses the hosted procedure and the owner approves the objectives.

## 7. Incident triggers, authority and escalation

| Trigger                                           | Decision authority (role) | First action                                                                                 |
| ------------------------------------------------- | ------------------------- | -------------------------------------------------------------------------------------------- |
| Accidental deletion or corruption of account data | Platform owner            | Stop writes, identify the last good export, restore to isolation                             |
| Bad migration                                     | Platform owner            | Do not re-run it; restore from export if data was lost; follow the migration's rollback note |
| Suspected credential exposure                     | Platform owner            | Rotate the credential, review access, restore only if data changed                           |
| Supabase project paused or unreachable            | Platform owner            | Unpause or restore per the provider's process; confirm the guest reader still works          |
| Failed Worker deployment                          | Release owner             | Redeploy the previous good commit; see the rollback section in the release checklist         |
| Loss of Cloudflare or GitHub account access       | Product owner             | Use the provider's account recovery with the registered contact                              |

Communication: the release checklist's known-limitations and announcement mechanisms apply; no incident communication plan is recorded yet.

## 8. Decisions and gaps for the owner

1. Approve or change the recovery objectives in section 2.
2. Name the backup operator and the holder of the encryption key, and where exports are stored.
3. Retention periods for exports and for `contact_reports` (privacy approval needed; none is proposed here).
4. Whether to keep an independent mirror of the repository.
5. Whether to rehearse on a free separate Supabase project, or accept the local drill plus a documented limitation (no paid project without approval).
6. Confirm the actual Supabase plan, pause behaviour and available backup features on the account.
7. Rehearse a Worker rollback (a gap shared with G16).

## 9. Scripted hosted backup and restore drill (Phase 2D, #75)

`scripts/backup-hosted-supabase.sh` (`bun run backup:hosted`) implements
section 3 as a script: `pg_dump` custom format from `DATABASE_URL`, GPG
AES-256 symmetric encryption with `BACKUP_PASSPHRASE`, SHA-256 sidecar,
plaintext deleted. Secrets come from the environment only. It has **not**
been run against the hosted project yet; first run is an owner action, and
the migration-history baseline (docs/DEPLOYMENT.md) should land first so
`supabase migration list` agreement can be recorded with the backup.

Schedule options on the free tier (owner picks; none is live until set up):

- Manual weekly run by the named operator (simplest; RPO = 7 days).
- Cron on the owner's machine / a small always-on host running the script
  and copying the encrypted file to owner storage.
- GitHub Actions scheduled workflow is **not** recommended: it would put
  the database connection string and backup passphrase in CI secrets for a
  job that produces a full database dump as an artifact.

### Restore-drill evidence template (staging)

The drill itself is owner/staging-pending: it needs the staging Supabase
project (decision D2) and a real backup file. Record each drill here:

| Field | Value |
| --- | --- |
| Date / operator | |
| Backup file + SHA-256 verified | |
| Restored into | staging project ref (never production) |
| Restore duration | |
| Row counts vs backup log | |
| `bun run db:test` result | |
| Synthetic sign-in + isolation check | |
| Guest reader unaffected check | |
| Gaps found / follow-ups | |

G12 stays not passed until a drill row above is filled from a hosted
backup restored into staging.
