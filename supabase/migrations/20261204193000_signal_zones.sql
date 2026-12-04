begin;

-- Imports may generate drops only from already authorized, traversable areas.
create function public.hellow_generate_event_signals(p_event uuid)
returns integer language plpgsql security definer set search_path = '' as $$
declare zone public.hellow_event_reward_zones%rowtype;
declare inserted integer;
begin
  select * into zone from public.hellow_event_reward_zones where event_id=p_event for update;
  if not found or zone.revoked_at is not null or zone.ends_at <= now() then return 0; end if;
  -- Interior grid points provide spacing and correctly respect polygon holes.
  with candidates as (
    select extensions.st_transform(center.point,4326) as point
    from extensions.st_squaregrid(20,extensions.st_transform(zone.allowed_area,3857)) g
    cross join lateral (select extensions.st_centroid(g.geom) point) center
    where extensions.st_contains(zone.allowed_area,extensions.st_transform(center.point,4326))
    limit 25
  ), points as (
    select extensions.st_centroid(point) as point from candidates
  ), locations as (
    select point from points where extensions.st_contains(zone.allowed_area,point)
    union all
    select extensions.st_pointonsurface(zone.allowed_area) where not exists (
      select from points where extensions.st_contains(zone.allowed_area,point)
    )
  ), offers as (
    select o.id, row_number() over (order by (o.code is not null), o.external_id) as n
    from public.hellow_affiliate_offers o where public.hellow_feedico_offer_available(o)
      and not exists (select from public.hellow_affiliate_drops d where d.event_id=p_event and d.offer_id=o.id)
    limit 25
  ), numbered as (
    select point, row_number() over () as n from locations x where not exists (
      select from public.hellow_affiliate_drops d
      where d.event_id=p_event and extensions.st_dwithin(x.point::extensions.geography,
        extensions.st_setsrid(extensions.st_makepoint(d.longitude,d.latitude),4326)::extensions.geography,14)
    )
  )
  insert into public.hellow_affiliate_drops(offer_id,latitude,longitude,enabled,event_id,placement_verified)
    select o.id,extensions.st_y(n.point),extensions.st_x(n.point),true,p_event,true from numbered n join offers o using(n);
  get diagnostics inserted = row_count;
  return inserted;
end $$;

create function public.hellow_register_reward_event(
  p_title text, p_area_kind text, p_starts timestamptz, p_ends timestamptz,
  p_private boolean, p_consent boolean, p_boundary jsonb, p_exclusions jsonb default null
) returns uuid language plpgsql security definer set search_path = '' as $$
declare member uuid := auth.uid();
declare registered uuid;
declare boundary extensions.geometry;
declare exclusions extensions.geometry;
declare allowed extensions.geometry;
declare organizer text;
begin
  select p.display_name into organizer from public.profiles p where p.id=member and p.deactivated_at is null;
  if organizer is null then raise exception 'An active profile is required.' using errcode='42501'; end if;
  if not coalesce(p_consent and p_private is not null and p_starts < p_ends and p_ends > now()
      and length(btrim(p_title)) between 1 and 120 and p_area_kind in ('indoor','outdoor','mixed'),false)
    or octet_length(p_boundary::text) > 40000 or octet_length(p_exclusions::text) > 40000 then
    raise exception 'Check the event details and confirm property authorization.' using errcode='22023';
  end if;
  boundary := extensions.st_setsrid(extensions.st_geomfromgeojson(p_boundary),4326);
  if not coalesce(extensions.st_geometrytype(boundary) in ('ST_Polygon','ST_MultiPolygon')
      and extensions.st_isvalid(boundary) and not extensions.st_isempty(boundary)
      and extensions.st_xmin(boundary) >= -180 and extensions.st_xmax(boundary) <= 180
      and extensions.st_ymin(boundary) >= -80 and extensions.st_ymax(boundary) <= 80
      and extensions.st_area(boundary::extensions.geography) between 4 and 1000000,false) then
    raise exception 'Provide a valid event boundary.' using errcode='22023';
  end if;
  allowed := boundary;
  if p_exclusions is not null then
    exclusions := extensions.st_setsrid(extensions.st_geomfromgeojson(p_exclusions),4326);
    if not coalesce(extensions.st_geometrytype(exclusions) in ('ST_Polygon','ST_MultiPolygon')
        and extensions.st_isvalid(exclusions) and extensions.st_coveredby(exclusions,boundary),false) then
      raise exception 'Exclusions must be valid areas within the event boundary.' using errcode='22023';
    end if;
    allowed := extensions.st_difference(boundary,exclusions);
  end if;
  if extensions.st_isempty(allowed) then raise exception 'The event needs an allowed reward area.' using errcode='22023'; end if;
  insert into public.local_events(creator_id, category, host_name, title, when_label, where_label)
    values(member,'HELLOW Event',organizer,btrim(p_title),to_char(p_starts at time zone 'UTC','YYYY-MM-DD HH24:MI "UTC"'),'Registered event')
    returning id into registered;
  insert into public.hellow_event_reward_zones (event_id,organizer_id,boundary,allowed_area,area_kind,starts_at,ends_at,private_event)
    values (registered,member,boundary,allowed,p_area_kind,p_starts,p_ends,p_private);
  perform public.hellow_generate_event_signals(registered);
  return registered;
end $$;

create function public.hellow_manage_reward_event(p_event uuid,p_action text,p_username text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare guest uuid;
begin
  perform from public.hellow_event_reward_zones where event_id=p_event and organizer_id=auth.uid() for update;
  if not found then raise exception 'Only the organizer can manage this event.' using errcode='42501'; end if;
  if p_action in ('cancel','revoke') then
    update public.hellow_event_reward_zones set revoked_at=now() where event_id=p_event;
  elsif p_action in ('allow','remove') then
    select id into guest from public.profiles where username=lower(ltrim(btrim(p_username),'@')) and deactivated_at is null;
    if guest is null then raise exception 'No active member has that username.' using errcode='22023'; end if;
    if p_action='allow' then
      insert into public.hellow_event_reward_access values(p_event,guest) on conflict do nothing;
    else
      delete from public.hellow_event_reward_access where event_id=p_event and member_id=guest;
    end if;
  else
    raise exception 'Unknown event action.' using errcode='22023';
  end if;
end $$;

create function public.hellow_list_my_reward_events()
returns table (id uuid,title text,starts_at timestamptz,ends_at timestamptz,private_event boolean,revoked_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select z.event_id,e.title,z.starts_at,z.ends_at,z.private_event,z.revoked_at
  from public.hellow_event_reward_zones z join public.local_events e on e.id=z.event_id
  where z.organizer_id=auth.uid() order by z.starts_at desc
$$;

create function public.hellow_refresh_event_signals()
returns integer language sql security definer set search_path = '' as $$
  select coalesce(sum(public.hellow_generate_event_signals(z.event_id)),0)::integer
  from public.hellow_event_reward_zones z where z.revoked_at is null and z.ends_at > now()
$$;

revoke all on function public.hellow_generate_event_signals(uuid), public.hellow_register_reward_event(text,text,timestamptz,timestamptz,boolean,boolean,jsonb,jsonb),
  public.hellow_manage_reward_event(uuid,text,text), public.hellow_list_my_reward_events(), public.hellow_refresh_event_signals() from public, anon;
grant execute on function public.hellow_register_reward_event(text,text,timestamptz,timestamptz,boolean,boolean,jsonb,jsonb),
  public.hellow_manage_reward_event(uuid,text,text), public.hellow_list_my_reward_events() to authenticated;
grant execute on function public.hellow_refresh_event_signals() to service_role;
commit;
