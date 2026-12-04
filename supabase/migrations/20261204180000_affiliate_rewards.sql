begin;

-- Only an administrator can publish offers and assign physical drop locations.
create table public.hellow_affiliate_offers (
  id uuid primary key default gen_random_uuid(),
  provider text not null,
  external_id text not null,
  merchant text not null check (length(merchant) between 1 and 120),
  title text not null check (length(title) between 1 and 240),
  code text check (length(code) <= 120),
  redemption_url text not null check (provider <> 'feedico' or redemption_url ~ '^https://feedico[.]io/go/[^/?#]+([?#].*)?$'),
  expires_at timestamptz,
  enabled boolean not null default false,
  unique (provider, external_id)
);

create table public.hellow_affiliate_drops (
  id uuid primary key default gen_random_uuid(),
  offer_id uuid not null references public.hellow_affiliate_offers(id) on delete cascade,
  latitude double precision not null check (latitude between -85 and 85),
  longitude double precision not null check (longitude between -180 and 180),
  enabled boolean not null default false
);

create table public.hellow_affiliate_wallet (
  member_id uuid not null references auth.users(id) on delete cascade,
  offer_id uuid not null references public.hellow_affiliate_offers(id) on delete cascade,
  claimed_at timestamptz not null default now(),
  primary key (member_id, offer_id)
);

alter table public.hellow_affiliate_offers enable row level security;
alter table public.hellow_affiliate_drops enable row level security;
alter table public.hellow_affiliate_wallet enable row level security;
revoke all on public.hellow_affiliate_offers, public.hellow_affiliate_drops, public.hellow_affiliate_wallet from public, anon, authenticated;
grant select, insert, update on public.hellow_affiliate_offers to service_role;

create function public.hellow_list_affiliate_drops()
returns table (id uuid, latitude double precision, longitude double precision)
language sql stable security definer set search_path = '' as $$
  select d.id, d.latitude, d.longitude
  from public.hellow_affiliate_drops d
  join public.hellow_affiliate_offers o on o.id = d.offer_id
  join public.user_locations l on l.user_id = auth.uid()
  join public.profiles p on p.id = l.user_id and p.deactivated_at is null
  where d.enabled and o.enabled and o.provider = 'feedico'
    and (o.expires_at is null or o.expires_at > now())
    and l.updated_at > now() - interval '55 seconds'
    and extensions.st_dwithin(l.coords, extensions.st_setsrid(extensions.st_makepoint(d.longitude, d.latitude), 4326)::extensions.geography, 250)
    and not exists (select 1 from public.hellow_affiliate_wallet w where w.member_id = p.id and w.offer_id = o.id)
  limit 30
$$;

create function public.hellow_list_affiliate_wallet()
returns table (id uuid, merchant text, title text, code text, redemption_url text, expires_at timestamptz, claimed_at timestamptz, redeemable boolean)
language sql stable security definer set search_path = '' as $$
  select o.id, o.merchant, o.title,
    case when o.enabled and (o.expires_at is null or o.expires_at > now()) then o.code end,
    case when o.enabled and (o.expires_at is null or o.expires_at > now()) then o.redemption_url end,
    o.expires_at, w.claimed_at, o.enabled and (o.expires_at is null or o.expires_at > now())
  from public.hellow_affiliate_wallet w
  join public.hellow_affiliate_offers o on o.id = w.offer_id and o.provider = 'feedico'
  join public.profiles p on p.id = w.member_id and p.deactivated_at is null
  where w.member_id = auth.uid()
  order by w.claimed_at desc
$$;

create function public.hellow_claim_affiliate_drop(p_drop uuid)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare member uuid := auth.uid();
declare target uuid;
begin
  select o.id into target
  from public.hellow_affiliate_drops d
  join public.hellow_affiliate_offers o on o.id = d.offer_id
  join public.profiles p on p.id = member and p.deactivated_at is null
  join public.user_locations l on l.user_id = p.id
  where d.id = p_drop and d.enabled and o.enabled and o.provider = 'feedico'
    and (o.expires_at is null or o.expires_at > now())
    and l.updated_at > now() - interval '55 seconds' and l.accuracy_meters between 0 and 120
    and extensions.st_dwithin(l.coords, extensions.st_setsrid(extensions.st_makepoint(d.longitude, d.latitude), 4326)::extensions.geography,
      25 / 3.28084 + least(4, l.accuracy_meters * 0.35));
  if target is null then
    raise exception 'This offer is unavailable or you need a more recent GPS fix within range.' using errcode = '22023';
  end if;
  insert into public.hellow_affiliate_wallet (member_id, offer_id) values (member, target)
    on conflict do nothing;
  return target;
end
$$;

revoke all on function public.hellow_list_affiliate_drops(), public.hellow_list_affiliate_wallet(), public.hellow_claim_affiliate_drop(uuid) from public, anon;
grant execute on function public.hellow_list_affiliate_drops(), public.hellow_list_affiliate_wallet(), public.hellow_claim_affiliate_drop(uuid) to authenticated;
commit;
