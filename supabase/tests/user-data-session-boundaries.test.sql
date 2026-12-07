begin;

-- Issue #10: forged owner IDs, ownership transfer, expired/revoked sessions and
-- privileged-function grants. Uses synthetic users only; everything rolls back.

select plan(22);

insert into auth.users (id, aud, role, email, encrypted_password, email_confirmed_at)
values
  ('00000000-0000-4000-8000-0000000000a1', 'authenticated', 'authenticated', 'user-a@example.test', '', now()),
  ('00000000-0000-4000-8000-0000000000b1', 'authenticated', 'authenticated', 'user-b@example.test', '', now())
on conflict (id) do nothing;

insert into public.profiles (id, preferred_language)
values
  ('00000000-0000-4000-8000-0000000000a1', 'en'),
  ('00000000-0000-4000-8000-0000000000b1', 'ar');

insert into public.bookmarks (user_id, surah_number, ayah_number)
values
  ('00000000-0000-4000-8000-0000000000a1', 1, 1),
  ('00000000-0000-4000-8000-0000000000b1', 2, 1);

insert into public.reading_progress (user_id, surah_number, ayah_number)
values
  ('00000000-0000-4000-8000-0000000000a1', 1, 2),
  ('00000000-0000-4000-8000-0000000000b1', 2, 2);

insert into public.user_notes (user_id, client_id, surah_number, ayah_number, content)
values
  ('00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-0000000000c1', 1, 1, 'A synthetic note'),
  ('00000000-0000-4000-8000-0000000000b1', '00000000-0000-4000-8000-0000000000c2', 2, 1, 'B synthetic note');

create function pg_temp.affected_rows(statement text)
returns integer
language plpgsql
as $$
declare
  affected integer;
begin
  execute statement;
  get diagnostics affected = row_count;
  return affected;
end;
$$;

-- User A attacks User B's rows.
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-0000000000a1', true);

select throws_ok(
  $$insert into public.profiles (id, preferred_language) values ('00000000-0000-4000-8000-0000000000b1', 'en')$$,
  '42501', null, 'a user cannot insert a profile for another user'
);
select throws_ok(
  $$update public.bookmarks set user_id = '00000000-0000-4000-8000-0000000000b1' where user_id = '00000000-0000-4000-8000-0000000000a1'$$,
  '42501', null, 'a user cannot transfer their bookmark to another owner'
);
select throws_ok(
  $$update public.user_notes set user_id = '00000000-0000-4000-8000-0000000000b1' where user_id = '00000000-0000-4000-8000-0000000000a1'$$,
  '42501', null, 'a user cannot transfer their note to another owner'
);
select throws_ok(
  $$update public.reading_progress set user_id = '00000000-0000-4000-8000-0000000000b1' where user_id = '00000000-0000-4000-8000-0000000000a1'$$,
  '42501', null, 'a user cannot transfer their reading progress to another owner'
);
select throws_ok(
  $$insert into public.user_notes (user_id, surah_number, ayah_number, content) values ('00000000-0000-4000-8000-0000000000b1', 1, 1, 'forged')$$,
  '42501', null, 'a user cannot create a note owned by another user'
);
select throws_ok(
  $$insert into public.reading_progress (user_id, surah_number, ayah_number) values ('00000000-0000-4000-8000-0000000000b1', 9, 9) on conflict (user_id) do nothing$$,
  '42501', null, 'a user cannot create reading progress for another user'
);
select is(pg_temp.affected_rows($$delete from public.bookmarks where user_id = '00000000-0000-4000-8000-0000000000b1'$$), 0, 'a user cannot delete another user bookmark');
select is(pg_temp.affected_rows($$delete from public.reading_progress where user_id = '00000000-0000-4000-8000-0000000000b1'$$), 0, 'a user cannot delete another user reading progress');
select is(pg_temp.affected_rows($$update public.user_notes set content = 'tampered' where user_id = '00000000-0000-4000-8000-0000000000b1'$$), 0, 'a user cannot edit another user note');
select is(pg_temp.affected_rows($$update public.reading_progress set ayah_number = 9 where user_id = '00000000-0000-4000-8000-0000000000b1'$$), 0, 'a user cannot edit another user reading progress');
select is(pg_temp.affected_rows($$delete from public.profiles where id = '00000000-0000-4000-8000-0000000000b1'$$), 0, 'a user cannot delete another user profile');
select throws_ok(
  $$select public.sync_note('00000000-0000-4000-8000-0000000000b1', '00000000-0000-4000-8000-0000000000c2', 2::smallint, 1::smallint, 'forged', '2099-01-01T00:00:00Z', '00000000-0000-4000-8000-0000000000d1', false)$$,
  '42501', 'Sync owner does not match the authenticated user', 'note sync RPC rejects another owner ID'
);
select throws_ok(
  $$select public.sync_reading_progress('00000000-0000-4000-8000-0000000000b1', 9::smallint, 9::smallint, '2099-01-01T00:00:00Z', '00000000-0000-4000-8000-0000000000d2')$$,
  '42501', 'Sync owner does not match the authenticated user', 'progress sync RPC rejects another owner ID'
);
select is(
  (select content from public.user_notes where client_id = '00000000-0000-4000-8000-0000000000c1'),
  'A synthetic note',
  'the owner note is unchanged after the forged attempts'
);

-- An expired or revoked session reaches the database as the authenticated role
-- with no verified subject. It must behave like a signed-out visitor.
select set_config('request.jwt.claim.sub', '', true);

select is((select count(*)::integer from public.bookmarks), 0, 'an expired session sees no bookmarks');
select is((select count(*)::integer from public.user_notes), 0, 'an expired session sees no notes');
select is((select count(*)::integer from public.reading_progress), 0, 'an expired session sees no reading progress');
select is((select count(*)::integer from public.profiles), 0, 'an expired session sees no profiles');
select throws_ok(
  $$select public.sync_bookmark('00000000-0000-4000-8000-0000000000a1', 1::smallint, 1::smallint, '2099-01-01T00:00:00Z', '00000000-0000-4000-8000-0000000000d3', false)$$,
  '42501', 'Sync owner does not match the authenticated user', 'an expired session cannot run the bookmark sync RPC'
);
select throws_ok(
  $$delete from auth.users$$,
  '42501', null, 'an expired session cannot delete from auth.users directly'
);
select throws_ok(
  $$select public.delete_my_account()$$,
  '28000', 'not_authenticated', 'an expired session cannot delete an account'
);

-- Anonymous callers cannot reach the privileged account-deletion function.
set local role anon;
select throws_ok(
  $$select public.delete_my_account()$$,
  '42501', null, 'a signed-out visitor cannot execute account deletion'
);

select * from finish();
rollback;
