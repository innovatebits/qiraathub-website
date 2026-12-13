-- Reading history and learning plan enrolments.
--
-- reading_days: one row per user per day (the user's local calendar day, sent by the client) with how many ayahs
--   and seconds were read. Written only through record_reading(), which adds to the day (never overwrites it) and
--   clamps each call and each day, so a buggy or hostile client cannot store absurd values.
-- learning_plan_enrollments: which plan from the in-code catalogue (apps/web/src/lib/learning-plans.ts) a user
--   joined and how far they are. The catalogue is not stored in the database.
--
-- Both tables reference auth.users ON DELETE CASCADE, so delete_my_account() already removes them.
-- RLS is enabled and forced; anon has no access; authenticated users only ever reach their own rows.
--
-- Rollback (additive migration; this removes the new data):
--   drop function if exists public.record_reading(date, integer, integer);
--   drop table if exists public.learning_plan_enrollments;
--   drop table if exists public.reading_days;

create table public.reading_days (
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null,
  ayahs_read integer not null default 0 check (ayahs_read between 0 and 6236),
  seconds_read integer not null default 0 check (seconds_read between 0 and 86400),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, day)
);

create table public.learning_plan_enrollments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  plan_slug text not null check (plan_slug ~ '^[a-z0-9-]{1,64}$'),
  started_at timestamptz not null default now(),
  current_day smallint not null default 1 check (current_day between 1 and 366),
  completed_at timestamptz,
  updated_at timestamptz not null default now(),
  unique (user_id, plan_slug)
);

create index learning_plan_enrollments_user_id_idx on public.learning_plan_enrollments (user_id);

create trigger reading_days_set_updated_at
  before update on public.reading_days
  for each row execute function public.set_updated_at();
create trigger learning_plan_enrollments_set_updated_at
  before update on public.learning_plan_enrollments
  for each row execute function public.set_updated_at();

alter table public.reading_days enable row level security;
alter table public.learning_plan_enrollments enable row level security;
alter table public.reading_days force row level security;
alter table public.learning_plan_enrollments force row level security;

create policy "Users can manage their own reading days"
  on public.reading_days for all
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users can manage their own plan enrolments"
  on public.learning_plan_enrollments for all
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- Supabase's default privileges also grant authenticated full table rights, so revoke from it explicitly before
-- granting back only what is needed.
revoke all on table public.reading_days, public.learning_plan_enrollments from public, anon, authenticated;
-- Reading days are written through record_reading() only; direct writes are not granted.
grant select, delete on table public.reading_days to authenticated;
grant select, insert, update, delete on table public.learning_plan_enrollments to authenticated;

-- Adds to today's totals. Runs as its owner (authenticated users have no direct write grant on reading_days) but
-- only ever touches the caller's own row, identified by auth.uid(); FORCE RLS still applies. The day must be within one day of the
-- server's UTC date (covers every timezone); each call adds at most 286 ayahs and 3600 seconds; a day's totals
-- are capped at their column limits.
create function public.record_reading(p_day date, p_ayahs integer, p_seconds integer)
returns public.reading_days
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller uuid := auth.uid();
  result public.reading_days;
  add_ayahs integer := greatest(0, least(coalesce(p_ayahs, 0), 286));
  add_seconds integer := greatest(0, least(coalesce(p_seconds, 0), 3600));
begin
  if caller is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  if p_day is null or p_day < (now() at time zone 'utc')::date - 1 or p_day > (now() at time zone 'utc')::date + 1 then
    raise exception 'invalid_day' using errcode = '22023';
  end if;

  insert into public.reading_days as d (user_id, day, ayahs_read, seconds_read)
  values (caller, p_day, add_ayahs, add_seconds)
  on conflict (user_id, day) do update
    set ayahs_read = least(6236, d.ayahs_read + excluded.ayahs_read),
        seconds_read = least(86400, d.seconds_read + excluded.seconds_read)
  returning * into result;

  return result;
end;
$$;

revoke all on function public.record_reading(date, integer, integer) from public, anon;
grant execute on function public.record_reading(date, integer, integer) to authenticated;
