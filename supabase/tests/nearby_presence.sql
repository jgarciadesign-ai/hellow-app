-- Run against a fresh test database after applying the migrations.
begin;
do $$
declare a uuid := gen_random_uuid(); b uuid := gen_random_uuid();
begin
  insert into auth.users(id,email) values (a,'hellow-nearby-check-a@example.invalid'),(b,'hellow-nearby-check-b@example.invalid');
  insert into public.profile_details(user_id) values(a),(b);
  perform set_config('request.jwt.claim.sub',a::text,true);
  perform count(*) from public.hellow_nearby_profiles(38.8977,-77.0365,20);
  if not exists(select 1 from public.user_locations where user_id=a) then raise exception 'First member presence not written'; end if;
  perform set_config('request.jwt.claim.sub',b::text,true);
  if not exists(select 1 from public.hellow_nearby_profiles(38.8994,-77.0365,5) where id=a) then raise exception 'B could not discover A at roughly 207 yards'; end if;
  perform set_config('request.jwt.claim.sub',a::text,true);
  if not exists(select 1 from public.hellow_nearby_profiles(38.8977,-77.0365,20) where id=b) then raise exception 'A could not discover B'; end if;
  update public.user_locations set updated_at=now()-interval '55 seconds' where user_id=b;
  if not exists(select 1 from public.hellow_nearby_profiles(38.8977,-77.0365,20) where id=b) then raise exception 'Grace did not preserve B presence'; end if;
  perform set_config('request.jwt.claim.sub',b::text,true);
  perform count(*) from public.hellow_nearby_profiles(null,null,null);
  if exists(select 1 from public.user_locations where user_id=b) then raise exception 'Opting out did not clear B presence'; end if;
end $$;
rollback;
