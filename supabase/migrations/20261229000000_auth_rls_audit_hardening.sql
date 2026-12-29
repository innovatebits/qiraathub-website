-- Issue #10 auth/RLS audit: defence-in-depth fixes.
--
-- Findings closed here (no behaviour change for signed-in users, guests, the
-- contact form, or operators):
--   1. public.contact_reports had RLS enabled but not FORCED, unlike every
--      personal-data table (20261207000000, 20261215000000). It has no
--      policies, so non-owner roles are already denied; FORCE closes the
--      remaining table-owner bypass so a future grant or owner-role
--      connection cannot silently read submissions (which hold free-text
--      messages and optional reply emails). submit_contact_report() and
--      purge_closed_contact_reports() are SECURITY DEFINER owned by the
--      migration role and service_role bypasses RLS, so submission,
--      retention purge and operator reads are unaffected.
--   2. Trigger functions public.set_updated_at() and
--      public.set_contact_report_closed_at() never had EXECUTE revoked, so
--      the PostgreSQL default left them executable by PUBLIC — including
--      anon holding only the publishable key (confirmed in the 2026-12-07
--      hosted verification, docs/development/hosted-supabase-verification.md).
--      Calling a trigger function directly only raises an error, so this was
--      not exploitable, but no application function should be anon-executable.
--      public.clamp_client_updated_at() is tightened the same way for
--      consistency (it was revoked from public/anon only). Trigger execution
--      does not require the invoking role to hold EXECUTE (the clamp trigger
--      already proves this for authenticated writes), so writes are unaffected.
--   3. Revoke any PUBLIC table privileges on contact_reports explicitly, to
--      match the personal-data tables; only anon/authenticated were revoked
--      in 20261204000000.
--
-- Rollback (restores the previous grants; no data is changed):
--   alter table public.contact_reports no force row level security;
--   grant execute on function public.set_updated_at() to public;
--   grant execute on function public.set_contact_report_closed_at() to public;
--   grant execute on function public.clamp_client_updated_at() to public;

alter table public.contact_reports force row level security;

revoke all on table public.contact_reports from public;

revoke all on function public.set_updated_at() from public, anon, authenticated;
revoke all on function public.set_contact_report_closed_at() from public, anon, authenticated;
revoke all on function public.clamp_client_updated_at() from public, anon, authenticated;
