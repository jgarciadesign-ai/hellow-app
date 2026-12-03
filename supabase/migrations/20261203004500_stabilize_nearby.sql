begin;

create or replace function public.hellow_nearby(p_lat double precision, p_lon double precision, p_accuracy double precision)
returns table (id uuid, username text, display_name text, profession text, connections_count integer, distance_band text)
language plpgsql security definer set search_path = '' as $$
declare member_id uuid := auth.uid();
declare position extensions.geography;
begin
  if member_id is null or not exists (
    select from public.profiles p join public.profile_details d on d.user_id = p.id
    where p.id = member_id and p.deactivated_at is null
  ) then raise exception 'An active profile is required' using errcode = '42501'; end if;

  if p_lat is null and p_lon is null and p_accuracy is null then
    delete from public.user_locations l where l.user_id = member_id;
    return;
  end if;
  if not coalesce(p_lat between -90 and 90 and p_lon between -180 and 180 and p_accuracy between 0 and 250, false)
    then raise exception 'A recent precise location is required' using errcode = '22023'; end if;

  position := extensions.st_setsrid(extensions.st_makepoint(p_lon, p_lat), 4326)::extensions.geography;
  insert into public.user_locations (user_id, coords, accuracy_meters, updated_at)
    values (member_id, position, p_accuracy, now())
    on conflict (user_id) do update
    set coords = excluded.coords, accuracy_meters = excluded.accuracy_meters, updated_at = excluded.updated_at;

  return query
    select p.id, p.username, p.display_name, p.profession, p.connections_count, 'Nearby'::text
    from public.user_locations l
    join public.profiles p on p.id = l.user_id
    join public.profile_details d on d.user_id = p.id
    where l.user_id <> member_id and p.deactivated_at is null
      and l.updated_at > now() - interval '35 seconds'
      and extensions.st_dwithin(l.coords, position, 250)
      and extensions.st_dwithin(l.coords, position,
        150 + least(100.0, greatest(p_accuracy, coalesce(l.accuracy_meters, 0))))
    order by extensions.st_distance(l.coords, position), p.username limit 30;
end;
$$;

revoke all on function public.hellow_nearby(double precision, double precision, double precision) from public, anon;
grant execute on function public.hellow_nearby(double precision, double precision, double precision) to authenticated;

commit;
