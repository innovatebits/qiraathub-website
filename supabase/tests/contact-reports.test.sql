begin;

select plan(16);

-- Seed one row as the table owner so read and write checks have something to protect.
insert into public.contact_reports (category, message)
values ('other', 'Seeded report used by the access tests');

set local role anon;

select throws_ok(
  $$select count(*) from public.contact_reports$$,
  '42501',
  null,
  'anon cannot read submissions'
);

select throws_ok(
  $$insert into public.contact_reports (category, message) values ('other', 'direct insert should fail')$$,
  '42501',
  null,
  'anon cannot insert directly into the table'
);

select throws_ok(
  $$update public.contact_reports set status = 'closed'$$,
  '42501',
  null,
  'anon cannot update submissions'
);

select throws_ok(
  $$select public.submit_contact_report('quran-text', 2::smallint, 255::smallint, 'QUL Uthmani', 'Possible typo in this ayah text.', 'reader@example.test', 'hash-a')$$,
  '42501',
  null,
  'anon cannot call the function directly with the public key'
);

-- From here on, submissions come from the server action, which uses the service role.
reset role;
set local role service_role;

select lives_ok(
  $$select public.submit_contact_report('quran-text', 2::smallint, 255::smallint, 'QUL Uthmani', 'Possible typo in this ayah text.', 'reader@example.test', 'hash-a')$$,
  'the service role can submit through the function'
);

select throws_ok(
  $$select public.submit_contact_report('not-a-category', null, null, null, 'Valid length message here.', null, 'hash-b')$$,
  '23514',
  null,
  'an unknown category is rejected'
);

select throws_ok(
  $$select public.submit_contact_report('other', null, null, null, 'short', null, 'hash-b')$$,
  '23514',
  null,
  'a too-short message is rejected'
);

select throws_ok(
  $$select public.submit_contact_report('other', 200::smallint, null, null, 'Valid length message here.', null, 'hash-b')$$,
  '23514',
  null,
  'an out-of-range surah is rejected'
);

select throws_ok(
  $$select public.submit_contact_report('other', null, null, null, 'Valid length message here.', 'not-an-email', 'hash-b')$$,
  '23514',
  null,
  'a malformed reply email is rejected'
);

-- Per-client cap: hash-a already has one submission; four more are allowed and the sixth is refused.
select lives_ok(
  $$select public.submit_contact_report('bug', null, null, null, 'Second submission for the same client.', null, 'hash-a'),
           public.submit_contact_report('bug', null, null, null, 'Third submission for the same client.', null, 'hash-a'),
           public.submit_contact_report('bug', null, null, null, 'Fourth submission for the same client.', null, 'hash-a'),
           public.submit_contact_report('bug', null, null, null, 'Fifth submission for the same client.', null, 'hash-a')$$,
  'a client can submit up to the hourly cap'
);

select throws_ok(
  $$select public.submit_contact_report('bug', null, null, null, 'Sixth submission for the same client.', null, 'hash-a')$$,
  'P0001',
  'rate_limited',
  'a client over the hourly cap is rate limited'
);

-- Global cap: fill the hour to 99 rows as the table owner, then exactly one more is allowed and the next is refused.
reset role;
insert into public.contact_reports (category, message)
select 'other', 'Filler report number ' || n from generate_series(1, 99 - (select count(*)::int from public.contact_reports)) n;
set local role service_role;

select lives_ok(
  $$select public.submit_contact_report('bug', null, null, null, 'The hundredth submission this hour.', null, 'hash-g1')$$,
  'a submission is accepted up to the global hourly cap'
);

select throws_ok(
  $$select public.submit_contact_report('bug', null, null, null, 'One submission over the global cap.', null, 'hash-g2')$$,
  'P0001',
  'rate_limited',
  'a submission over the global hourly cap is rate limited'
);

-- The caps are only strict under concurrency while submissions are serialised by an advisory lock.
reset role;
select ok(
  (select prosrc from pg_proc where oid = 'public.submit_contact_report(text, smallint, smallint, text, text, text, text)'::regprocedure)
    like '%pg_advisory_xact_lock%',
  'submissions are serialised by an advisory lock so the caps hold under concurrent calls'
);
set local role authenticated;

select throws_ok(
  $$select count(*) from public.contact_reports$$,
  '42501',
  null,
  'signed-in users cannot read submissions either'
);

select throws_ok(
  $$select public.submit_contact_report('bug', null, null, null, 'A signed-in user calling the function directly.', null, 'hash-z')$$,
  '42501',
  null,
  'signed-in users cannot call the function directly either'
);

select * from finish();

rollback;
