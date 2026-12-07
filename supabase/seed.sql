-- LOCAL DEVELOPMENT SEED DATA ONLY.
--
-- Applied automatically by `bun run db:reset` against the local Supabase stack.
-- Never run this against a hosted project: it creates users with a known,
-- published password. Everything here is synthetic (reserved example.test
-- addresses, no real learner data).
--
-- Seed users (both email-confirmed, password sign-in enabled):
--   seed-a@example.test  /  LocalSeed-A-2026!   (has bookmarks, a note, progress, a preference)
--   seed-b@example.test  /  LocalSeed-B-2026!   (has a single bookmark, nothing else)
--
-- User B exists so cross-user isolation is easy to see: B must never see A's rows.
-- The fixed IDs below deliberately differ from the IDs used by supabase/tests/*.sql.

insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change,
  email_change_token_current, phone_change, phone_change_token, reauthentication_token
)
values
  (
    '00000000-0000-0000-0000-000000000000', '5eed0000-0000-4000-8000-00000000000a',
    'authenticated', 'authenticated', 'seed-a@example.test',
    extensions.crypt('LocalSeed-A-2026!', extensions.gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}', '{}', now(), now(),
    '', '', '', '', '', '', '', ''
  ),
  (
    '00000000-0000-0000-0000-000000000000', '5eed0000-0000-4000-8000-00000000000b',
    'authenticated', 'authenticated', 'seed-b@example.test',
    extensions.crypt('LocalSeed-B-2026!', extensions.gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}', '{}', now(), now(),
    '', '', '', '', '', '', '', ''
  )
on conflict (id) do nothing;

insert into auth.identities (id, provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values
  (
    gen_random_uuid(), '5eed0000-0000-4000-8000-00000000000a', '5eed0000-0000-4000-8000-00000000000a',
    '{"sub":"5eed0000-0000-4000-8000-00000000000a","email":"seed-a@example.test","email_verified":true}',
    'email', now(), now(), now()
  ),
  (
    gen_random_uuid(), '5eed0000-0000-4000-8000-00000000000b', '5eed0000-0000-4000-8000-00000000000b',
    '{"sub":"5eed0000-0000-4000-8000-00000000000b","email":"seed-b@example.test","email_verified":true}',
    'email', now(), now(), now()
  )
on conflict (provider_id, provider) do nothing;

insert into public.profiles (id, preferred_language)
values
  ('5eed0000-0000-4000-8000-00000000000a', 'en'),
  ('5eed0000-0000-4000-8000-00000000000b', 'en')
on conflict (id) do nothing;

insert into public.bookmarks (user_id, surah_number, ayah_number)
values
  ('5eed0000-0000-4000-8000-00000000000a', 1, 1),
  ('5eed0000-0000-4000-8000-00000000000a', 2, 255),
  ('5eed0000-0000-4000-8000-00000000000a', 36, 1),
  ('5eed0000-0000-4000-8000-00000000000b', 112, 1)
on conflict (user_id, surah_number, ayah_number) do nothing;

insert into public.reading_progress (user_id, surah_number, ayah_number)
values ('5eed0000-0000-4000-8000-00000000000a', 2, 255)
on conflict (user_id) do nothing;

insert into public.user_notes (user_id, surah_number, ayah_number, content)
values ('5eed0000-0000-4000-8000-00000000000a', 2, 255, 'Synthetic seed note for user A.');
