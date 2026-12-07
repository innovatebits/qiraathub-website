begin;

select plan(11);

-- ADR-020 step 2a: sync_note does not overwrite a version the edit was not based on.
insert into auth.users (id, aud, role, email, encrypted_password, email_confirmed_at)
values
  ('00000000-0000-4000-8000-000000000601', 'authenticated', 'authenticated', 'conflict-a@example.test', '', now())
on conflict (id) do nothing;

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000601', true);

-- Operation ids: a1 = first write, b1 = an edit based on a1, c1 = another device's edit based on a1.
-- 1. A create (no base) is stored.
select public.sync_note(
  '00000000-0000-4000-8000-000000000601', '00000000-0000-4000-8000-0000000006c1', 1::smallint, 1::smallint, 'first',
  now() - interval '3 hours', '00000000-0000-4000-8000-0000000006a1', false
);
select is(
  (select content from public.user_notes where client_id = '00000000-0000-4000-8000-0000000006c1'),
  'first',
  'a create without a base is stored'
);

-- 2. An edit based on the stored version applies.
select public.sync_note(
  '00000000-0000-4000-8000-000000000601', '00000000-0000-4000-8000-0000000006c1', 1::smallint, 1::smallint, 'second',
  now() - interval '2 hours', '00000000-0000-4000-8000-0000000006b1', false,
  '00000000-0000-4000-8000-0000000006a1', null
);
select is(
  (select content from public.user_notes where client_id = '00000000-0000-4000-8000-0000000006c1'),
  'second',
  'an edit based on the stored version applies'
);

-- 3. Another device edited the version it saw (a1) while b1 is stored: not applied, the stored row comes back.
select is(
  (select (r).sync_operation_id::text || '/' || (r).content from (
    select public.sync_note(
      '00000000-0000-4000-8000-000000000601', '00000000-0000-4000-8000-0000000006c1', 1::smallint, 1::smallint, 'other device',
      now() - interval '1 hour', '00000000-0000-4000-8000-0000000006d1', false,
      '00000000-0000-4000-8000-0000000006a1', null
    ) as r
  ) s),
  '00000000-0000-4000-8000-0000000006b1/second',
  'an edit based on an older version is not applied and the stored row is returned'
);
select is(
  (select content from public.user_notes where client_id = '00000000-0000-4000-8000-0000000006c1'),
  'second',
  'the stored note is unchanged after that call'
);

-- 4. The same, with an older timestamp than the stored row: still not applied.
select public.sync_note(
  '00000000-0000-4000-8000-000000000601', '00000000-0000-4000-8000-0000000006c1', 1::smallint, 1::smallint, 'older other device',
  now() - interval '5 hours', '00000000-0000-4000-8000-0000000006d2', false,
  '00000000-0000-4000-8000-0000000006a1', null
);
select is(
  (select sync_operation_id::text from public.user_notes where client_id = '00000000-0000-4000-8000-0000000006c1'),
  '00000000-0000-4000-8000-0000000006b1',
  'an older conflicting edit is not applied either'
);

-- 5. A replay of the operation that is already stored is a no-op that returns the stored row.
select is(
  (select (r).content from (
    select public.sync_note(
      '00000000-0000-4000-8000-000000000601', '00000000-0000-4000-8000-0000000006c1', 1::smallint, 1::smallint, 'second',
      now() - interval '2 hours', '00000000-0000-4000-8000-0000000006b1', false,
      '00000000-0000-4000-8000-0000000006a1', null
    ) as r
  ) s),
  'second',
  'a replay of the stored operation is a no-op'
);

-- 6. The device's own earlier write whose reply was lost (b1 stored) is in supersedes: a later edit applies.
select public.sync_note(
  '00000000-0000-4000-8000-000000000601', '00000000-0000-4000-8000-0000000006c1', 1::smallint, 1::smallint, 'third',
  now() - interval '1 hour', '00000000-0000-4000-8000-0000000006b2', false,
  '00000000-0000-4000-8000-0000000006a1', array['00000000-0000-4000-8000-0000000006b1']::uuid[]
);
select is(
  (select content from public.user_notes where client_id = '00000000-0000-4000-8000-0000000006c1'),
  'third',
  'an edit whose supersedes lists the stored operation applies'
);

-- 7. A delete is held to the same rule: a delete based on an old version does not remove another device's edit.
select public.sync_note(
  '00000000-0000-4000-8000-000000000601', '00000000-0000-4000-8000-0000000006c1', 1::smallint, 1::smallint, 'Deleted note',
  now() - interval '30 minutes', '00000000-0000-4000-8000-0000000006d3', true,
  '00000000-0000-4000-8000-0000000006a1', null
);
select is(
  (select is_deleted from public.user_notes where client_id = '00000000-0000-4000-8000-0000000006c1'),
  false,
  'a delete based on an older version is not applied'
);

-- 8. No base (an older client, or an operation queued before step 1): today's newest-wins rule, unchanged.
select public.sync_note(
  '00000000-0000-4000-8000-000000000601', '00000000-0000-4000-8000-0000000006c1', 1::smallint, 1::smallint, 'legacy write',
  now() - interval '10 minutes', '00000000-0000-4000-8000-0000000006e1', false
);
select is(
  (select content from public.user_notes where client_id = '00000000-0000-4000-8000-0000000006c1'),
  'legacy write',
  'a write without a base still follows newest-wins'
);

-- 9. A missing row with a base is still an insert in this step (the "gone" answer is step 3).
select public.sync_note(
  '00000000-0000-4000-8000-000000000601', '00000000-0000-4000-8000-0000000006c2', 2::smallint, 2::smallint, 'orphan edit',
  now() - interval '1 hour', '00000000-0000-4000-8000-0000000006f1', false,
  '00000000-0000-4000-8000-0000000006f0', null
);
select is(
  (select content from public.user_notes where client_id = '00000000-0000-4000-8000-0000000006c2'),
  'orphan edit',
  'a missing row with a base is inserted in step 2a'
);

-- 10. Bookmarks stay last-writer-wins: a foreign stored version does not block a newer write.
select public.sync_bookmark('00000000-0000-4000-8000-000000000601', 3::smallint, 3::smallint, now() - interval '2 hours', '00000000-0000-4000-8000-000000000601', false);
select public.sync_bookmark(
  '00000000-0000-4000-8000-000000000601', 3::smallint, 3::smallint, now() - interval '1 hour', '00000000-0000-4000-8000-000000000602', true,
  '00000000-0000-4000-8000-0000000006aa', null
);
select is(
  (select is_deleted from public.bookmarks where surah_number = 3),
  true,
  'a bookmark write over a version it was not based on still applies (last writer wins)'
);

select * from finish();
rollback;
