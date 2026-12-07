begin;

select plan(8);

-- ADR-020, step 1: the RPCs accept p_base_operation_id and p_supersedes and ignore them.
insert into auth.users (id, aud, role, email, encrypted_password, email_confirmed_at)
values
  ('00000000-0000-4000-8000-000000000501', 'authenticated', 'authenticated', 'base-a@example.test', '', now())
on conflict (id) do nothing;

-- One function per name: an overload would make PostgREST calls ambiguous.
select is(
  (select count(*)::int from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = 'sync_bookmark'),
  1,
  'there is exactly one sync_bookmark'
);
select is(
  (select count(*)::int from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = 'sync_note'),
  1,
  'there is exactly one sync_note'
);

-- Privileges are carried over to the new signatures.
select is(
  has_function_privilege('anon', 'public.sync_bookmark(uuid, smallint, smallint, timestamptz, uuid, boolean, uuid, uuid[])', 'execute'),
  false,
  'anon cannot execute sync_bookmark'
);
select is(
  has_function_privilege('anon', 'public.sync_note(uuid, uuid, smallint, smallint, text, timestamptz, uuid, boolean, uuid, uuid[])', 'execute'),
  false,
  'anon cannot execute sync_note'
);
select is(
  has_function_privilege('authenticated', 'public.sync_bookmark(uuid, smallint, smallint, timestamptz, uuid, boolean, uuid, uuid[])', 'execute'),
  true,
  'authenticated can execute sync_bookmark'
);

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000501', true);

-- The new parameters change nothing: a call with arbitrary values stores exactly what a call without them stores.
select public.sync_bookmark('00000000-0000-4000-8000-000000000501', 1::smallint, 1::smallint, now() - interval '1 hour', '00000000-0000-4000-8000-0000000005a1', false);
select public.sync_bookmark(
  '00000000-0000-4000-8000-000000000501', 2::smallint, 2::smallint, now() - interval '1 hour', '00000000-0000-4000-8000-0000000005a1', false,
  '00000000-0000-4000-8000-0000000005ff', array['00000000-0000-4000-8000-0000000005fe']::uuid[]
);
select is(
  (select (client_updated_at, sync_operation_id, is_deleted)::text from public.bookmarks where surah_number = 2),
  (select (client_updated_at, sync_operation_id, is_deleted)::text from public.bookmarks where surah_number = 1),
  'a bookmark written with base and supersedes is stored exactly like one written without'
);

-- A wrong base does not block a write in this step (it is ignored), and a newer write still wins.
select public.sync_bookmark(
  '00000000-0000-4000-8000-000000000501', 2::smallint, 2::smallint, now(), '00000000-0000-4000-8000-0000000005a2', true,
  '00000000-0000-4000-8000-000000000000', null
);
select is(
  (select is_deleted from public.bookmarks where surah_number = 2),
  true,
  'a base that matches nothing is ignored in step 1 and the newer write applies'
);

select public.sync_note(
  '00000000-0000-4000-8000-000000000501', '00000000-0000-4000-8000-0000000005b1', 3::smallint, 3::smallint, 'with base',
  now() - interval '1 hour', '00000000-0000-4000-8000-0000000005b2', false,
  '00000000-0000-4000-8000-0000000005fd', array[]::uuid[]
);
select is(
  (select content from public.user_notes where client_id = '00000000-0000-4000-8000-0000000005b1'),
  'with base',
  'sync_note stores a note sent with base and supersedes'
);

select * from finish();
rollback;
