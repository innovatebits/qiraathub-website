-- Drops three single-column indexes that duplicate the leading column of an existing
-- unique constraint/index, so they only add write cost and storage.
--   bookmarks_user_id_idx                   -> unique (user_id, surah_number, ayah_number)
--   user_notes_user_id_idx                  -> user_notes_user_client_id_key (user_id, client_id)
--   learning_plan_enrollments_user_id_idx   -> unique (user_id, plan_slug)
--
-- Rollback: recreate the indexes, for example
--   create index bookmarks_user_id_idx on public.bookmarks (user_id);
--   create index user_notes_user_id_idx on public.user_notes (user_id);
--   create index learning_plan_enrollments_user_id_idx on public.learning_plan_enrollments (user_id);

drop index if exists public.bookmarks_user_id_idx;
drop index if exists public.user_notes_user_id_idx;
drop index if exists public.learning_plan_enrollments_user_id_idx;
