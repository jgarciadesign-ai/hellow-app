begin;

create table public.hellow_sponsor_campaigns (
  id uuid primary key default gen_random_uuid(),
  provider text not null,
  campaign_key text unique not null,
  character_name text not null,
  portrait_url text not null,
  brand_name text not null,
  brand_logo text,
  brand_tag text not null,
  pitch text not null,
  greeting text not null,
  description text not null,
  offer_title text,
  offer_code text,
  destination_url text check(destination_url like 'https://%'),
  offer_id uuid references public.hellow_affiliate_offers(id) on delete set null,
  starts_at timestamptz,
  ends_at timestamptz,
  status text not null default 'draft' check(status in ('draft','active','paused','ended')),
  demonstration boolean not null default true
);

-- Safe public or event placements are provisioned separately from membership data.
create table public.hellow_sponsor_placements (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.hellow_sponsor_campaigns(id) on delete cascade,
  event_id uuid references public.hellow_event_reward_zones(event_id) on delete cascade,
  point extensions.geography(Point,4326) not null,
  placement_verified boolean not null default false
);

create table public.hellow_sponsor_activity (
  campaign_id uuid not null references public.hellow_sponsor_campaigns(id) on delete cascade,
  action text not null check (action in ('marker','profile','wave','reply','offer','click','conversion')),
  recorded_hour timestamptz not null,
  total bigint not null default 1,
  primary key(campaign_id,action,recorded_hour)
);
create table public.hellow_sponsor_activity_limits (
  campaign_id uuid not null references public.hellow_sponsor_campaigns(id) on delete cascade,
  member_id uuid not null references public.profiles(id) on delete cascade,
  action text not null,
  seen_at timestamptz not null,
  primary key(campaign_id,member_id,action)
);

alter table public.hellow_sponsor_campaigns enable row level security;
alter table public.hellow_sponsor_placements enable row level security;
alter table public.hellow_sponsor_activity enable row level security;
alter table public.hellow_sponsor_activity_limits enable row level security;
revoke all on public.hellow_sponsor_campaigns,public.hellow_sponsor_placements,public.hellow_sponsor_activity,
  public.hellow_sponsor_activity_limits from public,anon,authenticated;

create table public.hellow_sponsor_display_policy (
  singleton boolean primary key default true check (singleton),
  max_markers integer not null default 2 check (max_markers between 0 and 4)
);
alter table public.hellow_sponsor_display_policy enable row level security;
revoke all on public.hellow_sponsor_display_policy from public,anon,authenticated;

create function public.hellow_nearby_sponsors()
returns table (id uuid,character_name text,portrait_url text,brand_name text,brand_logo text,brand_tag text,pitch text,greeting text,
  description text,offer_title text,offer_code text,destination_url text,demonstration boolean,latitude double precision,longitude double precision)
language sql stable security definer set search_path='' as $$
  with candidates as (
    select c.id,c.character_name,c.portrait_url,c.brand_name,c.brand_logo,c.brand_tag,c.pitch,c.greeting,c.description,
      c.offer_title,c.offer_code,c.destination_url,c.demonstration, p.point,
      extensions.st_distance(l.coords,p.point) distance,
      row_number() over(partition by c.id order by extensions.st_distance(l.coords,p.point),p.id) rank
    from public.hellow_sponsor_campaigns c join public.hellow_sponsor_placements p on p.campaign_id=c.id and p.placement_verified
    join public.user_locations l on l.user_id=auth.uid() and l.updated_at>now()-interval '75 seconds'
    join public.profiles member on member.id=l.user_id and member.deactivated_at is null
    left join public.hellow_event_reward_zones z on z.event_id=p.event_id
    left join public.local_events e on e.id=z.event_id
    where c.status='active' and c.demonstration and c.offer_id is null
      and (c.starts_at is null or c.starts_at<=now()) and (c.ends_at is null or c.ends_at>now())
      and extensions.st_dwithin(l.coords,p.point,250)
      and (p.event_id is null or (e.event_sponsorship_allowed and e.canceled_at is null and z.revoked_at is null and now()>=z.starts_at and now()<z.ends_at
        and extensions.st_covers(z.allowed_area,p.point::extensions.geometry)
        and extensions.st_covers(z.allowed_area,l.coords::extensions.geometry)
        and (not z.private_event or z.organizer_id=l.user_id or exists(
          select from public.hellow_event_reward_access a where a.event_id=z.event_id and a.member_id=l.user_id))))
  )
  select c.id,c.character_name,c.portrait_url,c.brand_name,c.brand_logo,c.brand_tag,c.pitch,c.greeting,c.description,
    c.offer_title,c.offer_code,c.destination_url,c.demonstration,
    extensions.st_y(c.point::extensions.geometry),extensions.st_x(c.point::extensions.geometry)
  from candidates c where c.rank=1 order by c.distance,c.id limit (select coalesce((select max_markers from public.hellow_sponsor_display_policy),2))
