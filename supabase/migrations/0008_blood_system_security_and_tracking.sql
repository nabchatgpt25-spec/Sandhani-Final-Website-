-- Migration 0008: Blood system security hardening, guest request tracking, and atomic pledge counting
-- Safe and idempotent; preserves the approved 90-day whole-blood rest interval.

alter table public.blood_requests
  add column if not exists tracking_code text;

alter table public.blood_requests
  add column if not exists requester_phone_hash text;

alter table public.blood_requests
  add column if not exists closed_reason text;

alter table public.blood_requests
  add column if not exists closed_at timestamptz;

create unique index if not exists idx_blood_requests_tracking_code
  on public.blood_requests (tracking_code)
  where tracking_code is not null;

alter table public.donation_records
  add column if not exists request_id text;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'fk_donation_records_request'
      and conrelid = 'public.donation_records'::regclass
  ) then
    alter table public.donation_records
      add constraint fk_donation_records_request
      foreign key (request_id)
      references public.blood_requests(id)
      on delete set null;
  end if;
end $$;

create index if not exists idx_donations_donor_date
  on public.donation_records (donor_id, date);

-- Atomic pledge RPC: prevents race conditions on responses_count and blocks closed requests.
create or replace function public.pledge_blood_request_tx(
  p_request_id text,
  p_donor_id text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_req public.blood_requests%rowtype;
  v_inserted integer := 0;
  v_count integer := 0;
begin
  select * into v_req
  from public.blood_requests
  where id = p_request_id
  for update;

  if not found then
    return jsonb_build_object('ok', false, 'status', 404, 'error', 'Blood request not found');
  end if;

  if v_req.status in ('fulfilled', 'rejected', 'expired') then
    return jsonb_build_object('ok', false, 'status', 409, 'error', 'This blood request is already closed.');
  end if;

  insert into public.request_pledges (request_id, donor_id)
  values (p_request_id, p_donor_id)
  on conflict do nothing;

  get diagnostics v_inserted = row_count;

  select count(*)::integer into v_count
  from public.request_pledges
  where request_id = p_request_id;

  update public.blood_requests
  set responses_count = v_count
  where id = p_request_id;

  return jsonb_build_object(
    'ok', true,
    'alreadyPledged', (v_inserted = 0),
    'responsesCount', v_count
  );
end;
$$;

revoke all on function public.pledge_blood_request_tx(text, text) from public, anon, authenticated;
grant execute on function public.pledge_blood_request_tx(text, text) to service_role;

-- Atomic withdraw pledge RPC: deletes pledge and recounts responses_count inside a row lock.
create or replace function public.withdraw_blood_request_pledge_tx(
  p_request_id text,
  p_donor_id text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_req public.blood_requests%rowtype;
  v_deleted integer := 0;
  v_count integer := 0;
begin
  select * into v_req
  from public.blood_requests
  where id = p_request_id
  for update;

  if not found then
    return jsonb_build_object('ok', false, 'status', 404, 'error', 'Blood request not found');
  end if;

  delete from public.request_pledges
  where request_id = p_request_id
    and donor_id = p_donor_id;

  get diagnostics v_deleted = row_count;

  select count(*)::integer into v_count
  from public.request_pledges
  where request_id = p_request_id;

  update public.blood_requests
  set responses_count = v_count
  where id = p_request_id;

  return jsonb_build_object(
    'ok', true,
    'wasPledged', (v_deleted > 0),
    'responsesCount', v_count
  );
end;
$$;

revoke all on function public.withdraw_blood_request_pledge_tx(text, text) from public, anon, authenticated;
grant execute on function public.withdraw_blood_request_pledge_tx(text, text) to service_role;

notify pgrst, 'reload schema';
