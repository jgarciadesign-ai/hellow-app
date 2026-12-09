begin;

create table public.hellow_discovery_preferences (
  member_id uuid primary key references auth.users on delete cascade,
  enabled boolean not null
);
alter table public.hellow_discovery_preferences enable row level security;
revoke all on public.hellow_discovery_preferences from public,anon,authenticated;

create function public.hellow_nationwide_visibility(p_enabled boolean default null)
returns boolean language plpgsql security definer set search_path='' as $$
declare member uuid := auth.uid();
begin
  if not exists(select 1 from public.profiles p where p.id=member and p.deactivated_at is null) then
    raise exception 'An active profile is required' using errcode='42501';
  end if;
  if p_enabled is not null then
    insert into public.hellow_discovery_preferences(member_id,enabled) values(member,p_enabled)
    on conflict(member_id) do update set enabled=excluded.enabled;
  end if;
  return coalesce((select enabled from public.hellow_discovery_preferences where member_id=member),false);
end $$;

create function public.hellow_coarse_discovery_point(fix extensions.geography)
returns extensions.geometry language sql immutable strict set search_path='' as $$
  select extensions.st_setsrid(extensions.st_makepoint(
    (floor(extensions.st_x(fix::extensions.geometry)*10)+0.5)/10,
    (floor(extensions.st_y(fix::extensions.geometry)*10)+0.5)/10),4326)
$$;
create index hellow_discovery_location_geography on public.user_locations
using gist (public.hellow_coarse_discovery_point(coords));

create function public.hellow_discover_viewport(p_west float8,p_south float8,p_east float8,p_north float8,p_grid float8)
returns setof jsonb language sql stable security definer set search_path='' as $$
  with bounds as (
    select extensions.st_makeenvelope(p_west,p_south,case when p_west>p_east then 180 else p_east end,p_north,4326) a,
      case when p_west>p_east then extensions.st_makeenvelope(-180,p_south,p_east,p_north,4326) end b
    where p_west between -180 and 180 and p_east between -180 and 180
      and p_south between -85.1 and 85.1 and p_north between p_south and 85.1
      and p_grid in (0,0.25,1,4,12)
      and exists(select 1 from public.profiles where id=auth.uid() and deactivated_at is null)
  ), people as materialized (
    select l.user_id, extensions.st_x(public.hellow_coarse_discovery_point(l.coords)) lon,
      extensions.st_y(public.hellow_coarse_discovery_point(l.coords)) lat
    from bounds b join public.user_locations l on (
      public.hellow_coarse_discovery_point(l.coords) operator(extensions.&&) b.a or
      public.hellow_coarse_discovery_point(l.coords) operator(extensions.&&) b.b)
    join public.hellow_discovery_preferences d on d.member_id=l.user_id and d.enabled
    join public.profiles p on p.id=l.user_id and p.deactivated_at is null
    where l.user_id<>auth.uid() and l.updated_at>now()-interval '55 seconds'
  ), clusters as (
    select floor(lon/nullif(p_grid,0))*p_grid x, floor(lat/nullif(p_grid,0))*p_grid y, count(*) n,
      avg(lon) lon,avg(lat) lat
    from people where p_grid>0 group by 1,2
  ), individuals as (
    select jsonb_build_object('id',p.id,'username',p.username,'name',p.display_name,'venueSpot',p.profession,
      'photo',p.avatar_url,'latitude',l.lat,'longitude',l.lon,'icebreakerTitle',i.title,'icebreakerPrompt',i.prompt,
      'interests',(select m.interests from public.hellow_member_interests m where m.user_id=p.id)) result
    from people l join public.profiles p on p.id=l.user_id
    left join public.hellow_featured_icebreakers i on i.user_id=p.id where p_grid=0
    order by p.id limit 100
  )
  select result from individuals
  union all
  select jsonb_build_object('id',concat(x,':',y),'count',n,'latitude',lat,'longitude',lon) from clusters
  limit 180
$$;

revoke all on function public.hellow_nationwide_visibility(boolean),public.hellow_discover_viewport(float8,float8,float8,float8,float8) from public,anon;
grant execute on function public.hellow_nationwide_visibility(boolean),public.hellow_discover_viewport(float8,float8,float8,float8,float8) to authenticated;
commit;
