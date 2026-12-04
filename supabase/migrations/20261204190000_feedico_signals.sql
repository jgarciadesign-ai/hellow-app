begin;

alter table public.hellow_affiliate_offers
  add column description text,
  add column terms text,
  add column minimum_order jsonb,
  add column test_mode boolean not null default true,
  add column cashback_allowed boolean,
  add column checked_at timestamptz,
  add column starts_at timestamptz,
  add column catalogue_available boolean not null default false;
alter table public.hellow_affiliate_offers drop constraint hellow_affiliate_offers_merchant_check,
  drop constraint hellow_affiliate_offers_title_check, drop constraint hellow_affiliate_offers_code_check,
  add check (length(btrim(merchant)) > 0), add check (length(btrim(title)) > 0);

-- A separate protected geometry record preserves the existing event catalogue.
create table public.hellow_event_reward_zones (
  event_id uuid primary key references public.local_events(id) on delete cascade,
  organizer_id uuid not null references public.profiles(id) on delete cascade,
  boundary extensions.geometry(Geometry,4326) not null,
  allowed_area extensions.geometry(Geometry,4326) not null,
  area_kind text not null check (area_kind in ('indoor','outdoor','mixed')),
  starts_at timestamptz not null,
  ends_at timestamptz not null check (ends_at > starts_at),
  private_event boolean not null,
  authorized_at timestamptz not null default now(),
  revoked_at timestamptz
);
create table public.hellow_event_reward_access (
  event_id uuid references public.hellow_event_reward_zones(event_id) on delete cascade,
  member_id uuid references public.profiles(id) on delete cascade,
  primary key (event_id, member_id)
);
alter table public.hellow_affiliate_drops
  add column event_id uuid references public.hellow_event_reward_zones(event_id) on delete cascade,
  add column placement_verified boolean not null default false;

alter table public.hellow_event_reward_zones enable row level security;
alter table public.hellow_event_reward_access enable row level security;
revoke all on public.hellow_event_reward_zones, public.hellow_event_reward_access from public, anon, authenticated;

create function public.hellow_feedico_offer_available(o public.hellow_affiliate_offers)
returns boolean language sql stable set search_path = '' as $$
  select o.enabled and o.provider = 'feedico' and o.catalogue_available
    and o.checked_at > now() - interval '24 hours'
    and (o.starts_at is null or o.starts_at <= now())
    and (o.expires_at is null or o.expires_at > now())
$$;

create function public.hellow_signal_access(d public.hellow_affiliate_drops, member uuid, member_fix extensions.geography)
returns boolean language sql stable set search_path = '' as $$
  select d.enabled and d.placement_verified and (
    d.event_id is null or exists (
      select from public.hellow_event_reward_zones z
      where z.event_id = d.event_id and z.revoked_at is null
        and now() >= z.starts_at and now() < z.ends_at
        and extensions.st_covers(z.allowed_area, extensions.st_setsrid(extensions.st_makepoint(d.longitude,d.latitude),4326))
        and extensions.st_covers(z.allowed_area, member_fix::extensions.geometry)
        and (not z.private_event or z.organizer_id = member or exists (
          select from public.hellow_event_reward_access a where a.event_id=z.event_id and a.member_id=member
        ))
    )
  )
$$;

