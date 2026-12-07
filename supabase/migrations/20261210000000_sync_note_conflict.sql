-- ADR-020 step 2a (issue #11): sync_note no longer overwrites a version it was not based on.
--
-- A queued note edit carries the server version it was based on (p_base_operation_id) and the queued operations it
-- replaced (p_supersedes), added in 20261209000000. When the stored row's operation id is none of
--   * that base,
--   * the incoming operation's own id (a replay), or
--   * one of the superseded ids (the device's own earlier write whose reply was lost),
-- another device changed the note since this edit was made. The write is then NOT applied and the stored row is
-- returned unchanged; the client sees a row that is not its own operation and keeps both versions (ADR-019 decision 4).
--
-- Unchanged on purpose:
--   * No base (a create, an operation queued before step 1, an older client): today's newest-wins rule applies.
--   * A missing row: still an insert. The "gone" answer belongs to step 3 (hard delete), not here.
--   * sync_bookmark and sync_reading_progress: last writer wins (ADR-019 decision 4).
--   * The signature, the return type and the privileges: `create or replace` keeps them, so no caller changes.
--
-- Rollout: apply after 20261209000000. Rollback: re-run the sync_note definition from 20261209000000 (the same
-- function without the conflict check), or revert this migration's commit; no data is changed by this migration.

create or replace function public.sync_note(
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

  if p_base_operation_id is not null then
    -- Locked so two devices syncing the same note at once are decided one after the other.
    select * into result
    from public.user_notes
    where user_id = p_owner_id and client_id = p_client_id
    for update;

    if found
      and result.sync_operation_id <> p_base_operation_id
      and result.sync_operation_id <> p_sync_operation_id
      and not (result.sync_operation_id = any (coalesce(p_supersedes, '{}'::uuid[])))
    then
      return result;
    end if;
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
