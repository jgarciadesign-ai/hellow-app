begin;

-- Operator inputs are surveyed or authoritative public pedestrian areas and road
-- geometries. A missing sidewalk is acceptable when public pedestrian access is known.
create function public.hellow_verified_roadside_area(
  p_road jsonb, p_public_area jsonb, p_exclusions jsonb, p_class text, p_max_mph numeric, p_road_width_m numeric
) returns extensions.geometry language plpgsql stable set search_path = '' as $$
declare road extensions.geometry;
declare area extensions.geometry;
declare exclusions extensions.geometry;
declare safe extensions.geometry;
begin
  if not coalesce(p_class in ('living_street','residential','unclassified','tertiary')
      and (p_max_mph between 1 and 45 or (p_max_mph is null and p_class in ('living_street','residential')))
      and p_road_width_m between 2 and 30,false) or p_exclusions is null then
    return null;
  end if;
  road := extensions.st_setsrid(extensions.st_geomfromgeojson(p_road),4326);
  area := extensions.st_setsrid(extensions.st_geomfromgeojson(p_public_area),4326);
  exclusions := extensions.st_setsrid(extensions.st_geomfromgeojson(p_exclusions),4326);
  if not coalesce(extensions.st_geometrytype(road) in ('ST_LineString','ST_MultiLineString')
    and extensions.st_geometrytype(area) in ('ST_Polygon','ST_MultiPolygon')
    and extensions.st_isvalid(road) and extensions.st_isvalid(area) and extensions.st_isvalid(exclusions)
    and extensions.st_length(road::extensions.geography) between 10 and 5000
    and extensions.st_area(area::extensions.geography) between 4 and 1000000,false) then return null; end if;

  safe := extensions.st_difference(extensions.st_intersection(area,
      extensions.st_buffer(road::extensions.geography,22)::extensions.geometry),
      extensions.st_buffer(road::extensions.geography,p_road_width_m / 2 + 2)::extensions.geometry);
  if not extensions.st_isempty(exclusions) then
    safe := extensions.st_difference(safe,extensions.st_buffer(exclusions::extensions.geography,4)::extensions.geometry);
  end if;
  return safe;
end $$;

create function public.hellow_generate_roadside_signals(
  p_road jsonb, p_public_area jsonb, p_exclusions jsonb, p_class text, p_max_mph numeric, p_road_width_m numeric
) returns integer language plpgsql security definer set search_path = '' as $$
declare safe extensions.geometry := public.hellow_verified_roadside_area(p_road,p_public_area,p_exclusions,p_class,p_max_mph,p_road_width_m);
declare written integer;
begin
  if extensions.st_isempty(safe) then return 0; end if;
  perform pg_advisory_xact_lock(821914,11);

  with candidates as (
    select extensions.st_pointonsurface(extensions.st_intersection(safe,extensions.st_transform(g.geom,4326))) point
    from extensions.st_squaregrid(80,extensions.st_transform(safe,3857)) g
  ), spots as (
    select point, row_number() over(order by extensions.st_x(point),extensions.st_y(point)) n from candidates c
    where not extensions.st_isempty(point) and extensions.st_contains(safe,point) and not exists (
      select from public.hellow_affiliate_drops d where d.event_id is null and d.enabled
        and extensions.st_dwithin(point::extensions.geography,
          extensions.st_setsrid(extensions.st_makepoint(d.longitude,d.latitude),4326)::extensions.geography,50)
    )
    limit 25
  ), offers as (
    select o.id, row_number() over(order by (o.code is not null),o.external_id) n
    from public.hellow_affiliate_offers o where public.hellow_feedico_offer_available(o)
    limit 25
  )
  insert into public.hellow_affiliate_drops(offer_id,latitude,longitude,enabled,placement_verified)
    select o.id,extensions.st_y(s.point),extensions.st_x(s.point),true,true from spots s join offers o using(n);
  get diagnostics written = row_count;
  return written;
end $$;

revoke all on function public.hellow_verified_roadside_area(jsonb,jsonb,jsonb,text,numeric,numeric) from public,anon,authenticated;
revoke all on function public.hellow_generate_roadside_signals(jsonb,jsonb,jsonb,text,numeric,numeric) from public, anon, authenticated;
grant execute on function public.hellow_generate_roadside_signals(jsonb,jsonb,jsonb,text,numeric,numeric) to service_role;
commit;
