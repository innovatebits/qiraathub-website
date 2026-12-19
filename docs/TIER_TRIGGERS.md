# Free → paid tier triggers

Phase 2D (#103/#105). The upgrade decision is made in advance: when a
trigger below is hit, the named paid tier is adopted without re-litigating
whether to pay. Prices checked 2026-12-20 against public pricing summaries
of the official pages; confirm at the vendor before committing. The
owner's monthly budget ceiling (plan decision D4) is still pending — until
it is set, any trigger firing needs an explicit owner go-ahead even though
the tier choice is pre-decided.

| Trigger                                                         | Threshold (act before hard limit)                                                                  | Move                                 | Cost at trigger              |
| --------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- | ------------------------------------ | ---------------------------- |
| Supabase project pausing (free projects pause after inactivity) | Any pause affecting production, or launch marketing planned                                        | Supabase Pro                         | US$25/month per org          |
| Supabase database size                                          | > 400 MB of the 500 MB free allowance, sustained                                                   | Supabase Pro (8 GB disk)             | US$25/month                  |
| Supabase egress                                                 | > 4 GB/month of 5 GB free                                                                          | Supabase Pro (250 GB egress)         | US$25/month                  |
| Auth email volume                                               | Approaching Supabase free email rate limits, or custom SMTP needed for deliverability              | Supabase Pro + custom SMTP           | US$25/month + SMTP provider  |
| Auth MAU                                                        | > 40k of 50k free MAU                                                                              | Supabase Pro (100k MAU)              | US$25/month                  |
| Worker requests                                                 | > 80k/day sustained of 100k/day free                                                               | Cloudflare Workers Paid (10M/month)  | US$5/month                   |
| Worker CPU                                                      | Cold-start/CPU errors (503s) recurring after shard lazy-loading, or CPU limit hits in logs         | Cloudflare Workers Paid (higher CPU) | US$5/month                   |
| Audio bandwidth                                                 | Served from the recitation CDN today; if self-hosting audio becomes necessary, egress review first | R2 (zero egress) evaluation          | Usage-based; owner decision  |
| Backups                                                         | Need for automated daily backups / PITR beyond scripted pg_dump (BACKUP_AND_RECOVERY.md)           | Supabase Pro                         | US$25/month                  |
| Preview branching                                               | Need for Supabase preview branches per PR                                                          | Supabase Pro (branching)             | US$25/month + branch compute |

Notes:

- Static asset requests are free/unlimited on Cloudflare; the request
  trigger counts Worker (dynamic) requests only.
- First paid step is almost certainly Workers Paid (US$5) before Supabase
  Pro (US$25), unless pausing/backups fire first.
- Sentry free tier (ADR-026) and Cloudflare Web Analytics are $0 at
  current scale; revisit if error volume exceeds the free quota.
- Staging stays free-tier per decision D2 until a trigger names it.
