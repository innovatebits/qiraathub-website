-- ADR-020, step 1: sync_bookmark and sync_note accept two new optional parameters,
-- p_base_operation_id and p_supersedes, and IGNORE them. No behavior changes here; later steps use them.
--
-- The functions are replaced (old signature dropped, extended one created), not overloaded: PostgREST cannot choose
-- between two overloads whose defaulted parameters overlap, and a call with six or eight arguments would match both.
-- Existing callers keep working because the new parameters default to null.
--
-- Rollout: apply this migration BEFORE a client that sends the new parameters is released. A client that sends them
-- to a database without this migration gets a "function not found" error and falls back to the old call (a
-- temporary shim in apps/web/src/lib/offline/sync.ts).
--
-- Rollback: drop the extended functions and recreate the two from 20261125000001_personal_sync_functions.sql
-- (and re-grant). Nothing is stored by this migration, so no data needs reverting.

drop function public.sync_bookmark(uuid, smallint, smallint, timestamptz, uuid, boolean);
drop function public.sync_note(uuid, uuid, smallint, smallint, text, timestamptz, uuid, boolean);

create function public.sync_bookmark(
  p_owner_id uuid,
  p_surah_number smallint,
  p_ayah_number smallint,
  p_client_updated_at timestamptz,
  p_sync_operation_id uuid,
  p_is_deleted boolean,
  p_base_operation_id uuid default null,
  p_supersedes uuid[] default null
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
  p_is_deleted boolean,
  p_base_operation_id uuid default null,
  p_supersedes uuid[] default null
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

revoke all on function public.sync_bookmark(uuid, smallint, smallint, timestamptz, uuid, boolean, uuid, uuid[]) from public, anon;
revoke all on function public.sync_note(uuid, uuid, smallint, smallint, text, timestamptz, uuid, boolean, uuid, uuid[]) from public, anon;

grant execute on function public.sync_bookmark(uuid, smallint, smallint, timestamptz, uuid, boolean, uuid, uuid[]) to authenticated;
grant execute on function public.sync_note(uuid, uuid, smallint, smallint, text, timestamptz, uuid, boolean, uuid, uuid[]) to authenticated;
