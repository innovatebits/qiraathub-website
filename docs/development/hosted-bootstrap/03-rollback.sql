-- ROLLBACK for 01-apply.sql. DESTRUCTIVE: drops the application tables and functions and ALL rows in them.
-- Only run on a project with no data you need (the hosted project had no application schema before 01-apply.sql).
-- It does not touch auth.users or any other Supabase-managed schema.
begin;

-- 1. Functions that return or use the table row types (they depend on the tables).
do $rollback_functions$
declare r record;
begin
  for r in
    select p.oid::regprocedure as sig
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname in ('delete_my_account', 'submit_contact_report', 'sync_bookmark', 'sync_note', 'sync_reading_progress')
  loop
    execute 'drop function if exists ' || r.sig::text;
  end loop;
end
$rollback_functions$;

-- 2. Tables (this also drops their triggers, policies and indexes).
drop table if exists public.contact_reports;
drop table if exists public.user_notes;
drop table if exists public.reading_progress;
drop table if exists public.bookmarks;
drop table if exists public.profiles;

-- 3. The trigger function, once nothing uses it.
drop function if exists public.set_updated_at();

commit;
