-- Close the direct-RPC bypass of Turnstile for contact reports.
--
-- submit_contact_report() was callable by anyone holding the public anon key, so Turnstile, the salted
-- client hash and the per-client cap could be skipped by calling it directly. Only the service role
-- (held by the Worker as a secret and used by the contact server action after Turnstile passes) may call it.
--
-- DEPLOY ORDER (important): set SUPABASE_SERVICE_ROLE_KEY on the Worker and deploy the app version that
-- uses it BEFORE applying this migration. Applying it first makes the contact form report "temporarily
-- unavailable" until the secret is in place.
--
-- Rollback (restores the previous, public behaviour):
--   grant execute on function public.submit_contact_report(text, smallint, smallint, text, text, text, text)
--     to anon, authenticated;

revoke execute on function public.submit_contact_report(text, smallint, smallint, text, text, text, text)
  from public, anon, authenticated;
grant execute on function public.submit_contact_report(text, smallint, smallint, text, text, text, text)
  to service_role;
