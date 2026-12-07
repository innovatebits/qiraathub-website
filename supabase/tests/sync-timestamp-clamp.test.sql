begin;

select plan(16);

-- now() is fixed for the whole transaction, so every bound below is exact.
insert into auth.users (id, aud, role, email, encrypted_password, email_confirmed_at)
values
  ('00000000-0000-4000-8000-000000000101', 'authenticated', 'authenticated', 'clamp-a@example.test', '', now()),
  ('00000000-0000-4000-8000-000000000102', 'authenticated', 'authenticated', 'clamp-b@example.test', '', now())
on conflict (id) do nothing;

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000101', true);

-- Direct writes (the table grants allow them), not through the RPCs.
insert into public.bookmarks (user_id, surah_number, ayah_number, client_updated_at)
values ('00000000-0000-4000-8000-000000000101', 1, 1, now() + interval '10 years');
select is(
  (select client_updated_at from public.bookmarks where surah_number = 1 and ayah_number = 1),
  now() + interval '5 minutes',
  'a direct insert far in the future is stored at server time plus 5 minutes'
);

insert into public.bookmarks (user_id, surah_number, ayah_number, client_updated_at)
values ('00000000-0000-4000-8000-000000000101', 1, 2, now() + interval '1 minute');
select is(
  (select client_updated_at from public.bookmarks where surah_number = 1 and ayah_number = 2),
  now() + interval '1 minute',
  'a timestamp inside the tolerance is stored exactly as sent'
);

insert into public.bookmarks (user_id, surah_number, ayah_number, client_updated_at)
values ('00000000-0000-4000-8000-000000000101', 1, 3, now() - interval '1 day');
select is(
  (select client_updated_at from public.bookmarks where surah_number = 1 and ayah_number = 3),
  now() - interval '1 day',
  'a timestamp in the past (an old offline edit) is stored exactly as sent'
);

insert into public.bookmarks (user_id, surah_number, ayah_number, client_updated_at)
values ('00000000-0000-4000-8000-000000000101', 1, 4, now() + interval '5 minutes');
select is(
  (select client_updated_at from public.bookmarks where surah_number = 1 and ayah_number = 4),
  now() + interval '5 minutes',
  'a timestamp exactly at the tolerance is kept'
);

insert into public.bookmarks (user_id, surah_number, ayah_number, client_updated_at)
values ('00000000-0000-4000-8000-000000000101', 1, 5, now() + interval '5 minutes 1 second');
select is(
  (select client_updated_at from public.bookmarks where surah_number = 1 and ayah_number = 5),
  now() + interval '5 minutes',
  'a timestamp one second past the tolerance is lowered to it'
);

update public.bookmarks set client_updated_at = now() + interval '1 year'
where surah_number = 1 and ayah_number = 3;
select is(
  (select client_updated_at from public.bookmarks where surah_number = 1 and ayah_number = 3),
  now() + interval '5 minutes',
  'a direct update to a far-future timestamp is clamped too'
);

insert into public.user_notes (user_id, client_id, surah_number, ayah_number, content, client_updated_at)
values ('00000000-0000-4000-8000-000000000101', '00000000-0000-4000-8000-0000000001a1', 1, 1, 'future note', now() + interval '10 years');
select is(
  (select client_updated_at from public.user_notes where content = 'future note'),
  now() + interval '5 minutes',
  'a direct note insert far in the future is clamped'
);

insert into public.reading_progress (user_id, surah_number, ayah_number, client_updated_at)
values ('00000000-0000-4000-8000-000000000101', 1, 1, now() + interval '10 years');
select is(
  (select client_updated_at from public.reading_progress where user_id = '00000000-0000-4000-8000-000000000101'),
  now() + interval '5 minutes',
  'a direct reading-progress insert far in the future is clamped'
);

-- Through the sync RPCs the client actually uses.
select is(
  (select client_updated_at from public.sync_bookmark(
    '00000000-0000-4000-8000-000000000101', 2::smallint, 1::smallint, now() + interval '10 years',
    gen_random_uuid(), false)),
  now() + interval '5 minutes',
  'sync_bookmark returns the clamped timestamp, so the client stores what the server holds'
);
select is(
  (select client_updated_at from public.bookmarks where surah_number = 2 and ayah_number = 1),
  now() + interval '5 minutes',
  'sync_bookmark stores the clamped timestamp'
);

select is(
  (select client_updated_at from public.sync_note(
    '00000000-0000-4000-8000-000000000101', '00000000-0000-4000-8000-0000000001a2', 2::smallint, 1::smallint,
    'rpc future note', now() + interval '10 years', gen_random_uuid(), false)),
  now() + interval '5 minutes',
  'sync_note clamps a far-future timestamp'
);

select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000102', true);
select is(
  (select client_updated_at from public.sync_reading_progress(
    '00000000-0000-4000-8000-000000000102', 3::smallint, 3::smallint, now() + interval '10 years', gen_random_uuid())),
  now() + interval '5 minutes',
  'sync_reading_progress clamps a far-future timestamp'
);

-- Ordering by client time is unchanged for honest timestamps.
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000101', true);
select public.sync_bookmark('00000000-0000-4000-8000-000000000101', 4::smallint, 4::smallint, now() - interval '2 hours', gen_random_uuid(), false);
select public.sync_bookmark('00000000-0000-4000-8000-000000000101', 4::smallint, 4::smallint, now() - interval '3 hours', gen_random_uuid(), true);
select is(
  (select client_updated_at from public.bookmarks where surah_number = 4 and ayah_number = 4),
  now() - interval '2 hours',
  'an older edit still loses to a newer one'
);
select public.sync_bookmark('00000000-0000-4000-8000-000000000101', 4::smallint, 4::smallint, now() - interval '1 hour', gen_random_uuid(), true);
select is(
  (select client_updated_at from public.bookmarks where surah_number = 4 and ayah_number = 4),
  now() - interval '1 hour',
  'a newer edit still wins'
);
select is(
  (select is_deleted from public.bookmarks where surah_number = 4 and ayah_number = 4),
  true,
  'the winning newer edit is the one that is stored (its delete flag applies)'
);

-- The accepted trade-off, pinned so a change to it is deliberate.
select public.sync_bookmark('00000000-0000-4000-8000-000000000101', 5::smallint, 5::smallint, now() + interval '10 years', gen_random_uuid(), false);
select public.sync_bookmark('00000000-0000-4000-8000-000000000101', 5::smallint, 5::smallint, now() + interval '1 minute', gen_random_uuid(), true);
select is(
  (select is_deleted from public.bookmarks where surah_number = 5 and ayah_number = 5),
  false,
  'an honest edit inside the tolerance window still loses to a record clamped to the cap'
);

select * from finish();
rollback;
