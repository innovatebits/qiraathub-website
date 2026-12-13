-- Make the contact-report flood caps strict under concurrent calls (#92).
--
-- The caps counted existing rows and then inserted, so simultaneous calls could all see a count below
-- the cap and exceed it. A transaction-scoped advisory lock now serialises submissions, so each call
-- counts the rows committed by every earlier call. Volume is low (hard cap of 100 per hour), so the
-- brief serialisation is acceptable. Behaviour, signature, error text and grants are unchanged.
--
-- The caps remain guardrails, not identity-based rate limiting: the per-client value is still supplied
-- by the caller. Primary per-IP controls belong at the application and edge boundary (docs/ABUSE_CONTROLS.md).
--
-- Rollback: re-apply the function body from 20261204000000_contact_reports.sql (create or replace).

create or replace function public.submit_contact_report(
  p_category text,
  p_surah_number smallint,
  p_ayah_number smallint,
  p_edition text,
  p_message text,
  p_reply_email text,
  p_client_hash text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Serialise submissions so the count-then-insert caps below are strict. Released at transaction end.
  perform pg_advisory_xact_lock(hashtextextended('public.submit_contact_report', 0));

  -- Global flood cap: bounds the damage if the endpoint is called directly with the public anon key.
  if (select count(*) from public.contact_reports where created_at > now() - interval '1 hour') >= 100 then
    raise exception 'rate_limited' using errcode = 'P0001';
  end if;

  -- Best-effort per-client cap using a salted hash supplied by the application server.
  if p_client_hash is not null
    and (select count(*) from public.contact_reports
         where client_hash = p_client_hash and created_at > now() - interval '1 hour') >= 5 then
    raise exception 'rate_limited' using errcode = 'P0001';
  end if;

  insert into public.contact_reports
    (category, surah_number, ayah_number, edition, message, reply_email, client_hash)
  values
    (p_category, p_surah_number, p_ayah_number, nullif(btrim(p_edition), ''), btrim(p_message),
     nullif(btrim(p_reply_email), ''), p_client_hash);
end;
$$;
