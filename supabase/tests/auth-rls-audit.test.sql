begin;

-- Issue #10 audit pins: catalogue-level invariants (every public table forced
-- RLS, no anon/PUBLIC table grants, function EXECUTE allowlists, definer
-- search paths) plus the matrix rows not covered by the earlier suites
-- (reading_days / learning_plan_enrollments deletes, profile delete denial,
-- expired-session record_reading, contact_reports direct access and the
-- service-role-only submit RPC). Synthetic users only; everything rolls back.

select plan(18);

-- Catalogue invariants -------------------------------------------------------

select is(
  (select count(*)::int
   from pg_class
   where relnamespace = 'public'::regnamespace
     and relkind = 'r'
     and not (relrowsecurity and relforcerowsecurity)),
  0,
  'every public table has RLS enabled and forced'
);

select is(
  (select count(*)::int
   from information_schema.role_table_grants
   where table_schema = 'public' and grantee in ('anon', 'PUBLIC')),
  0,
  'anon and PUBLIC hold no table privileges in public'
);

-- The complete application function inventory. anon must execute none of
-- them; authenticated exactly the five owner-scoped operations.
with app_functions(signature) as (
  values
    ('public.sync_bookmark(uuid,smallint,smallint,timestamptz,uuid,boolean,uuid,uuid[])'),
    ('public.sync_note(uuid,uuid,smallint,smallint,text,timestamptz,uuid,boolean,uuid,uuid[])'),
    ('public.sync_reading_progress(uuid,smallint,smallint,timestamptz,uuid)'),
    ('public.delete_my_account()'),
    ('public.record_reading(date,integer,integer)'),
    ('public.submit_contact_report(text,smallint,smallint,text,text,text,text)'),
    ('public.purge_closed_contact_reports(interval)'),
    ('public.set_updated_at()'),
    ('public.set_contact_report_closed_at()'),
    ('public.clamp_client_updated_at()')
)
select is(
  (select count(*)::int from app_functions
   where has_function_privilege('anon', signature::regprocedure, 'execute')),
  0,
  'anon cannot execute any application function'
);

with app_functions(signature) as (
  values
    ('public.sync_bookmark(uuid,smallint,smallint,timestamptz,uuid,boolean,uuid,uuid[])'),
    ('public.sync_note(uuid,uuid,smallint,smallint,text,timestamptz,uuid,boolean,uuid,uuid[])'),
    ('public.sync_reading_progress(uuid,smallint,smallint,timestamptz,uuid)'),
    ('public.delete_my_account()'),
    ('public.record_reading(date,integer,integer)'),
    ('public.submit_contact_report(text,smallint,smallint,text,text,text,text)'),
    ('public.purge_closed_contact_reports(interval)'),
    ('public.set_updated_at()'),
    ('public.set_contact_report_closed_at()'),
    ('public.clamp_client_updated_at()')
)
select is(
  (select string_agg(signature, ',' order by signature) from app_functions
   where has_function_privilege('authenticated', signature::regprocedure, 'execute')),
  'public.delete_my_account(),public.record_reading(date,integer,integer),'
    || 'public.sync_bookmark(uuid,smallint,smallint,timestamptz,uuid,boolean,uuid,uuid[]),'
    || 'public.sync_note(uuid,uuid,smallint,smallint,text,timestamptz,uuid,boolean,uuid,uuid[]),'
    || 'public.sync_reading_progress(uuid,smallint,smallint,timestamptz,uuid)',
  'authenticated executes exactly the five owner-scoped operations'
);

select is(
  (select count(*)::int
   from pg_proc
   where pronamespace = 'public'::regnamespace
     and prosecdef
     and proname in (
       'delete_my_account', 'record_reading',
       'submit_contact_report', 'purge_closed_contact_reports'
     )
     -- Postgres stores SET search_path = '' in proconfig as
     -- 'search_path=""' (quoted empty), not 'search_path='.
     and not exists (
       select 1
       from unnest(coalesce(proconfig, '{}')) as cfg
       where cfg in ('search_path=', 'search_path=""')
     )),
  0,
  'every SECURITY DEFINER function pins an empty search_path'
);

