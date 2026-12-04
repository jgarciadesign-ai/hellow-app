begin;

alter table public.local_events add column published_at timestamptz, add column starts_at timestamptz,
  add column ends_at timestamptz, add column canceled_at timestamptz, add column private_event boolean not null default false,
  add column admission_minor integer not null default 0 check (admission_minor >= 0),
  add column creation_fee_minor integer not null default 0 check (creation_fee_minor >= 0),
  add column currency text not null default 'USD' check (currency ~ '^[A-Z]{3}$'),
  add column event_sponsorship_allowed boolean not null default false,
  add check (ends_at is null or (starts_at is not null and ends_at > starts_at));
alter table public.hellow_event_reward_access drop constraint hellow_event_reward_access_event_id_fkey,
  add foreign key (event_id) references public.local_events(id) on delete cascade;

create table public.hellow_member_interests (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  interests text[] not null default '{}'
);
alter table public.hellow_member_interests enable row level security;
revoke all on public.hellow_member_interests from public, anon, authenticated;

create function public.hellow_events_access(event public.local_events, member uuid)
returns boolean language sql stable set search_path = '' as $$
  select member is not null and exists(select from public.profiles p where p.id=member and p.deactivated_at is null)
    and (event.creator_id=member or (event.published_at is not null and event.canceled_at is null and event.ends_at>now()
      and (not event.private_event or exists(select from public.hellow_event_reward_access a where a.event_id=event.id and a.member_id=member))))
$$;

create function public.hellow_internal_events()
returns table(id uuid,title text,host_name text,category text,description text,location text,starts_at timestamptz,ends_at timestamptz,
  private_event boolean,organizer boolean,registered boolean,attendee_count bigint,canceled_at timestamptz,
  boundary jsonb, exclusions jsonb, area_kind text)
language sql stable security definer set search_path = '' as $$
  select e.id,e.title,e.host_name,e.category,e.description,e.where_label,e.starts_at,e.ends_at,e.private_event,
    e.creator_id=auth.uid(),exists(select from public.event_rsvps a where a.event_id=e.id and a.user_id=auth.uid()),
    (select count(*) from public.event_rsvps a where a.event_id=e.id),e.canceled_at,
    case when e.creator_id=auth.uid() and z.revoked_at is null then extensions.st_asgeojson(z.boundary)::jsonb end,
    case when e.creator_id=auth.uid() and z.revoked_at is null and not extensions.st_equals(z.allowed_area,z.boundary)
      then extensions.st_asgeojson(extensions.st_difference(z.boundary,z.allowed_area))::jsonb end,
    case when e.creator_id=auth.uid() and z.revoked_at is null then z.area_kind end
  from public.local_events e left join public.hellow_event_reward_zones z on z.event_id=e.id
  where e.published_at is not null and public.hellow_events_access(e,auth.uid())
  order by e.starts_at limit 150
$$;

