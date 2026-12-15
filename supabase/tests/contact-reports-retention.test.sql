begin;

select plan(8);

insert into public.contact_reports (id, category, message, status)
values
  ('00000000-0000-0000-0000-000000000001', 'bug', 'Open report that must survive the purge', 'new'),
  ('00000000-0000-0000-0000-000000000002', 'bug', 'Recently closed report that must survive', 'new'),
  ('00000000-0000-0000-0000-000000000003', 'bug', 'Report closed long ago that must be deleted', 'new');

-- Closing sets closed_at; reopening clears it.
update public.contact_reports set status = 'closed' where id in ('00000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000003');
select isnt((select closed_at from public.contact_reports where id = '00000000-0000-0000-0000-000000000002'), null, 'closing a report sets closed_at');
select is((select closed_at from public.contact_reports where id = '00000000-0000-0000-0000-000000000001'), null, 'an open report has no closed_at');

update public.contact_reports set status = 'triaged' where id = '00000000-0000-0000-0000-000000000002';
select is((select closed_at from public.contact_reports where id = '00000000-0000-0000-0000-000000000002'), null, 'reopening a report clears closed_at');
update public.contact_reports set status = 'closed' where id = '00000000-0000-0000-0000-000000000002';

-- Age one report past the window, as the table owner.
update public.contact_reports set closed_at = now() - interval '91 days' where id = '00000000-0000-0000-0000-000000000003';

select is(public.purge_closed_contact_reports(), 1, 'the purge deletes exactly the report closed more than 90 days ago');
select is(
  (select count(*)::int from public.contact_reports where id in ('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000002')),
  2,
  'open and recently closed reports are kept'
);

set local role anon;
select throws_ok($$select public.purge_closed_contact_reports()$$, '42501', null, 'anon cannot run the purge');
reset role;
set local role authenticated;
select throws_ok($$select public.purge_closed_contact_reports()$$, '42501', null, 'signed-in users cannot run the purge');
reset role;

select is(
  (select count(*)::int from cron.job where jobname = 'purge-closed-contact-reports'),
  1,
  'the daily purge job is scheduled'
);

select * from finish();

rollback;