-- Behavioural rows -----------------------------------------------------------

insert into auth.users (id, aud, role, email, encrypted_password, email_confirmed_at)
values
  ('00000000-0000-4000-8000-0000000000e1', 'authenticated', 'authenticated', 'audit-a@example.test', '', now()),
  ('00000000-0000-4000-8000-0000000000e2', 'authenticated', 'authenticated', 'audit-b@example.test', '', now())
on conflict (id) do nothing;

insert into public.profiles (id, preferred_language)
values ('00000000-0000-4000-8000-0000000000e1', 'en');

insert into public.reading_days (user_id, day, ayahs_read, seconds_read)
values
  ('00000000-0000-4000-8000-0000000000e1', (now() at time zone 'utc')::date, 3, 30),
  ('00000000-0000-4000-8000-0000000000e2', (now() at time zone 'utc')::date, 4, 40);

insert into public.learning_plan_enrollments (user_id, plan_slug)
values
  ('00000000-0000-4000-8000-0000000000e1', 'quran-in-30-days'),
  ('00000000-0000-4000-8000-0000000000e2', 'quran-in-30-days');

create function pg_temp.affected_rows(statement text)
returns integer
language plpgsql
as $$
declare
  affected integer;
begin
  execute statement;
  get diagnostics affected = row_count;
  return affected;
end;
$$;

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-0000000000e1', true);

select is(pg_temp.affected_rows($$delete from public.reading_days where user_id = '00000000-0000-4000-8000-0000000000e2'$$), 0, 'a user cannot delete another user reading day');
select is(pg_temp.affected_rows($$delete from public.learning_plan_enrollments where user_id = '00000000-0000-4000-8000-0000000000e2'$$), 0, 'a user cannot delete another user enrolment');
select is(pg_temp.affected_rows($$delete from public.profiles where id = '00000000-0000-4000-8000-0000000000e1'$$), 0, 'profiles have no delete policy: even the owner cannot delete directly (account deletion cascades)');
select is(pg_temp.affected_rows($$delete from public.reading_days where user_id = '00000000-0000-4000-8000-0000000000e1'$$), 1, 'a user can delete their own reading day');
select throws_ok($$select count(*) from public.contact_reports$$, '42501', 'permission denied for table contact_reports', 'a signed-in user cannot read contact reports directly');
select throws_ok(
  $$select public.submit_contact_report('bug', null, null, null, 'direct rpc attempt', null, null)$$,
  '42501', null,
  'a signed-in user cannot bypass Turnstile via the contact RPC (service role only)'
);

-- Expired/revoked session: authenticated role, no verified subject.
select set_config('request.jwt.claim.sub', '', true);

select is((select count(*)::integer from public.reading_days), 0, 'an expired session sees no reading days');
select is((select count(*)::integer from public.learning_plan_enrollments), 0, 'an expired session sees no enrolments');
select throws_ok(
  $$select public.record_reading((now() at time zone 'utc')::date, 1, 1)$$,
  '28000', 'not_authenticated',
  'an expired session cannot record reading'
);

set local role anon;
select set_config('request.jwt.claim.sub', '', true);

select throws_ok($$select count(*) from public.contact_reports$$, '42501', 'permission denied for table contact_reports', 'anon cannot read contact reports');
select throws_ok($$select count(*) from public.learning_plan_enrollments$$, '42501', 'permission denied for table learning_plan_enrollments', 'anon cannot read enrolments');
select throws_ok(
  $$select public.submit_contact_report('bug', null, null, null, 'direct rpc attempt', null, null)$$,
  '42501', null,
  'anon cannot bypass Turnstile via the contact RPC (service role only)'
);
select throws_ok(
  $$select public.set_updated_at()$$,
  '42501', null,
  'anon cannot execute trigger functions'
);

select * from finish();
rollback;
