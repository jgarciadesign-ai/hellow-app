begin;

create function public.hellow_nearby_map(p_lat double precision, p_lon double precision, p_accuracy double precision)
returns table (id uuid, username text, display_name text, profession text, connections_count integer,
  avatar_url text, avatar_crop jsonb, map_lat double precision, map_lon double precision)
language plpgsql security definer set search_path = '' as $$
begin
  return query
    select n.id, n.username, n.display_name, n.profession, n.connections_count, p.avatar_url, p.avatar_crop,
      (round(extensions.st_y(l.coords::extensions.geometry) * 2000) / 2000)::double precision,
      (round(extensions.st_x(l.coords::extensions.geometry) * 2000) / 2000)::double precision
    from public.hellow_nearby(p_lat, p_lon, p_accuracy) n
    join public.profiles p on p.id = n.id and p.deactivated_at is null
    join public.user_locations l on l.user_id = n.id and l.updated_at > now() - interval '35 seconds';
end;
$$;

revoke all on function public.hellow_nearby_map(double precision, double precision, double precision) from public, anon;
grant execute on function public.hellow_nearby_map(double precision, double precision, double precision) to authenticated;

commit;
