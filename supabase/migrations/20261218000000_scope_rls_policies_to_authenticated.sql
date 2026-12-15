-- Scope every user-data RLS policy to the `authenticated` role.
--
-- The policies were created without a TO clause, so they applied to PUBLIC (every role). Anonymous access
-- was already blocked by revoked table grants and by `auth.uid()` being null for anon, so this is defence
-- in depth: if a grant to anon were ever added by mistake, RLS would still deny it instead of evaluating
-- the policy. ALTER POLICY changes the role list in place, so there is no moment without a policy.
--
-- service_role and the table owner bypass RLS and are unaffected. Behaviour for signed-in users is unchanged.
--
-- Rollback (restores the previous PUBLIC scope), for each policy:
--   alter policy "<name>" on public.<table> to public;

alter policy "Users can read their own profile" on public.profiles to authenticated;
alter policy "Users can create their own profile" on public.profiles to authenticated;
alter policy "Users can update their own profile" on public.profiles to authenticated;
alter policy "Users can manage their own bookmarks" on public.bookmarks to authenticated;
alter policy "Users can manage their own reading progress" on public.reading_progress to authenticated;
alter policy "Users can manage their own notes" on public.user_notes to authenticated;
alter policy "Users can manage their own reading days" on public.reading_days to authenticated;
alter policy "Users can manage their own plan enrolments" on public.learning_plan_enrollments to authenticated;
