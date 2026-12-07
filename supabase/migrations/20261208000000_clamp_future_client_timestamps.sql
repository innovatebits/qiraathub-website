-- Clamp future client timestamps on personal-data sync tables (issue #11, ADR-019 decision 2).
--
-- Conflict resolution orders writes by (client_updated_at, sync_operation_id). The timestamp comes from the device,
-- so a device whose clock is far ahead could write a record that every later edit from a correct-clock device would
-- lose to. This trigger caps client_updated_at at server time plus a 5 minute tolerance. Ordering still follows client
-- edit time (offline edits keep their order); only values beyond the tolerance are lowered to the cap.
--
-- It is a trigger, not a change inside the sync RPCs, because authenticated users also have direct INSERT/UPDATE
-- on these tables (RLS limits them to their own rows). A trigger covers both paths; ON CONFLICT ... DO UPDATE in the
-- RPCs sees the clamped value because BEFORE INSERT triggers run before conflict detection.
--
-- Trade-off (accepted by the owner): a record written with a timestamp beyond the tolerance is stored at the cap, so
-- an honest edit made within the next few minutes can still lose to it. Impact is limited to the writing user's own
-- data (RLS and the RPCs require auth.uid() to equal the owner).
--
-- Not changed here: rows that already hold a timestamp beyond the cap are left as they are (no data is rewritten by
-- this migration). To count them before deciding on a one-off repair, run as the project owner:
--   select 'bookmarks' as table_name, count(*) from public.bookmarks where client_updated_at > now() + interval '5 minutes'
--   union all select 'user_notes', count(*) from public.user_notes where client_updated_at > now() + interval '5 minutes'
--   union all select 'reading_progress', count(*) from public.reading_progress where client_updated_at > now() + interval '5 minutes';
--
-- Rollback (restores the previous behavior; clamped values already stored stay as they are):
--   drop trigger if exists bookmarks_clamp_client_updated_at on public.bookmarks;
--   drop trigger if exists user_notes_clamp_client_updated_at on public.user_notes;
--   drop trigger if exists reading_progress_clamp_client_updated_at on public.reading_progress;
--   drop function if exists public.clamp_client_updated_at();

create function public.clamp_client_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  -- A NULL value is left for the NOT NULL constraint to reject, as before.
  if new.client_updated_at > now() + interval '5 minutes' then
    new.client_updated_at := now() + interval '5 minutes';
  end if;
  return new;
end;
$$;

revoke all on function public.clamp_client_updated_at() from public, anon;

create trigger bookmarks_clamp_client_updated_at
  before insert or update on public.bookmarks
  for each row execute function public.clamp_client_updated_at();

create trigger user_notes_clamp_client_updated_at
  before insert or update on public.user_notes
  for each row execute function public.clamp_client_updated_at();

create trigger reading_progress_clamp_client_updated_at
  before insert or update on public.reading_progress
  for each row execute function public.clamp_client_updated_at();
