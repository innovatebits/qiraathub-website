-- Defense in depth for personal-data tables.
--
-- RLS policies and table grants are both required. FORCE ROW LEVEL SECURITY
-- prevents table owners/non-superuser roles from accidentally bypassing the
-- owner-only policies used by application and RPC connections.

alter table public.profiles force row level security;
alter table public.bookmarks force row level security;
alter table public.reading_progress force row level security;
alter table public.user_notes force row level security;

revoke all
  on table public.profiles, public.bookmarks, public.reading_progress, public.user_notes
  from public, anon;

grant select, insert, update, delete
  on table public.profiles, public.bookmarks, public.reading_progress, public.user_notes
  to authenticated;
