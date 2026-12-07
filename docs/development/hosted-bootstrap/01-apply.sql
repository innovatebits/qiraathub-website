-- ===========================================================================================
-- HOSTED SCHEMA BOOTSTRAP: applies the repository's 9 migrations, in order, in ONE transaction.
--
-- Run in the HOSTED project's SQL editor (check the project name in the dashboard header first).
-- All-or-nothing: if any statement fails, nothing is applied. Review before running.
-- Guarded: refuses to run if the application schema already exists.
-- This does NOT create supabase_migrations.schema_migrations. If you later adopt the Supabase CLI
-- ('supabase db push'), baseline the history first ('supabase migration repair --status applied <version>')
-- so it does not try to re-run these. Source: supabase/migrations/*.sql (unchanged, concatenated).
-- Rollback: 03-rollback.sql. Verify afterwards: 02-verify.sql.
-- ===========================================================================================

begin;

do $guard$
begin
  if to_regclass('public.profiles') is not null
     or to_regclass('public.bookmarks') is not null
     or to_regclass('public.user_notes') is not null
     or to_regclass('public.reading_progress') is not null
     or to_regclass('public.contact_reports') is not null then
    raise exception 'Application schema already exists on this project; refusing to re-apply migrations.';
  end if;
end
$guard$;

-- ----- 20261124000000_initial_schema.sql -----
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  preferred_language text not null default 'en',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.bookmarks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  surah_number smallint not null check (surah_number between 1 and 114),
  ayah_number smallint not null check (ayah_number between 1 and 286),
  created_at timestamptz not null default now(),
  unique (user_id, surah_number, ayah_number)
);

create table public.reading_progress (
  user_id uuid primary key references auth.users (id) on delete cascade,
  surah_number smallint not null check (surah_number between 1 and 114),
  ayah_number smallint not null check (ayah_number between 1 and 286),
  updated_at timestamptz not null default now()
);

create table public.user_notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  surah_number smallint not null check (surah_number between 1 and 114),
  ayah_number smallint not null check (ayah_number between 1 and 286),
  content text not null check (char_length(content) between 1 and 10000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();
create trigger reading_progress_set_updated_at
  before update on public.reading_progress
  for each row execute function public.set_updated_at();
create trigger user_notes_set_updated_at
  before update on public.user_notes
  for each row execute function public.set_updated_at();

create index bookmarks_user_id_idx on public.bookmarks (user_id);
create index user_notes_user_id_idx on public.user_notes (user_id);

alter table public.profiles enable row level security;
alter table public.bookmarks enable row level security;
alter table public.reading_progress enable row level security;
alter table public.user_notes enable row level security;

create policy "Users can read their own profile"
  on public.profiles for select
  using ((select auth.uid()) = id);
create policy "Users can create their own profile"
  on public.profiles for insert
  with check ((select auth.uid()) = id);
create policy "Users can update their own profile"
  on public.profiles for update
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

create policy "Users can manage their own bookmarks"
  on public.bookmarks for all
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users can manage their own reading progress"
  on public.reading_progress for all
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users can manage their own notes"
  on public.user_notes for all
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- ----- 20261125000000_offline_personal_sync.sql -----
alter table public.bookmarks
  add column client_updated_at timestamptz not null default now(),
  add column sync_operation_id uuid not null default gen_random_uuid(),
  add column is_deleted boolean not null default false;

alter table public.user_notes
  add column client_id uuid not null default gen_random_uuid(),
  add column client_updated_at timestamptz not null default now(),
  add column sync_operation_id uuid not null default gen_random_uuid(),
  add column is_deleted boolean not null default false;

create unique index user_notes_user_client_id_key
  on public.user_notes (user_id, client_id);

alter table public.reading_progress
  add column client_updated_at timestamptz not null default now(),
  add column sync_operation_id uuid not null default gen_random_uuid();

-- ----- 20261125000001_personal_sync_functions.sql -----
create function public.sync_bookmark(
  p_owner_id uuid,
  p_surah_number smallint,
  p_ayah_number smallint,
  p_client_updated_at timestamptz,
  p_sync_operation_id uuid,
  p_is_deleted boolean
)
returns public.bookmarks
language plpgsql
set search_path = ''
as $$
declare
  result public.bookmarks;
begin
  if auth.uid() is null or auth.uid() <> p_owner_id then
    raise exception 'Sync owner does not match the authenticated user' using errcode = '42501';
  end if;

  insert into public.bookmarks as current_record (
    user_id, surah_number, ayah_number, client_updated_at, sync_operation_id, is_deleted
  ) values (
    p_owner_id, p_surah_number, p_ayah_number, p_client_updated_at, p_sync_operation_id, p_is_deleted
  )
  on conflict (user_id, surah_number, ayah_number) do update set
    client_updated_at = excluded.client_updated_at,
    sync_operation_id = excluded.sync_operation_id,
    is_deleted = excluded.is_deleted
  where (current_record.client_updated_at, current_record.sync_operation_id)
    < (excluded.client_updated_at, excluded.sync_operation_id)
  returning * into result;

  if not found then
    select * into result
    from public.bookmarks
    where user_id = p_owner_id
      and surah_number = p_surah_number
      and ayah_number = p_ayah_number;
  end if;

  return result;
end;
$$;

create function public.sync_note(
  p_owner_id uuid,
  p_client_id uuid,
  p_surah_number smallint,
  p_ayah_number smallint,
  p_content text,
  p_client_updated_at timestamptz,
  p_sync_operation_id uuid,
  p_is_deleted boolean
)
returns public.user_notes
language plpgsql
set search_path = ''
as $$
declare
  result public.user_notes;
begin
  if auth.uid() is null or auth.uid() <> p_owner_id then
    raise exception 'Sync owner does not match the authenticated user' using errcode = '42501';
  end if;

  insert into public.user_notes as current_record (
    user_id, client_id, surah_number, ayah_number, content,
    client_updated_at, sync_operation_id, is_deleted
  ) values (
    p_owner_id, p_client_id, p_surah_number, p_ayah_number, p_content,
    p_client_updated_at, p_sync_operation_id, p_is_deleted
  )
  on conflict (user_id, client_id) do update set
    surah_number = excluded.surah_number,
    ayah_number = excluded.ayah_number,
    content = excluded.content,
    client_updated_at = excluded.client_updated_at,
    sync_operation_id = excluded.sync_operation_id,
    is_deleted = excluded.is_deleted
  where (current_record.client_updated_at, current_record.sync_operation_id)
    < (excluded.client_updated_at, excluded.sync_operation_id)
  returning * into result;

  if not found then
    select * into result
    from public.user_notes
    where user_id = p_owner_id and client_id = p_client_id;
  end if;

  return result;
end;
$$;

create function public.sync_reading_progress(
  p_owner_id uuid,
  p_surah_number smallint,
  p_ayah_number smallint,
  p_client_updated_at timestamptz,
  p_sync_operation_id uuid
)
returns public.reading_progress
language plpgsql
set search_path = ''
as $$
declare
  result public.reading_progress;
begin
  if auth.uid() is null or auth.uid() <> p_owner_id then
    raise exception 'Sync owner does not match the authenticated user' using errcode = '42501';
  end if;

  insert into public.reading_progress as current_record (
    user_id, surah_number, ayah_number, client_updated_at, sync_operation_id
  ) values (
    p_owner_id, p_surah_number, p_ayah_number, p_client_updated_at, p_sync_operation_id
  )
  on conflict (user_id) do update set
    surah_number = excluded.surah_number,
    ayah_number = excluded.ayah_number,
    client_updated_at = excluded.client_updated_at,
    sync_operation_id = excluded.sync_operation_id
  where (current_record.client_updated_at, current_record.sync_operation_id)
    < (excluded.client_updated_at, excluded.sync_operation_id)
  returning * into result;

  if not found then
    select * into result
    from public.reading_progress
    where user_id = p_owner_id;
  end if;

  return result;
end;
$$;

revoke all on function public.sync_bookmark(uuid, smallint, smallint, timestamptz, uuid, boolean) from public, anon;
revoke all on function public.sync_note(uuid, uuid, smallint, smallint, text, timestamptz, uuid, boolean) from public, anon;
revoke all on function public.sync_reading_progress(uuid, smallint, smallint, timestamptz, uuid) from public, anon;

grant execute on function public.sync_bookmark(uuid, smallint, smallint, timestamptz, uuid, boolean) to authenticated;
grant execute on function public.sync_note(uuid, uuid, smallint, smallint, text, timestamptz, uuid, boolean) to authenticated;
grant execute on function public.sync_reading_progress(uuid, smallint, smallint, timestamptz, uuid) to authenticated;

-- ----- 20261125000002_profile_reader_preferences.sql -----
alter table public.profiles
  add column reader_preferences jsonb not null default '{
    "readingMode": "continuous",
    "translationId": "saheeh-international",
    "showTransliteration": true,
    "arabicFontSize": "comfortable"
  }'::jsonb,
  add constraint profiles_reader_preferences_valid check (
    jsonb_typeof(reader_preferences) = 'object'
    and reader_preferences ?& array[
      'readingMode',
      'translationId',
      'showTransliteration',
      'arabicFontSize'
    ]
    and (reader_preferences - array[
      'readingMode',
      'translationId',
      'showTransliteration',
      'arabicFontSize'
    ]) = '{}'::jsonb
    and reader_preferences->>'readingMode' in ('continuous', 'mushaf')
    and reader_preferences->>'translationId' in ('saheeh-international', 'none')
    and jsonb_typeof(reader_preferences->'showTransliteration') = 'boolean'
    and reader_preferences->>'arabicFontSize' in ('comfortable', 'large')
  );

-- ----- 20261125000003_grant_authenticated_user_data.sql -----
-- Table grants are required in addition to RLS policies. These grants allow
-- authenticated clients to perform CRUD operations; the policies in the
-- initial schema continue to restrict every operation to the owning user.
grant select, insert, update, delete
  on table public.profiles, public.bookmarks, public.reading_progress, public.user_notes
  to authenticated;

-- ----- 20261125000004_revoke_anon_user_data.sql -----
-- Personal data is only available to signed-in users. Remove any default
-- privileges the anon role may hold so access is denied at the grant level,
-- independent of platform defaults and in addition to RLS policies.
revoke all
  on table public.profiles, public.bookmarks, public.reading_progress, public.user_notes
  from anon;

-- ----- 20261204000000_contact_reports.sql -----
-- Contact and "report an error" submissions.
--
-- Access model: nobody reads or writes this table directly. The table has RLS enabled with no policies
-- and every table privilege is revoked from anon and authenticated. Anonymous visitors can only call
-- public.submit_contact_report(), which validates input and applies flood limits. Reading submissions is
-- an operator task done through the Supabase dashboard or the service role.
--
-- Rollback:
--   drop function if exists public.submit_contact_report(text, smallint, smallint, text, text, text, text);
--   drop table if exists public.contact_reports;

create table public.contact_reports (
  id uuid primary key default gen_random_uuid(),
  category text not null
    check (category in ('quran-text', 'translation', 'audio', 'content-rights', 'bug', 'other')),
  surah_number smallint check (surah_number between 1 and 114),
  ayah_number smallint check (ayah_number between 1 and 286),
  edition text check (edition is null or char_length(edition) <= 120),
  message text not null check (char_length(message) between 10 and 4000),
  reply_email text check (reply_email is null or (char_length(reply_email) <= 254 and reply_email like '%_@_%.__%')),
  client_hash text check (client_hash is null or char_length(client_hash) <= 128),
  status text not null default 'new' check (status in ('new', 'triaged', 'closed')),
  created_at timestamptz not null default now()
);

create index contact_reports_created_at_idx on public.contact_reports (created_at desc);
create index contact_reports_client_hash_idx on public.contact_reports (client_hash, created_at desc);

alter table public.contact_reports enable row level security;
revoke all on table public.contact_reports from anon, authenticated;

create function public.submit_contact_report(
  p_category text,
  p_surah_number smallint,
  p_ayah_number smallint,
  p_edition text,
  p_message text,
  p_reply_email text,
  p_client_hash text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Global flood cap: bounds the damage if the endpoint is called directly with the public anon key.
  if (select count(*) from public.contact_reports where created_at > now() - interval '1 hour') >= 100 then
    raise exception 'rate_limited' using errcode = 'P0001';
  end if;

  -- Best-effort per-client cap using a salted hash supplied by the application server.
  if p_client_hash is not null
    and (select count(*) from public.contact_reports
         where client_hash = p_client_hash and created_at > now() - interval '1 hour') >= 5 then
    raise exception 'rate_limited' using errcode = 'P0001';
  end if;

  insert into public.contact_reports
    (category, surah_number, ayah_number, edition, message, reply_email, client_hash)
  values
    (p_category, p_surah_number, p_ayah_number, nullif(btrim(p_edition), ''), btrim(p_message),
     nullif(btrim(p_reply_email), ''), p_client_hash);
end;
$$;

revoke all on function public.submit_contact_report(text, smallint, smallint, text, text, text, text) from public;
grant execute on function public.submit_contact_report(text, smallint, smallint, text, text, text, text)
  to anon, authenticated;

-- ----- 20261204000001_delete_my_account.sql -----
-- Self-service account deletion.
--
-- A signed-in user can delete their own account. The function runs as its owner (needed to remove the row
-- from auth.users) but only ever deletes the caller's own row, identified by auth.uid(). Profiles, bookmarks,
-- reading progress and notes reference auth.users with ON DELETE CASCADE, so they are removed with it, as are
-- the user's sessions and identities.
--
-- Access: anon and public are denied. Only the authenticated role may execute it.
--
-- Rollback (function only; deleted accounts cannot be restored):
--   drop function if exists public.delete_my_account();

create function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller uuid := auth.uid();
begin
  if caller is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;

  delete from auth.users where id = caller;
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

-- ----- 20261207000000_harden_personal_data_rls.sql -----
-- Defense in depth for personal-data tables.
--
-- RLS policies and table grants are both required. FORCE ROW LEVEL SECURITY
-- prevents table owners/non-superuser roles from accidentally bypassing the
-- owner-only policies used by application and RPC connections.

alter table public.profiles force row level security;
alter table public.bookmarks force row level security;
alter table public.reading_progress force row level security;
alter table public.user_notes force row level security;

revoke all
  on table public.profiles, public.bookmarks, public.reading_progress, public.user_notes
  from public, anon;

grant select, insert, update, delete
  on table public.profiles, public.bookmarks, public.reading_progress, public.user_notes
  to authenticated;

commit;
