-- Retention for contact reports: delete a report 90 days after it is closed.
--
-- Reports hold a free-text message and an optional reply email, so they should not be kept indefinitely.
--   * closed_at records when status became 'closed' (set by trigger, cleared if reopened). Rows that are
--     already closed are given closed_at = now(), so the 90 days start at this migration, not earlier.
--   * purge_closed_contact_reports() deletes closed reports past the window and returns the row count.
--     It is not callable by anon or authenticated.
--   * pg_cron runs it daily. Reports that are never closed are not deleted: close them to start the clock.
--
-- Deleted rows cannot be recovered. Take a backup first if you need to keep any history.
--
-- Requires the pg_cron extension. On a hosted project, enable it first (Database > Extensions) if
-- `create extension` is not permitted for the migration role.
--
-- Rollback:
--   select cron.unschedule('purge-closed-contact-reports');
--   drop function if exists public.purge_closed_contact_reports(interval);
--   drop trigger if exists contact_reports_set_closed_at on public.contact_reports;
--   drop function if exists public.set_contact_report_closed_at();
--   alter table public.contact_reports drop column closed_at;

alter table public.contact_reports add column closed_at timestamptz;

update public.contact_reports set closed_at = now() where status = 'closed';

create function public.set_contact_report_closed_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status = 'closed' and old.status is distinct from 'closed' then
    new.closed_at = now();
  elsif new.status <> 'closed' then
    new.closed_at = null;
  end if;
  return new;
end;
$$;

create trigger contact_reports_set_closed_at
  before update of status on public.contact_reports
  for each row execute function public.set_contact_report_closed_at();

create index contact_reports_closed_at_idx on public.contact_reports (closed_at) where closed_at is not null;

create function public.purge_closed_contact_reports(p_retention interval default interval '90 days')
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  deleted integer;
begin
  delete from public.contact_reports
  where status = 'closed' and closed_at is not null and closed_at < now() - p_retention;
  get diagnostics deleted = row_count;
  return deleted;
end;
$$;

revoke all on function public.purge_closed_contact_reports(interval) from public, anon, authenticated;

create extension if not exists pg_cron;

select cron.schedule(
  'purge-closed-contact-reports',
  '17 3 * * *',
  $$select public.purge_closed_contact_reports()$$
);
