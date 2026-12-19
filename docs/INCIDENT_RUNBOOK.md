# Incident and support runbook

Phase 2C (#91 ops half). Companion docs: [DEPLOYMENT.md](DEPLOYMENT.md)
(pipeline, rollback), [BACKUP_AND_RECOVERY.md](BACKUP_AND_RECOVERY.md)
(backup/restore), [TIER_TRIGGERS.md](TIER_TRIGGERS.md) (free→paid).

## Signals

| Signal                       | Where                                                                                                 | Live when                                              |
| ---------------------------- | ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| Structured error logs        | Cloudflare dashboard → Workers → qiraathub-website → Logs (filter `level=error`, join on `requestId`) | Now (Workers Logs enabled in wrangler.jsonc)           |
| Error tracking + alerts      | Sentry project (release = app version)                                                                | Owner sets `SENTRY_DSN` Worker secret (ADR-026)        |
| Uptime                       | External check on `GET /api/health` and `/surah/1`                                                    | Owner configures (DEPLOYMENT.md checklist)             |
| CI/CD failures               | GitHub Actions (CI, CodeQL, Deploy)                                                                   | Now                                                    |
| Supabase Preview red on main | GitHub checks                                                                                         | Known until migration-history baseline (DEPLOYMENT.md) |
| Deploy staging red           | GitHub Actions                                                                                        | Known until staging/secrets exist (DEPLOYMENT.md)      |

Known-red checks above are documented owner-pending state, not incidents.
Anything else red is treated as an incident until explained.

## Triage

1. **Reader down?** `GET /api/health` and `/surah/1`. Health is
   dependency-free: health OK + reader broken points at rendering/content;
   both down points at the Worker/Cloudflare.
2. **Recent deploy?** Check the last merge to `main` and Workers Builds /
   Deploy run. Roll back first, diagnose second (DEPLOYMENT.md rollback
   runbook: Worker version rollback; migrations expand/contract).
3. **Auth broken?** Structured logs filter `event=auth.*`; check Supabase
   project status and whether the project paused (free tier, see
   TIER_TRIGGERS.md). Session-refresh failures log
   `auth.session_refresh_failed` and fail open for guests.
4. **Contact form failing?** It fails closed without Turnstile secret or
   service-role ordering (ADR-024). Check Worker secrets before code.
5. **Suspected secret leak** (service-role key, Turnstile secret, Sentry
   DSN): rotate in the provider dashboard immediately, update the Worker
   secret, redeploy, then investigate. Service-role rotation is the whole
   response for that key's blast radius (ADR-024).

## Support basics

- Error pages show a reference digest; ask the reporter for it and search
  logs/Sentry by digest or request ID.
- Account export/deletion are self-serve; deletion is permanent and
  session-scoped (no admin delete path exists by design).
- Content/rights reports arrive via the contact form categories; rights
  status per resource is in the content-rights register, and unknown means
  unknown — do not promise clearance (ADR-022).

## After an incident

Record: date, signal that caught it, user impact, root cause, fix commit,
and which runbook step was missing. Update this file in the same PR as the
fix where practical.
