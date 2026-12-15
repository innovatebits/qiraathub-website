begin;

select plan(2);

-- Every policy in `public` must name the authenticated role, so a stray grant to anon cannot reach a policy.
select is(
  (select count(*)::int from pg_policies where schemaname = 'public' and roles <> '{authenticated}'::name[]),
  0,
  'every public-schema RLS policy is scoped to authenticated only'
);

select cmp_ok(
  (select count(*)::int from pg_policies where schemaname = 'public'),
  '>=',
  8,
  'the expected user-data policies still exist'
);

select * from finish();

rollback;
