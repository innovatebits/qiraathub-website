# Release checklist and go/no-go criteria

**Issue:** [#74](https://github.com/innovatebits/qiraathub-website/issues/74) (go-live authority)  
**Scope authority:** [MVP_SCOPE.md](MVP_SCOPE.md) (#93) · **Enablement authority:** [FEATURE_READINESS.md](FEATURE_READINESS.md) (#94)  
**Written against `main`:** 2026-12-13

> **Status: template and current-state snapshot. No go-live decision has been made and nothing here is evidence of a configured production environment.** Production Cloudflare, DNS, Supabase and secrets were not inspected. A gate marked "not verified" is not passed. Owners are roles, not named people: the repository records no named owners, and assigning them is an owner decision.

## 1. Decision rule

A release is **go** only when every gate in section 2 is **Pass**, or has an explicit, recorded, owner-approved deferral that leaves the affected capability **off**. Otherwise it is **no-go** for that capability; the guest reader still ships if G1 and G2 pass.

- "Unknown", "not verified" and "documented only" count as **not passed**.
- A closed issue, merged PR or milestone association is not evidence (ADR-010).
- A failed gate after launch means disable the affected optional capability or roll back (section 6), then record the incident.

## 2. Release gates

| #   | Gate                                                                    | Owner (role)                          | Evidence required                                                                                                                                                                              | Pass rule                                                                           | State on 2026-12-13                                                             |
| --- | ----------------------------------------------------------------------- | ------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| G1  | Guest Quran reading without account, Supabase session or optional flags | Release owner                         | Smoke tests S1 to S3 on the deployed build; `e2e/home.spec.ts` and reader e2e in CI                                                                                                            | All pass with every optional flag off and Supabase unreachable                      | CI covers source level; **deployed run not done**                               |
| G2  | Canonical corpus integrity                                              | Content owner                         | `validate:quran-data` passing (structure cross-check, checksum); reviewer approval of the text reference (ADR-015)                                                                             | Validator passes on the release commit and the reference is approved                | Structure checks pass in CI; **text reference not approved** (#13)              |
| G3  | Content provenance, attribution and rights for every enabled resource   | Product owner (rights)                | Source and edition recorded, visible credit shown, rights register row, owner decision per ADR-017                                                                                             | Every enabled resource has provenance and visible credit; resources without are off | Inventory exists; all rights records **unreviewed** (see section 8, decision 1) |
| G4  | Security: auth, RLS, edge, abuse controls                               | Security owner                        | pgTAP and account e2e green in CI; hosted two-account verification; Cloudflare and Supabase dashboard inspection ([ABUSE_CONTROLS.md](ABUSE_CONTROLS.md))                                      | CI green, hosted checks Pass, no open high finding                                  | CI green; **hosted partial, edge not inspected** (#10, #92)                     |
| G5  | Privacy and child safeguarding                                          | Product owner with qualified reviewer | #77 requirements approved; data lifecycle (#88) verified for enabled account features                                                                                                          | Approved and verified, or learning and account features off                         | **Not started** (#77)                                                           |
| G6  | Accessibility (WCAG 2.2 AA) on MVP journeys                             | Quality owner                         | Automated scan plus documented manual keyboard, screen-reader, contrast and RTL review (#35)                                                                                                   | Scan clean and manual review recorded                                               | Axe scan exists (#135); **manual audit not done**                               |
| G7  | Performance and E2E                                                     | Quality owner                         | Default, enabled-state, reader-flag, offline and account e2e green; Lighthouse budgets (#39)                                                                                                   | All green; budgets met on the actual runner                                         | E2E green in CI; **budgets not set**                                            |
| G8  | Offline and PWA lifecycle                                               | Quality owner                         | `test:e2e:offline` and the manual install and update checks in [offline-manual-verification.md](development/offline-manual-verification.md)                                                    | Automated green and manual checks recorded                                          | Automated green; **manual checks not recorded** (#79)                           |
| G9  | Cloudflare deployment: domain, DNS, TLS, Worker, headers                | Platform owner                        | Redacted evidence from the live account: custom domain and TLS, Worker deployed, response headers match [security-headers.ts](../apps/web/src/lib/platform/security-headers.ts), quotas reviewed (#105) | Evidence attached and deployed headers verified                                     | **Not inspected**                                                               |
| G10 | Supabase production: project, Auth settings, redirects, email, quotas   | Platform owner                        | Hosted project state, Auth site URL and redirect allow-list, email templates carry the OTP code, SMTP decision, plan and pause behaviour accepted (#103, #102)                                 | Evidence attached; email-dependent journeys off until verified                      | **Partial** (hosted test project only)                                          |
| G11 | Environment and secrets                                                 | Platform owner                        | Section 4 matrix completed without values; no secret in a client bundle or log                                                                                                                 | Every row verified; no `NEXT_PUBLIC_*` secret                                       | **Not verified**                                                                |
| G12 | Backup, restore and recovery                                            | Platform owner                        | Manual export and a restore rehearsal (#75)                                                                                                                                                    | Rehearsal recorded                                                                  | **Not started**                                                                 |
| G13 | Monitoring and uptime                                                   | Platform owner                        | Error monitoring and an uptime check, alert owner named (#36)                                                                                                                                  | Check running and an alert tested                                                   | **Not started**                                                                 |
| G14 | Editorial workflow and corrections                                      | Content owner                         | #76 workflow approved; correction route live                                                                                                                                                   | Approved                                                                            | **Not started**                                                                 |
| G15 | Feature enablement review                                               | Release owner                         | Section 5 record: each enabled capability Ready for release with linked evidence                                                                                                               | Every enabled capability has evidence; the rest are off                             | No capability is Ready for release today                                        |
| G16 | Rollback rehearsed and post-release smoke plan                          | Release owner                         | Section 6 rehearsal recorded                                                                                                                                                                   | Rehearsal done                                                                      | **Not rehearsed**                                                               |
| G17 | Release notes and known limitations published                           | Product owner                         | Changelog entry and limitations list (AC-13 in MVP_SCOPE)                                                                                                                                      | Published and accurate                                                              | **Not started**                                                                 |

## 3. Smoke tests

Run on the deployed build, once on staging or preview (if one exists, see section 4) and once on production after release. Record pass/fail and the date; attach redacted screenshots only if they show no personal data.

| #   | Test                                                                        | Expected                                                                    |
| --- | --------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| S1  | Open `/` signed out, then `/quran` and a surah page                         | Arabic text renders; no sign-in or permission prompt                        |
| S2  | Same with every optional flag off and Supabase unreachable (block its host) | Reader unchanged; account pages show a safe unavailable state               |
| S3  | Surah and Juz navigation, legal pages                                       | Reachable without a session                                                 |
| S4  | Each enabled optional capability, on then off                               | Appears only when enabled; direct route or API returns unavailable when off |
| S5  | Each enabled auth journey with two synthetic accounts                       | Sign-in, sign-out and data isolation as in the hosted runbook               |
| S6  | Contact form with Turnstile pass, fail and unavailable                      | Pass sends, fail rejects, unavailable fails closed                          |
| S7  | Response headers on `/` and a surah page                                    | CSP and other headers present; Supabase origin allowed in `connect-src`     |
| S8  | Offline: load a surah, go offline, reload                                   | Offline page or cached reader; no private data cached                       |
| S9  | Custom 404 and error pages                                                  | Branded, correct status                                                     |

## 4. Environment and configuration matrix

Names come from `.env.example` and `apps/web/wrangler.jsonc`. **No values belong in this file.** "Set where" is the intended place; whether it is actually set is **not verified** for any row.

| Variable or setting                                                                          | Kind                    | Set where (intended)                    | Owner (role)   | Notes                                                                                                                                                                        |
| -------------------------------------------------------------------------------------------- | ----------------------- | --------------------------------------- | -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`                                                                   | Public, build-time      | Build environment                       | Platform owner | Without it the CSP omits the Supabase origin and the account API is blocked                                                                                                  |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`                                                       | Public, build-time      | Build environment                       | Platform owner | Publishable key only; never a service-role key                                                                                                                               |
| `NEXT_PUBLIC_APP_URL`                                                                        | Public, build-time      | Build environment                       | Platform owner | Must be the deployed origin; used for Turnstile hostname checks and callbacks                                                                                                |
| 42 code-level feature flags (`featureConfig` in `apps/web/src/lib/features/features.ts`) | Code, not environment | Source code | Release owner | Defaults and dependencies in [feature-flags.md](feature-flags.md). Every value must be recorded in the release record (section 5). Changing one is a reviewed code change and ships with the next deploy |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY`                                                             | Public, build-time      | Build environment                       | Platform owner | Required with the contact page flag                                                                                                                                          |
| `TURNSTILE_SECRET_KEY`                                                                       | **Secret**, server-only | Worker secret                           | Platform owner | Contact form fails closed without it                                                                                                                                         |
| `CONTACT_HASH_SALT`                                                                          | **Secret**, server-only | Worker secret                           | Platform owner | 16+ characters, or no per-client cap                                                                                                                                         |
| `SUPABASE_SERVICE_ROLE_KEY`| **Secret**, server-only| Worker secret| Platform owner| Required before the contact RPC revoke migration is applied; never `NEXT_PUBLIC_`; rotate if exposed |
| `NEXT_PUBLIC_CF_ANALYTICS_TOKEN`                                                             | Public, build-time      | Build environment                       | Product owner  | Only with the analytics flag on                                                                                                                                              |
| `SENTRY_DSN` | **Secret**, server-only | Worker secret | Platform owner | Optional; unset = error tracking no-op, logs only (ADR-026) |
| `SENTRY_RELEASE` | Server-only | Worker variable | Platform owner | Optional; defaults to app version |
| `SENTRY_ENVIRONMENT` | Server-only | Worker variable | Platform owner | Optional; defaults to production |
| Worker `qiraathub-website`, OpenNext entry, `ASSETS` binding, `WORKER_SELF_REFERENCE`        | Deployment config       | `apps/web/wrangler.jsonc`               | Platform owner | Compatibility date `2026-11-24`; observability enabled                                                                                                                       |
| Preview or staging environment                                                               | Deployment config       | `previews` is empty in `wrangler.jsonc` | Platform owner | PR checks show a "Workers Builds" check, so a Cloudflare Git build is connected; what it deploys is **not verified**. CI itself does not deploy                              |
| Supabase Auth: site URL, redirect allow-list, OTP expiry, SMTP, email templates, rate limits | Dashboard               | Supabase dashboard                      | Platform owner | Not source-controlled for hosted; see the hosted runbook                                                                                                                     |
| Cloudflare: DNS, TLS, WAF and rate-limit rules, quotas                                       | Dashboard               | Cloudflare dashboard                    | Platform owner | Not inspected                                                                                                                                                                |

## 5. Release record template

Copy into the release issue or PR for each release. Leave a field blank rather than guess.

```markdown
## Release record

- Version / date:
- Commit SHA and CI run:
- Release owner and go/no-go approver (names):
- Decision: go / no-go / go with deferrals:

### Enabled capabilities and deployed flag values

(Every `featureConfig` value at the released commit, enabled or not.)

### Content

- Enabled translation and transliteration editions, interface locales:
- Rights and attribution evidence per published resource:

### Accounts

- Enabled auth journeys and providers, or "accounts disabled":

### Gate results (G1 to G17)

| Gate | Pass / Fail / Deferred | Evidence link | Date | Reviewer |

### Smoke tests (S1 to S9): staging date, production date, results

### Known limitations and unsupported coverage

### Disabled or deferred capabilities

### Rollback

- Disable steps per optional capability (rebuild and redeploy needed):
- Previous release or version to return to:
- Rollback rehearsed on (date) by:

### Post-release verification: date, who, results
```

## 6. Rollback procedure (runbook in DEPLOYMENT.md, not yet rehearsed)

The operational runbook is [DEPLOYMENT.md](DEPLOYMENT.md) (Worker version rollback, expand/contract migration rule, rehearsal steps; ADR-023). It remains **not rehearsed** (G16) until the staging rehearsal there is recorded below.

1. **Optional capability misbehaving:** set its flag to `false` in `featureConfig` (`apps/web/src/lib/features/features.ts`), merge and redeploy, or redeploy the previous known-good commit. Flags are compiled into the build, so there is no live toggle. Existing user data is kept.
2. **Bad release:** redeploy the previous known-good commit or Worker version through Cloudflare. Which exact mechanism the account supports, and the time it takes, are **not verified** and must be rehearsed (G16).
3. **Database migration problem:** migrations are forward-only; each migration file carries its own rollback notes. Restoring data depends on the backup and restore procedure (#75), which does not exist yet. Do not apply a migration to production without a current export.
4. **Provider outage (Supabase paused or unreachable):** the guest reader must keep working (S2); account features degrade. Record the incident and the recovery.
5. After any rollback, run S1 to S3 and record it.

## 7. Release notes and versioning

The changelog page exists behind `pageChangelog` and the `announcementBanner` flag, with content in `apps/web/src/lib/site/changelog-config.ts` and `announcement-config.ts`. Since Phase 1 (v0.3.0), versioning is recorded: root `package.json` is the single version source, [CHANGELOG.md](../CHANGELOG.md) is the release record, and tagging/release steps are in [DEPLOYMENT.md](DEPLOYMENT.md). The in-app changelog config still needs entries added per release before `pageChangelog` shows real content.

## 8. Decisions that need the owner

1. **Which rights rule governs release.** **Decided by the owner in chat, 2026-12-13; not yet reflected in the issue or ADR text.** The owner chose provenance and visible credit (ADR-017) as the release rule, so #74's "rights-cleared" wording and gate G3 should be updated to match; rights stay recorded metadata and the records still show `unreviewed` and `unknown`. Original question: #74 says only rights-cleared resources are enabled; the #9 policy correction and ADR-017 say provenance and visible credit are the gate, with licence status recorded as unreviewed and accepted by the owner for MVP use. The records still show `unreviewed` and `unknown`. Confirm which rule applies before G3 can pass.
2. Named owners for each role in section 2.
3. Whether a staging or preview environment will exist, and what the Cloudflare Git build deploys.
4. Version numbering and the communication plan for release notes.
5. Acceptance of the Cloudflare and Supabase free-tier availability and recovery trade-offs (#103, #105), or a paid alternative.
6. Which auth journeys, if any, ship in the first release (ADR-014 selects email/password, OTP and magic link as candidates).
