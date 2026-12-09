begin;

create or replace function public.hellow_discover_viewport(p_west float8,p_south float8,p_east float8,p_north float8,p_grid float8)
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
    from people where p_grid>0 group by 1,2 having count(*)>1
  ), individuals as (
    select jsonb_build_object('id',p.id,'username',p.username,'name',p.display_name,'venueSpot',p.profession,
      'photo',p.avatar_url,'latitude',l.lat,'longitude',l.lon,'icebreakerTitle',i.title,'icebreakerPrompt',i.prompt,
      'interests',(select m.interests from public.hellow_member_interests m where m.user_id=p.id)) result
    from people l join public.profiles p on p.id=l.user_id
    left join public.hellow_featured_icebreakers i on i.user_id=p.id
    where not exists (select 1 from clusters c
      where c.x=floor(l.lon/nullif(p_grid,0))*p_grid and c.y=floor(l.lat/nullif(p_grid,0))*p_grid)
    order by p.id limit 100
  )
  select result from individuals
  union all
  select jsonb_build_object('id',concat(x,':',y),'count',n,'latitude',lat,'longitude',lon) from clusters
  limit 180
$$;

commit;