create function public.hellow_save_internal_event(p_id uuid,p_event jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare member uuid := auth.uid();
declare saved_id uuid := p_id;
declare existing public.local_events%rowtype;
declare boundary extensions.geometry;
declare restricted extensions.geometry;
declare allowed extensions.geometry;
declare begins timestamptz := (p_event->>'starts_at')::timestamptz;
declare ends timestamptz := (p_event->>'ends_at')::timestamptz;
declare is_private boolean := (p_event->>'private_event')::boolean;
declare kind text := p_event->>'area_kind';
begin
  if not exists (select from public.profiles where id=member and deactivated_at is null)
    then raise exception 'An active profile is required.' using errcode='42501'; end if;
  if not coalesce(length(btrim(p_event->>'title')) between 1 and 120 and length(btrim(p_event->>'host_name')) between 1 and 120
    and length(btrim(p_event->>'location')) between 1 and 300 and coalesce(length(p_event->>'description'),0)<=3000
    and begins<ends and ends>now() and is_private is not null and p_event->>'admission'='free'
    and p_event->>'category' in ('Arts & Cinema','Coffee & Culinary','Nature & Outdoors','Sports & Fitness','Live Music','Community & Crafts','Charity','Networking'),false)
    then raise exception 'Check the event details. Only free admission is available.' using errcode='22023'; end if;
  if p_event->'boundary' is not null and p_event->'boundary' <> 'null'::jsonb then
    if not coalesce((p_event->>'consent')::boolean and kind in ('indoor','outdoor','mixed')
      and octet_length((p_event->'boundary')::text)<40000 and coalesce(octet_length((p_event->'exclusions')::text),0)<40000,false) then
      raise exception 'Confirm authorization for the event reward area.' using errcode='22023';
    end if;
    boundary := extensions.st_setsrid(extensions.st_geomfromgeojson(p_event->'boundary'),4326);
    if not coalesce(extensions.st_geometrytype(boundary) in ('ST_Polygon','ST_MultiPolygon') and extensions.st_isvalid(boundary)
      and extensions.st_xmin(boundary)>=-180 and extensions.st_xmax(boundary)<=180
      and extensions.st_ymin(boundary)>=-80 and extensions.st_ymax(boundary)<=80
      and extensions.st_area(boundary::extensions.geography) between 4 and 1000000,false) then
      raise exception 'Provide a valid event boundary.' using errcode='22023';
    end if;
    allowed := boundary;
    if p_event->'exclusions' is not null and p_event->'exclusions' <> 'null'::jsonb then
      restricted := extensions.st_setsrid(extensions.st_geomfromgeojson(p_event->'exclusions'),4326);
      if not coalesce(extensions.st_geometrytype(restricted) in ('ST_Polygon','ST_MultiPolygon')
        and extensions.st_isvalid(restricted) and extensions.st_coveredby(restricted,boundary),false) then
        raise exception 'Restricted areas must be valid polygons inside the event.' using errcode='22023';
      end if;
      allowed := extensions.st_difference(boundary,restricted);
      if extensions.st_isempty(allowed) then raise exception 'Keep a safe area available for event rewards.' using errcode='22023'; end if;
    end if;
  end if;
  if p_id is null then
    insert into public.local_events(creator_id,title,host_name,category,description,where_label,when_label,starts_at,ends_at,private_event,published_at)
    values(member,btrim(p_event->>'title'),btrim(p_event->>'host_name'),p_event->>'category',p_event->>'description',
      btrim(p_event->>'location'),'',begins,ends,is_private,now()) returning id into saved_id;
  else
    select * into existing from public.local_events where id=p_id and creator_id=member and canceled_at is null for update;
    if not found then raise exception 'Only the organizer can edit this active event.' using errcode='42501'; end if;
    update public.local_events set title=btrim(p_event->>'title'), host_name=btrim(p_event->>'host_name'),
      category=p_event->>'category', description=p_event->>'description',where_label=btrim(p_event->>'location'),
      starts_at=begins,ends_at=ends,private_event=is_private where id=p_id;
  end if;

  if allowed is null then
    update public.hellow_event_reward_zones z set revoked_at=now() where z.event_id=saved_id and z.revoked_at is null;
  else
    insert into public.hellow_event_reward_zones(event_id,organizer_id,boundary,allowed_area,area_kind,starts_at,ends_at,private_event)
     values(saved_id,member,boundary,allowed,kind,begins,ends,is_private)
     on conflict on constraint hellow_event_reward_zones_pkey do update set boundary=excluded.boundary,allowed_area=excluded.allowed_area,
       area_kind=excluded.area_kind,starts_at=excluded.starts_at,ends_at=excluded.ends_at,private_event=excluded.private_event,
       revoked_at=null, authorized_at=now();
    delete from public.hellow_affiliate_drops d where d.event_id=saved_id and not
      extensions.st_covers(allowed,extensions.st_setsrid(extensions.st_makepoint(d.longitude,d.latitude),4326));
    perform public.hellow_generate_event_signals(saved_id);
  end if;
  return saved_id;
end $$;

create function public.hellow_internal_event_action(p_id uuid,p_action text,p_username text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare member uuid := auth.uid();
declare event public.local_events%rowtype;
declare guest uuid;
begin
  select * into event from public.local_events where id=p_id for update;
  if not found or not coalesce(public.hellow_events_access(event,member),false)
    then raise exception 'Event unavailable.' using errcode='42501'; end if;
  if p_action='register' and event.canceled_at is null and event.ends_at>now() then
    insert into public.event_rsvps(event_id,user_id) values(p_id,member) on conflict do nothing;
  elsif p_action='leave' then
    delete from public.event_rsvps where event_id=p_id and user_id=member;
  elsif member=event.creator_id and p_action in ('cancel','revoke') then
    if p_action='cancel' then update public.local_events set canceled_at=now() where id=p_id; end if;
    update public.hellow_event_reward_zones set revoked_at=now() where event_id=p_id;
  elsif member=event.creator_id and p_action in ('allow','remove') then
    select id into guest from public.profiles where username=lower(ltrim(btrim(p_username),'@')) and deactivated_at is null;
    if guest is null then raise exception 'No active member has that username.' using errcode='22023'; end if;
    if p_action='allow' then insert into public.hellow_event_reward_access values(p_id,guest) on conflict do nothing;
    else
      delete from public.event_rsvps where event_id=p_id and user_id=guest;
      delete from public.hellow_event_reward_access where event_id=p_id and member_id=guest;
    end if;
  else raise exception 'This event action is unavailable.' using errcode='42501';
  end if;
end $$;

create function public.hellow_event_attendees(p_id uuid)
returns table(username text,display_name text) language sql stable security definer set search_path = '' as $$
  select p.username,p.display_name from public.event_rsvps r
  join public.local_events e on e.id=r.event_id and e.creator_id=auth.uid()
  join public.profiles p on p.id=r.user_id and p.deactivated_at is null
  where e.id=p_id order by p.display_name
$$;

create function public.hellow_my_interests(p_interests text[] default null)
returns text[] language plpgsql security definer set search_path='' as $$
declare member uuid := auth.uid();
begin
  if not exists(select from public.profiles where id=member and deactivated_at is null) then
    raise exception 'An active profile is required.' using errcode='42501';
  end if;
  if p_interests is not null then
    if cardinality(p_interests)>8 or not p_interests <@ array['Arts & Cinema','Coffee & Culinary','Nature & Outdoors','Sports & Fitness','Live Music','Community & Crafts','Charity','Networking']
      then raise exception 'Invalid interests.' using errcode='22023'; end if;
    insert into public.hellow_member_interests(user_id,interests) values(member,p_interests)
      on conflict (user_id) do update set interests=excluded.interests;
  end if;
  return coalesce((select interests from public.hellow_member_interests where user_id=member),'{}');
end $$;

create function public.hellow_nearby_networkers()
returns setof uuid language sql stable security definer set search_path='' as $$
  select other.user_id from public.user_locations me join public.user_locations other on other.user_id<>me.user_id
  join public.hellow_member_interests i on i.user_id=other.user_id and 'Networking'=any(i.interests)
  join public.profiles p on p.id=other.user_id and p.deactivated_at is null
  where me.user_id=auth.uid() and me.updated_at>now()-interval '75 seconds' and other.updated_at>now()-interval '75 seconds'
    and extensions.st_dwithin(me.coords,other.coords,250)
$$;

revoke all on function public.hellow_events_access(public.local_events,uuid), public.hellow_internal_events(),
  public.hellow_save_internal_event(uuid,jsonb),public.hellow_internal_event_action(uuid,text,text),
  public.hellow_event_attendees(uuid),public.hellow_my_interests(text[]),public.hellow_nearby_networkers() from public,anon;
grant execute on function public.hellow_internal_events(),public.hellow_save_internal_event(uuid,jsonb),
  public.hellow_internal_event_action(uuid,text,text),public.hellow_event_attendees(uuid),
  public.hellow_my_interests(text[]),public.hellow_nearby_networkers() to authenticated;

-- Planning inputs only. No application or payment code reads this policy yet.
create table public.hellow_event_fee_policy (
  singleton boolean primary key default true check (singleton),
  currency text not null default 'USD' check (currency ~ '^[A-Z]{3}$'),
  advertisement_free_creation_fee_minor integer not null default 99 check (advertisement_free_creation_fee_minor >= 0),
  ticketing_fee_minor integer not null default 0 check (ticketing_fee_minor >= 0)
);
alter table public.hellow_event_fee_policy enable row level security;
revoke all on public.hellow_event_fee_policy from public,anon,authenticated;
commit;
