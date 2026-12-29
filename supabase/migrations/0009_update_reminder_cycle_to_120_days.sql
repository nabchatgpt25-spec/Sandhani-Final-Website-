-- Sondhani SZMC Migration 0009: Update Donor Reminder Cycle to 120 Days
-- Additive and idempotent. Does NOT alter historical donation_records or prior migrations.
-- Note: The 120-day interval is a Sondhani reminder/rest cycle only and does NOT
-- represent medical eligibility; clinical screening at SZMC remains separate.

create or replace function public.approve_donation_tx(
  p_donation_id text,
  p_actor_name text,
  p_actor_role text,
  p_notes text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_don public.donation_records%rowtype;
  v_donor public.donors%rowtype;
  v_verified_date text;
  v_today text;
  v_don_date date;
  v_last_date date;
  v_latest_date date;
  v_next_elig_date date;
  v_next_elig text;
  v_next_status text;
  v_prev_count integer;
  v_new_count integer;
  v_cert_seq bigint;
  v_cert_id text;
  v_achievement_name text := 'VOLUNTARY BLOOD DONATION';
  v_achievements jsonb;
  v_tier record;
  v_notif_id text;
  v_verifier_label text;
begin
  select * into v_don from public.donation_records where id = p_donation_id for update;
  if not found then
    return jsonb_build_object('error', 'Donation record not found', 'status', 404);
  end if;

  if v_don.status = 'verified' then
    return jsonb_build_object('error', 'Donation is already verified', 'status', 409);
  end if;

  select * into v_donor from public.donors where id = v_don.donor_id for update;
  if not found then
    return jsonb_build_object('error', 'Target donor not found', 'status', 404);
  end if;

  v_today := to_char(current_date, 'YYYY-MM-DD');
  v_don_date := case
    when v_don.date ~ '^\d{4}-\d{2}-\d{2}$' then v_don.date::date
    else current_date
  end;
  v_last_date := case
    when v_donor.last_donation_date ~ '^\d{4}-\d{2}-\d{2}$' then v_donor.last_donation_date::date
    else null
  end;
  v_latest_date := coalesce(greatest(v_last_date, v_don_date), v_don_date);
  v_next_elig_date := (v_latest_date + interval '120 days')::date;
  if current_date < v_next_elig_date then
    v_next_elig := to_char(v_next_elig_date, 'YYYY-MM-DD');
    v_next_status := case when v_donor.availability_status = 'inactive' then 'inactive' else 'ineligible' end;
  else
    v_next_elig := 'Ready';
    v_next_status := case when v_donor.availability_status = 'inactive' then 'inactive' else 'available' end;
  end if;
  v_verified_date := to_char(current_date, 'DD Mon YYYY');
  v_prev_count := greatest(0, coalesce(v_donor.donation_count, 0));
  v_new_count := v_prev_count + 1;
  v_verifier_label := p_actor_name || ' (' || case when p_actor_role = 'super_admin' then 'Super Admin' else 'Admin' end || ')';

  update public.donation_records
  set status = 'verified',
      verified_by = v_verifier_label,
      verified_date = v_verified_date,
      verification_notes = coalesce(nullif(trim(p_notes), ''), 'Verified by Sondhani Admin Desk')
  where id = p_donation_id;

  if v_new_count >= 25 then v_achievement_name := 'SONDHANI LEGEND';
  elsif v_new_count >= 15 then v_achievement_name := 'SONDHANI HERO';
  elsif v_new_count >= 10 then v_achievement_name := 'PLATINUM DONOR';
  elsif v_new_count >= 7 then v_achievement_name := 'GOLD DONOR';
  elsif v_new_count >= 5 then v_achievement_name := 'SILVER DONOR';
  elsif v_new_count >= 3 then v_achievement_name := 'BRONZE DONOR';
  elsif v_new_count >= 1 then v_achievement_name := 'FIRST DROP';
  end if;

  v_achievements := case
    when jsonb_typeof(v_donor.achievements) = 'array' then v_donor.achievements
    else '[]'::jsonb
  end;

  for v_tier in
    select * from (values
      ('first_drop', 'FIRST DROP', '1 verified blood donation completed with Sondhani SZMC.', 1, 'common', 'Droplet'),
      ('bronze_donor', 'BRONZE DONOR', 'Completed 3 verified donations saving critical patients.', 3, 'bronze', 'Shield'),
      ('silver_donor', 'SILVER DONOR', 'Completed 5 verified blood donations for SZMC patients.', 5, 'silver', 'Award'),
      ('gold_donor', 'GOLD DONOR', 'Completed 7 verified donations with outstanding dedication.', 7, 'gold', 'Medal'),
      ('platinum_donor', 'PLATINUM DONOR', '10 verified donations honoring humanitarian excellence.', 10, 'platinum', 'Crown'),
      ('sondhani_hero', 'SONDHANI HERO', '15 verified donations. A pillar of life in the SZMC community.', 15, 'hero', 'Flame'),
      ('sondhani_legend', 'SONDHANI LEGEND', '25+ verified blood donations. An enduring humanitarian legacy.', 25, 'legend', 'Sparkles')
    ) as t(id, name, description, threshold, rarity, icon)
  loop
    if v_new_count >= v_tier.threshold and not exists (
      select 1 from jsonb_array_elements(v_achievements) elem where elem->>'id' = v_tier.id
    ) then
      v_achievements := v_achievements || jsonb_build_array(
        jsonb_build_object(
          'id', v_tier.id,
          'name', v_tier.name,
          'description', v_tier.description,
          'threshold', v_tier.threshold,
          'rarity', v_tier.rarity,
          'icon', v_tier.icon,
          'unlockedAt', v_today
        )
      );
    end if;
  end loop;

  v_cert_seq := nextval('public.certificate_serial_seq');
  v_cert_id := 'SDN-CERT-' || to_char(current_date, 'YYYY') || '-' || lpad(v_cert_seq::text, 6, '0');
  v_notif_id := 'notif-' || extract(epoch from clock_timestamp())::bigint::text || '-' || floor(random() * 1000)::int::text;

  update public.donors
  set donation_count = v_new_count,
      certificates_count = greatest(0, coalesce(v_donor.certificates_count, 0)) + 1,
      last_donation_date = to_char(v_latest_date, 'YYYY-MM-DD'),
      estimated_next_eligibility = v_next_elig,
      availability_status = v_next_status,
      achievements = v_achievements
  where id = v_donor.id;

  insert into public.certificates (
    id, donor_id, donor_name, achievement_name, verified_donation_count,
    issue_date, authorized_signer, qr_code_url
  ) values (
    v_cert_id,
    v_donor.id,
    v_donor.full_name,
    v_achievement_name,
    v_new_count,
    v_today,
    'President & GS, Sondhani SZMC',
    '/?cert=' || v_cert_id
  );

  insert into public.notifications (
    id, user_id, type, title, message, timestamp, is_read, entity_id
  ) values (
    v_notif_id,
    v_donor.id,
    'donation_verified',
    'Donation #' || v_don.donation_number || ' Verified',
    'Verified by ' || p_actor_name || '. Certificate ' || v_cert_id || ' issued.',
    'Just now',
    false,
    v_cert_id
  );

  return jsonb_build_object(
    'ok', true,
    'certId', v_cert_id,
    'notifId', v_notif_id,
    'prevCount', v_prev_count,
    'newCount', v_new_count,
    'verifiedDate', v_verified_date,
    'nextEligibility', v_next_elig
  );
end;
$$;

revoke all on function public.approve_donation_tx(text, text, text, text) from public, anon, authenticated;
grant execute on function public.approve_donation_tx(text, text, text, text) to service_role;

-- Recalculate only donor reminder dates and availability_status (preserving 'inactive')
-- from each donor's latest verified donation date + 120 days.
-- All historical donation_records remain completely untouched.
with latest_verified as (
  select
    d.id as donor_id,
    greatest(
      case
        when d.last_donation_date ~ '^\d{4}-\d{2}-\d{2}$' then d.last_donation_date::date
        else null
      end,
      max(
        case
          when dr.status = 'verified' and dr.date ~ '^\d{4}-\d{2}-\d{2}$' then dr.date::date
          else null
        end
      )
    ) as latest_date
  from public.donors d
  left join public.donation_records dr on dr.donor_id = d.id
  group by d.id, d.last_donation_date
)
update public.donors d
set estimated_next_eligibility = case
      when current_date < (lv.latest_date + interval '120 days')::date
        then to_char((lv.latest_date + interval '120 days')::date, 'YYYY-MM-DD')
      else 'Ready'
    end,
    availability_status = case
      when d.availability_status = 'inactive' then 'inactive'
      when current_date < (lv.latest_date + interval '120 days')::date then 'ineligible'
      else d.availability_status
    end
from latest_verified lv
where d.id = lv.donor_id
  and lv.latest_date is not null;

notify pgrst, 'reload schema';