$$;

create function public.hellow_sponsor_interaction(p_campaign uuid,p_action text)
returns void language plpgsql security definer set search_path='' as $$
begin
  -- Converted revenue is reconciled by the provider, never by an ad client.
  if p_action not in ('marker','profile','wave','reply','offer','click') or not exists(
    select from public.hellow_nearby_sponsors() c where c.id=p_campaign
  ) then return; end if;
  delete from public.hellow_sponsor_activity_limits where member_id=auth.uid() and seen_at<now()-interval '1 day';
  insert into public.hellow_sponsor_activity_limits(campaign_id,member_id,action,seen_at)
    values(p_campaign,auth.uid(),p_action,now())
    on conflict(campaign_id,member_id,action) do update set seen_at=excluded.seen_at
    where hellow_sponsor_activity_limits.seen_at<now()-interval '1 minute';
  if found then
    insert into public.hellow_sponsor_activity(campaign_id,action,recorded_hour)
      values(p_campaign,p_action,date_trunc('hour',now()))
      on conflict(campaign_id,action,recorded_hour) do update set total=hellow_sponsor_activity.total+1;
  end if;
end $$;

revoke all on function public.hellow_nearby_sponsors(), public.hellow_sponsor_interaction(uuid,text) from public,anon;
grant execute on function public.hellow_nearby_sponsors(), public.hellow_sponsor_interaction(uuid,text) to authenticated;

insert into public.hellow_sponsor_campaigns(provider,campaign_key,character_name,portrait_url,brand_name,brand_logo,brand_tag,pitch,greeting,description,status)
values ('hellow','demo-maya','Maya Reyes','/sponsors/maya.jpg','Afterglow Coffee','✦','Coffee & brewing',
 'Want to explore a different way to make your morning coffee?',
 'Thanks for stopping by. Want to hear about our brewing workshop?',
 'Afterglow Coffee is a fictional brand. This demo showcases a workshop for curious home coffee brewers.','active'),
 ('hellow','demo-ellis','Ellis Reed','/sponsors/ellis.jpg','Cairn & Thread','▲','Outdoor layers',
 'Looking for a lighter layer for your next walk? Let me show you what we designed.',
 'Hey! Want to hear what went into our walking layer?',
 'Cairn & Thread is a fictional brand. This demo showcases an everyday layer for walks in changing weather.','active');

create function public.hellow_generate_roadside_sponsors(
  p_road jsonb,p_public_area jsonb,p_exclusions jsonb,p_class text,p_max_mph numeric,p_road_width_m numeric
) returns integer language plpgsql security definer set search_path='' as $$
declare safe extensions.geometry := public.hellow_verified_roadside_area(p_road,p_public_area,p_exclusions,p_class,p_max_mph,p_road_width_m);
declare inserted integer;
begin
  if safe is null or extensions.st_isempty(safe) then return 0; end if;
  perform pg_advisory_xact_lock(821914,12);
  with candidates as (
    select extensions.st_pointonsurface(extensions.st_intersection(safe,extensions.st_transform(g.geom,4326))) point
    from extensions.st_squaregrid(180,extensions.st_transform(safe,3857)) g
  ), locations as (
    select point,row_number() over(order by md5(extensions.st_astext(point))) n from candidates
    where not extensions.st_isempty(point) and extensions.st_contains(safe,point) and not exists (
      select from public.hellow_sponsor_placements p where p.event_id is null
        and extensions.st_dwithin(p.point,point::extensions.geography,120)
    )
    limit 4
  ), campaigns as (
    select id,row_number() over(order by campaign_key) n,count(*) over() total
    from public.hellow_sponsor_campaigns where status='active' and demonstration
  )
  insert into public.hellow_sponsor_placements(campaign_id,point,placement_verified)
    select c.id,l.point::extensions.geography,true from locations l join campaigns c on c.n=(l.n-1)%c.total+1;
  get diagnostics inserted = row_count;
  return inserted;
end $$;
revoke all on function public.hellow_generate_roadside_sponsors(jsonb,jsonb,jsonb,text,numeric,numeric) from public,anon,authenticated;
grant execute on function public.hellow_generate_roadside_sponsors(jsonb,jsonb,jsonb,text,numeric,numeric) to service_role;
commit;
