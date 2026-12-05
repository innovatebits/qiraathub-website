## What and why

<!-- Summary of the change. Link the issue: Closes #123 -->

## How it was verified

- [ ] `bun run typecheck`
- [ ] `bun run lint`
- [ ] `bun run test`
- [ ] `bun run test:e2e`
- [ ] `bun run build`
- [ ] Database changes: `supabase db lint --schema public` and `supabase test db`
- [ ] Tests added or updated for the change

## Feature readiness (#94)

<!-- Required for any user-facing capability change. Write "No user-facing capability change" if not applicable. -->

- [ ] The capability's lifecycle status and evidence are recorded in `docs/FEATURE_READINESS.md` or the linked readiness issue; this PR does not promote a capability solely because its implementation issue closes.
- [ ] The capability is assigned to the approved release milestone, or is a compatible dependency already released.
- [ ] New or changed optional capabilities default off and remain off until Ready for release evidence is linked.
- [ ] The gate is enforced at the UI, route and server/data boundaries as applicable; flags are not treated as authorization.
- [ ] Flag-enabled and flag-disabled behavior is tested at the relevant UI/route/server boundary.
- [ ] Guest Quran reading, Arabic text and surah/juz navigation still work when the optional capability is disabled.
- [ ] Disable/rollback steps, known limitations and any specialist gates (rights, educator, privacy, security, accessibility, legal) are recorded.

## Checklist

- [ ] Small, focused and reversible
- [ ] No secrets committed; nothing secret in `NEXT_PUBLIC_*`
- [ ] New page or feature is behind a flag that defaults off (if applicable)
- [ ] Privacy, Cookies and FAQ copy updated if behaviour or data handling changed
- [ ] No unverified claims about rights, compliance or features

## Risk and rollback

<!-- What could go wrong, and how to revert. -->
