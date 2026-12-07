begin;

select plan(11);

-- Invalid and skewed client timestamps at the sync RPCs (#11). Companion to sync-timestamp-clamp.test.sql, which
-- covers the far-future clamp. now() is fixed for the whole transaction, so every bound below is exact.
insert into auth.users (id, aud, role, email, encrypted_password, email_confirmed_at)
values
  ('00000000-0000-4000-8000-000000000301', 'authenticated', 'authenticated', 'edge-a@example.test', '', now())
on conflict (id) do nothing;

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000301', true);

-- Invalid: a missing timestamp is refused (not-null violation) by all three RPCs, and nothing is stored.
select throws_ok(
  $$select public.sync_bookmark('00000000-0000-4000-8000-000000000301', 1::smallint, 1::smallint, null, gen_random_uuid(), false)$$,
  '23502',
  null,
  'sync_bookmark refuses a null timestamp'
);
select throws_ok(
  $$select public.sync_note('00000000-0000-4000-8000-000000000301', '00000000-0000-4000-8000-0000000003a1', 1::smallint, 1::smallint, 'x', null, gen_random_uuid(), false)$$,
  '23502',
  null,
  'sync_note refuses a null timestamp'
);
select throws_ok(
  $$select public.sync_reading_progress('00000000-0000-4000-8000-000000000301', 1::smallint, 1::smallint, null, gen_random_uuid())$$,
  '23502',
  null,
  'sync_reading_progress refuses a null timestamp'
);
select is(
  (select count(*)::int from public.bookmarks where user_id = '00000000-0000-4000-8000-000000000301'),
  0,
  'a refused null timestamp stores nothing'
);

-- Invalid: text that is not a timestamp fails at the type boundary, before any row is touched.
select throws_ok(
  $$select public.sync_bookmark('00000000-0000-4000-8000-000000000301', 1::smallint, 1::smallint, 'not-a-date'::timestamptz, gen_random_uuid(), false)$$,
  '22007',
  null,
  'a malformed timestamp is refused'
);

-- Edge values that are valid timestamptz: +infinity is clamped like any far-future value; -infinity is stored and
-- loses to any real timestamp.
select public.sync_bookmark('00000000-0000-4000-8000-000000000301', 2::smallint, 2::smallint, 'infinity'::timestamptz, gen_random_uuid(), false);
select is(
  (select client_updated_at from public.bookmarks where surah_number = 2 and ayah_number = 2),
  now() + interval '5 minutes',
  'infinity is clamped to the cap'
);
select public.sync_bookmark('00000000-0000-4000-8000-000000000301', 3::smallint, 3::smallint, '-infinity'::timestamptz, gen_random_uuid(), false);
select public.sync_bookmark('00000000-0000-4000-8000-000000000301', 3::smallint, 3::smallint, now() - interval '30 days', gen_random_uuid(), true);
select is(
  (select client_updated_at from public.bookmarks where surah_number = 3 and ayah_number = 3),
  now() - interval '30 days',
  '-infinity is stored but loses to any real timestamp'
);

-- Skewed device behind: its edit arrives later than a correct-clock edit but carries an older timestamp, so it
-- loses, and the RPC returns the stored winner so the device can adopt it.
select public.sync_bookmark('00000000-0000-4000-8000-000000000301', 4::smallint, 4::smallint, now() - interval '1 minute', gen_random_uuid(), false);
select is(
  (select client_updated_at from public.sync_bookmark('00000000-0000-4000-8000-000000000301', 4::smallint, 4::smallint, now() - interval '1 day', gen_random_uuid(), true)),
  now() - interval '1 minute',
  'a write from a clock one day behind returns the stored newer record'
);
select is(
  (select is_deleted from public.bookmarks where surah_number = 4 and ayah_number = 4),
  false,
  'the behind-clock delete did not apply'
);

-- Same for notes (their own RPC and conflict rule).
select public.sync_note('00000000-0000-4000-8000-000000000301', '00000000-0000-4000-8000-0000000003a2', 5::smallint, 5::smallint, 'current', now() - interval '1 minute', gen_random_uuid(), false);
select public.sync_note('00000000-0000-4000-8000-000000000301', '00000000-0000-4000-8000-0000000003a2', 5::smallint, 5::smallint, 'stale text', now() - interval '2 days', gen_random_uuid(), false);
select is(
  (select content from public.user_notes where client_id = '00000000-0000-4000-8000-0000000003a2'),
  'current',
  'a note written from a clock two days behind does not overwrite a newer note'
);

-- Skewed device ahead but inside the tolerance: accepted as sent, so it wins over an honest later edit
-- made within the next few minutes. This is the accepted trade-off of ADR-019 decision 2, pinned here.
select public.sync_bookmark('00000000-0000-4000-8000-000000000301', 6::smallint, 6::smallint, now() + interval '4 minutes', gen_random_uuid(), false);
select public.sync_bookmark('00000000-0000-4000-8000-000000000301', 6::smallint, 6::smallint, now() + interval '1 minute', gen_random_uuid(), true);
select is(
  (select is_deleted from public.bookmarks where surah_number = 6 and ayah_number = 6),
  false,
  'a clock four minutes ahead is kept as sent and beats a later honest edit'
);

select * from finish();
rollback;
