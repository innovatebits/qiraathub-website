-- Read-only. Run in the hosted SQL editor after 01-apply.sql and send back the single result.
-- Expected: 5 tables (profiles, bookmarks, reading_progress, user_notes, contact_reports); the four personal-data
-- tables have rls=true and forced=true; contact_reports rls=true; functions include delete_my_account,
-- submit_contact_report, sync_bookmark, sync_note, sync_reading_progress, set_updated_at;
-- anon_or_public_table_grants = 0; anon_can_execute = submit_contact_report (intended) and set_updated_at
-- (a trigger function that cannot be called as a plain function; PUBLIC execute is the Postgres default).
select jsonb_pretty(jsonb_build_object(
  'tables', (select coalesce(jsonb_object_agg(c.relname, jsonb_build_object('rls', c.relrowsecurity, 'forced', c.relforcerowsecurity)), '{}'::jsonb)
             from pg_class c join pg_namespace n on n.oid = c.relnamespace
             where n.nspname = 'public' and c.relkind = 'r'),
  'functions', (select coalesce(jsonb_agg(p.proname order by p.proname), '[]'::jsonb)
                from pg_proc p join pg_namespace n on n.oid = p.pronamespace
                where n.nspname = 'public'),
  'anon_or_public_table_grants', (select count(*) from information_schema.role_table_grants
                                  where table_schema = 'public' and grantee in ('anon', 'PUBLIC')),
  'anon_can_execute', (select coalesce(jsonb_agg(p.proname order by p.proname), '[]'::jsonb)
                       from pg_proc p join pg_namespace n on n.oid = p.pronamespace
                       where n.nspname = 'public' and has_function_privilege('anon', p.oid, 'execute'))
));
