-- Run as the database owner after migrating. Synthetic rows are rolled back.
begin;
insert into auth.users (id, email)
values
  ('10000000-0000-4000-8000-000000000001', 'hellow-rls-one@example.invalid'),
  ('10000000-0000-4000-8000-000000000002', 'hellow-rls-two@example.invalid');

update public.profiles set private_phone = 'synthetic test value'
where id in ('10000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000002');
insert into public.user_locations (user_id, coords)
values ('10000000-0000-4000-8000-000000000002', 'SRID=4326;POINT(-71 42)');

do $$
begin
  if (select count(*) from public.profiles where id in (
    '10000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000002'
  ) and points = 0 and radar_active = false) <> 2 then
    raise exception 'Auth trigger did not create safe default profiles';
  end if;
  if exists (
    select 1 from pg_catalog.pg_proc p
    join pg_catalog.pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname in ('get_nearby_people', 'open_impact_signal_drop', 'award_conversation_minute')
  ) then
    raise exception 'Prototype RPC exists';
  end if;
  if exists (
    select 1 from pg_catalog.pg_class c
    join pg_catalog.pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity
  ) then
    raise exception 'Public table lacks RLS';
  end if;
end;
$$;

set local role anon;
do $$
begin
  begin
    perform id from public.profiles;
    raise exception 'Anonymous profile read was permitted';
  exception when insufficient_privilege then null;
  end;
end;
$$;

reset role;
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000001', true);
select set_config('request.jwt.claims', '{"sub":"10000000-0000-4000-8000-000000000001","role":"authenticated"}', true);
set local role authenticated;

do $$
declare
  affected integer;
begin
  if (select count(id) from public.profiles) <> 1 or not exists (
    select id from public.profiles where id = auth.uid() and points = 0
  ) then
    raise exception 'Profile visibility did not isolate the signed-in user';
  end if;

  update public.profiles set display_name = 'My test profile' where id = auth.uid();
  get diagnostics affected = row_count;
  if affected <> 1 then raise exception 'Own profile update failed'; end if;

  update public.profiles set display_name = 'Cross-account test'
  where id = '10000000-0000-4000-8000-000000000002';
  get diagnostics affected = row_count;
  if affected <> 0 then raise exception 'Cross-account update was permitted'; end if;

  begin
    perform private_phone from public.profiles where id = auth.uid();
    raise exception 'Private contact field was readable';
  exception when insufficient_privilege then null;
  end;

  begin
    perform coords from public.user_locations;
    raise exception 'Exact location was readable';
  exception when insufficient_privilege then null;
  end;

  begin
    insert into public.user_locations (user_id, coords)
    values (auth.uid(), 'SRID=4326;POINT(-71 42)');
    raise exception 'Client location write was permitted';
  exception when insufficient_privilege then null;
  end;

  begin
    update public.profiles set points = 100 where id = auth.uid();
    raise exception 'Client points update was permitted';
  exception when insufficient_privilege then null;
  end;

  begin
    update public.profiles set daily_signal_opens_left = 999 where id = auth.uid();
    raise exception 'Client quota update was permitted';
  exception when insufficient_privilege then null;
  end;

  begin
    perform promo_code from public.impact_signal_drops;
    raise exception 'Unclaimed reward details were readable';
  exception when insufficient_privilege then null;
  end;
end;
$$;

rollback;
select 'HELLOW security checks passed' as result;