drop function public.hellow_list_affiliate_drops();
create function public.hellow_list_affiliate_drops()
returns table (id uuid, latitude double precision, longitude double precision, test_mode boolean, expires_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select d.id, d.latitude, d.longitude, o.test_mode, o.expires_at
  from public.hellow_affiliate_drops d
  join public.hellow_affiliate_offers o on o.id=d.offer_id
  join public.user_locations l on l.user_id=auth.uid()
  join public.profiles p on p.id=l.user_id and p.deactivated_at is null
  where public.hellow_feedico_offer_available(o) and public.hellow_signal_access(d,p.id,l.coords)
    and l.updated_at > now() - interval '55 seconds'
    and extensions.st_dwithin(l.coords, extensions.st_setsrid(extensions.st_makepoint(d.longitude,d.latitude),4326)::extensions.geography,250)
    and not exists (select from public.hellow_affiliate_wallet w where w.member_id=p.id and w.offer_id=o.id)
  order by extensions.st_distance(l.coords, extensions.st_setsrid(extensions.st_makepoint(d.longitude,d.latitude),4326)::extensions.geography)
  limit 30
$$;

drop function public.hellow_list_affiliate_wallet();
create function public.hellow_list_affiliate_wallet()
returns table (id uuid, merchant text, title text, code text, redemption_url text, expires_at timestamptz,
  claimed_at timestamptz, redeemable boolean, description text, terms text, minimum_order jsonb, test_mode boolean)
language sql stable security definer set search_path = '' as $$
  select o.id, o.merchant, o.title,
    case when live.redeemable then o.code end, case when live.redeemable then o.redemption_url end,
    o.expires_at, w.claimed_at, live.redeemable, o.description, o.terms, o.minimum_order, o.test_mode
  from public.hellow_affiliate_wallet w
  join public.hellow_affiliate_offers o on o.id=w.offer_id and o.provider='feedico'
  join public.profiles p on p.id=w.member_id and p.deactivated_at is null
  cross join lateral (select public.hellow_feedico_offer_available(o) is true and not o.test_mode as redeemable) live
  where w.member_id=auth.uid() order by w.claimed_at desc
$$;

create or replace function public.hellow_claim_affiliate_drop(p_drop uuid)
returns uuid language plpgsql security definer set search_path = '' as $$
declare member uuid := auth.uid();
declare target uuid;
begin
  select o.id into target
  from public.hellow_affiliate_drops d
  join public.hellow_affiliate_offers o on o.id=d.offer_id
  join public.profiles p on p.id=member and p.deactivated_at is null
  join public.user_locations l on l.user_id=p.id
  where d.id=p_drop and public.hellow_feedico_offer_available(o) and public.hellow_signal_access(d,member,l.coords)
    and l.updated_at > now() - interval '55 seconds'
    and l.accuracy_meters between 0 and 120
    and extensions.st_dwithin(l.coords, extensions.st_setsrid(extensions.st_makepoint(d.longitude,d.latitude),4326)::extensions.geography,30.48);
  if target is null then
    raise exception 'This Signal is unavailable or requires a recent GPS fix within 100 feet.' using errcode='22023';
  end if;
  insert into public.hellow_affiliate_wallet(member_id,offer_id) values(member,target) on conflict do nothing;
  return target;
end $$;

revoke all on function public.hellow_feedico_offer_available(public.hellow_affiliate_offers),
  public.hellow_signal_access(public.hellow_affiliate_drops,uuid,extensions.geography),
  public.hellow_list_affiliate_drops(), public.hellow_list_affiliate_wallet(), public.hellow_claim_affiliate_drop(uuid) from public, anon;
grant execute on function public.hellow_list_affiliate_drops(), public.hellow_list_affiliate_wallet(),
  public.hellow_claim_affiliate_drop(uuid) to authenticated;

-- Records settled and unsettled revenue without initiating transfers or promising funds.
create table public.hellow_rewards_revenue (
  source text not null check (source in ('feedico','advertising','partnership')),
  external_id text not null,
  status text not null check (status in ('pending','approved','reversed','received')),
  amount_minor bigint not null check (amount_minor >= 0),
  currency text not null check (currency ~ '^[A-Z]{3}$'),
  fund_eligible boolean not null default false,
  received_at timestamptz,
  primary key (source,external_id),
  check ((status = 'received') = (received_at is not null))
);
alter table public.hellow_rewards_revenue enable row level security;
revoke all on public.hellow_rewards_revenue from public, anon, authenticated;
create table public.hellow_rewards_fund_policy (
  singleton boolean primary key default true check (singleton),
  allocation_bps integer not null check (allocation_bps between 0 and 10000)
);
alter table public.hellow_rewards_fund_policy enable row level security;
revoke all on public.hellow_rewards_fund_policy from public, anon, authenticated;

create view public.hellow_rewards_fund_estimate with (security_invoker = true) as
select r.currency, sum(r.amount_minor) as eligible_received_minor,
  p.allocation_bps, floor(sum(r.amount_minor) * p.allocation_bps::numeric / 10000) as planning_allocation_minor
from public.hellow_rewards_revenue r cross join public.hellow_rewards_fund_policy p
where r.status='received' and r.fund_eligible
group by r.currency,p.allocation_bps;
revoke all on public.hellow_rewards_fund_estimate from public, anon, authenticated;
commit;
