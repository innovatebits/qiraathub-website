begin;

select plan(8);

-- A retry after a lost response (#11): the server committed an operation, the device never heard back and sends the
-- same operation again. Replaying it must change nothing, return the stored record, and never error or duplicate.
insert into auth.users (id, aud, role, email, encrypted_password, email_confirmed_at)
values
  ('00000000-0000-4000-8000-000000000401', 'authenticated', 'authenticated', 'retry-a@example.test', '', now())
on conflict (id) do nothing;

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000401', true);

-- Bookmark: same operation id and timestamp, sent twice.
select public.sync_bookmark('00000000-0000-4000-8000-000000000401', 1::smallint, 1::smallint, now() - interval '1 hour', '00000000-0000-4000-8000-0000000004a1', false);
select lives_ok(
  $$select public.sync_bookmark('00000000-0000-4000-8000-000000000401', 1::smallint, 1::smallint, now() - interval '1 hour', '00000000-0000-4000-8000-0000000004a1', false)$$,
  'replaying a committed bookmark operation does not error'
);
select is(
  (select count(*)::int from public.bookmarks where user_id = '00000000-0000-4000-8000-000000000401' and surah_number = 1),
  1,
  'the replay does not create a second row'
);
select is(
  (select sync_operation_id from public.sync_bookmark('00000000-0000-4000-8000-000000000401', 1::smallint, 1::smallint, now() - interval '1 hour', '00000000-0000-4000-8000-0000000004a1', false)),
  '00000000-0000-4000-8000-0000000004a1'::uuid,
  'the replay returns the stored record, so the device can acknowledge it'
);

-- A replayed delete must not undo a later edit that was committed in between (from another device).
select public.sync_bookmark('00000000-0000-4000-8000-000000000401', 2::smallint, 2::smallint, now() - interval '2 hours', '00000000-0000-4000-8000-0000000004b1', true);
select public.sync_bookmark('00000000-0000-4000-8000-000000000401', 2::smallint, 2::smallint, now() - interval '1 hour', '00000000-0000-4000-8000-0000000004b2', false);
select public.sync_bookmark('00000000-0000-4000-8000-000000000401', 2::smallint, 2::smallint, now() - interval '2 hours', '00000000-0000-4000-8000-0000000004b1', true);
select is(
  (select is_deleted from public.bookmarks where surah_number = 2 and ayah_number = 2),
  false,
  'a replayed older delete does not undo a newer edit'
);

-- Note: same operation twice keeps one row and the text.
select public.sync_note('00000000-0000-4000-8000-000000000401', '00000000-0000-4000-8000-0000000004c1', 3::smallint, 3::smallint, 'first', now() - interval '1 hour', '00000000-0000-4000-8000-0000000004c2', false);
select public.sync_note('00000000-0000-4000-8000-000000000401', '00000000-0000-4000-8000-0000000004c1', 3::smallint, 3::smallint, 'first', now() - interval '1 hour', '00000000-0000-4000-8000-0000000004c2', false);
select is(
  (select count(*)::int from public.user_notes where client_id = '00000000-0000-4000-8000-0000000004c1'),
  1,
  'a replayed note operation keeps one row'
);

-- Same timestamp with a different operation id is a different operation: the larger id wins, deterministically.
select public.sync_note('00000000-0000-4000-8000-000000000401', '00000000-0000-4000-8000-0000000004d1', 4::smallint, 4::smallint, 'low id', now() - interval '1 hour', '00000000-0000-4000-8000-000000000001', false);
select public.sync_note('00000000-0000-4000-8000-000000000401', '00000000-0000-4000-8000-0000000004d1', 4::smallint, 4::smallint, 'high id', now() - interval '1 hour', '00000000-0000-4000-8000-0000000000ff', false);
select public.sync_note('00000000-0000-4000-8000-000000000401', '00000000-0000-4000-8000-0000000004d1', 4::smallint, 4::smallint, 'low id again', now() - interval '1 hour', '00000000-0000-4000-8000-000000000001', false);
select is(
  (select content from public.user_notes where client_id = '00000000-0000-4000-8000-0000000004d1'),
  'high id',
  'at an equal timestamp the larger operation id wins, and a replay of the smaller one cannot take it back'
);

-- Reading progress: replay is a no-op.
select public.sync_reading_progress('00000000-0000-4000-8000-000000000401', 5::smallint, 5::smallint, now() - interval '1 hour', '00000000-0000-4000-8000-0000000004e1');
select public.sync_reading_progress('00000000-0000-4000-8000-000000000401', 5::smallint, 5::smallint, now() - interval '1 hour', '00000000-0000-4000-8000-0000000004e1');
select is(
  (select count(*)::int from public.reading_progress where user_id = '00000000-0000-4000-8000-000000000401'),
  1,
  'a replayed reading-progress operation keeps one row'
);
select is(
  (select surah_number from public.reading_progress where user_id = '00000000-0000-4000-8000-000000000401'),
  5::smallint,
  'and its value is unchanged'
);

select * from finish();
rollback;
