begin;

select plan(15);

insert into auth.users (id, aud, role, email, encrypted_password, email_confirmed_at)
values
  ('00000000-0000-4000-8000-000000000011', 'authenticated', 'authenticated', 'reader@example.test', '', now()),
  ('00000000-0000-4000-8000-000000000012', 'authenticated', 'authenticated', 'other-reader@example.test', '', now())
on conflict (id) do nothing;

insert into public.reading_days (user_id, day, ayahs_read, seconds_read)
values ('00000000-0000-4000-8000-000000000012', (now() at time zone 'utc')::date, 5, 60);
insert into public.learning_plan_enrollments (user_id, plan_slug)
values ('00000000-0000-4000-8000-000000000012', 'quran-in-30-days');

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
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000011', true);

select is((select count(*)::integer from public.reading_days), 0, 'a user cannot see another user reading days');
select is((public.record_reading((now() at time zone 'utc')::date, 10, 120)).ayahs_read, 10, 'record_reading creates today');
select is((public.record_reading((now() at time zone 'utc')::date, 5, 30)).seconds_read, 150, 'record_reading adds to the day');
select is((public.record_reading((now() at time zone 'utc')::date, 100000, 100000)).ayahs_read, 301, 'one call adds at most 286 ayahs');
select is((select seconds_read from public.reading_days), 3750, 'one call adds at most 3600 seconds');
select is((public.record_reading((now() at time zone 'utc')::date, -5, -5)).ayahs_read, 301, 'negative values add nothing');
select throws_ok(
  $$select public.record_reading((now() at time zone 'utc')::date + 5, 1, 1)$$,
  '22023', 'invalid_day', 'a day far in the future is rejected'
);
select throws_ok(
  $$select public.record_reading((now() at time zone 'utc')::date - 5, 1, 1)$$,
  '22023', 'invalid_day', 'a day far in the past is rejected'
);
select throws_ok(
  $$insert into public.reading_days (user_id, day, ayahs_read) values ('00000000-0000-4000-8000-000000000011', current_date - 3, 1)$$,
  '42501', 'permission denied for table reading_days', 'direct inserts into reading_days are not granted'
);

select is(pg_temp.affected_rows($$insert into public.learning_plan_enrollments (user_id, plan_slug) values ('00000000-0000-4000-8000-000000000011', 'quran-in-30-days')$$), 1, 'a user can enrol themselves');
select throws_ok(
  $$insert into public.learning_plan_enrollments (user_id, plan_slug) values ('00000000-0000-4000-8000-000000000012', 'other-plan')$$,
  '42501', 'new row violates row-level security policy for table "learning_plan_enrollments"', 'a user cannot enrol someone else'
);
select throws_ok(
  $$insert into public.learning_plan_enrollments (user_id, plan_slug) values ('00000000-0000-4000-8000-000000000011', 'Bad Slug!')$$,
  '23514', null, 'plan slugs are validated'
);
select is(pg_temp.affected_rows($$update public.learning_plan_enrollments set current_day = 5 where user_id = '00000000-0000-4000-8000-000000000012'$$), 0, 'a user cannot update another enrolment');

set local role anon;
select set_config('request.jwt.claim.sub', '', true);
select throws_ok($$select count(*) from public.reading_days$$, '42501', 'permission denied for table reading_days', 'anon cannot read reading days');
select throws_ok(
  $$select public.record_reading((now() at time zone 'utc')::date, 1, 1)$$,
  '42501', 'permission denied for function record_reading', 'anon cannot call record_reading'
);

select * from finish();
rollback;
