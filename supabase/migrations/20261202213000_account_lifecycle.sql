begin;

alter table public.profiles add column deactivated_at timestamptz;
grant select (deactivated_at) on public.profiles to authenticated;

create table public.hellow_connection_credits (
  member_id uuid not null references public.profiles(id) on delete cascade,
  peer_id uuid not null references public.profiles(id) on delete cascade,
  primary key (member_id, peer_id)
);
alter table public.hellow_connection_credits enable row level security;
revoke all on public.hellow_connection_credits from public, anon, authenticated;

insert into public.hellow_connection_credits (member_id, peer_id)
select requester_id, recipient_id from public.hellow_connections where accepted_at is not null
union all
select recipient_id, requester_id from public.hellow_connections where accepted_at is not null;

alter policy "Update own profile" on public.profiles
  using ((select auth.uid()) = id and deactivated_at is null)
  with check ((select auth.uid()) = id and deactivated_at is null);

create function public.reject_inactive_profile_edit() returns trigger
language plpgsql set search_path = '' as $$
begin
  if old.deactivated_at is not null then
    raise exception 'Reactivate your account before editing your profile' using errcode = '42501';
  end if;
  return new;
end;
$$;
revoke all on function public.reject_inactive_profile_edit() from public, anon, authenticated;
create trigger restrict_deactivated_profile_edits before update of username, display_name, profession, avatar_url, avatar_crop, app_theme, celebration_style
on public.profiles for each row execute function public.reject_inactive_profile_edit();

create or replace function public.request_hellow_connection(p_username text) returns void
language plpgsql security definer set search_path = '' as $$
declare member_id uuid := auth.uid();
declare target_id uuid;
begin
  if member_id is null or not exists (select from public.profile_details where user_id = member_id) then
    raise exception 'Finish your profile first' using errcode = '42501';
  end if;
  select p.id into target_id from public.profiles p
  join public.profile_details d on d.user_id = p.id where p.username = p_username;
  if target_id is null or target_id = member_id then
    raise exception 'No other active HELLOW member has that username' using errcode = '22023';
  end if;
  perform p.id from public.profiles p where p.id in (member_id, target_id) order by p.id for update;
  if not exists (select from public.profiles where id = member_id and deactivated_at is null) then
    raise exception 'Reactivate your account before making connections' using errcode = '42501';
  end if;
  if not exists (select from public.profiles where id = target_id and deactivated_at is null) then
    raise exception 'No other active HELLOW member has that username' using errcode = '22023';
  end if;
  insert into public.hellow_connections (requester_id, recipient_id)
  values (member_id, target_id) on conflict do nothing;
end;
$$;

create or replace function public.respond_hellow_connection(p_id uuid, p_accept boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare connection public.hellow_connections;
begin
  select * into connection from public.hellow_connections
  where id = p_id and recipient_id = auth.uid() and accepted_at is null;
  if not found then raise exception 'Connection request is no longer pending' using errcode = '22023'; end if;

  perform p.id from public.profiles p where p.id in (connection.requester_id, connection.recipient_id)
  order by p.id for update;

  if p_accept is not true then
    delete from public.hellow_connections where id = p_id and recipient_id = auth.uid() and accepted_at is null;
    if not found then raise exception 'Connection request is no longer pending' using errcode = '22023'; end if;
    return;
  end if;
  if not exists (select from public.profiles where id = connection.requester_id and deactivated_at is null)
    or not exists (select from public.profiles where id = connection.recipient_id and deactivated_at is null) then
    raise exception 'Connection request is no longer pending' using errcode = '22023';
  end if;

  update public.hellow_connections set accepted_at = now()
  where id = p_id and recipient_id = auth.uid() and accepted_at is null;
  if not found then raise exception 'Connection request is no longer pending' using errcode = '22023'; end if;

  with credited as (
    insert into public.hellow_connection_credits (member_id, peer_id)
    values (connection.requester_id, connection.recipient_id), (connection.recipient_id, connection.requester_id)
    on conflict do nothing returning member_id
  )
  update public.profiles p set connections_count = p.connections_count + 1
  from credited where p.id = credited.member_id;
end;
$$;

create function public.hellow_account_action(p_action text, p_confirmation text) returns void
language plpgsql security definer set search_path = '' as $$
declare account_id uuid := auth.uid();
declare previous_deactivation timestamptz;
begin
  if account_id is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  if not exists (
    select from auth.sessions s
    where s.user_id = account_id and s.id::text = (auth.jwt() ->> 'session_id')
  ) then raise exception 'Sign in again to manage your account' using errcode = '42501'; end if;
  if p_action is null or p_action not in ('deactivate', 'delete', 'reactivate')
    or p_confirmation is distinct from upper(p_action) then
    raise exception 'Account action must be confirmed' using errcode = '22023';
  end if;

  select deactivated_at into previous_deactivation from public.profiles where id = account_id for update;
  if not found then raise exception 'Account is unavailable' using errcode = '42501'; end if;

  if p_action = 'delete' then
    delete from auth.users where id = account_id;
    return;
  end if;

  if p_action = 'reactivate' then
    update public.profiles set deactivated_at = null, updated_at = now()
    where id = account_id and deactivated_at is not null;
    return;
  end if;

  if previous_deactivation is not null then return; end if;

  update public.profiles set deactivated_at = now(), connections_count = 0, points = 0,
    radar_active = false, daily_area_scans_left = 1, daily_signal_opens_left = 3,
    last_quota_reset_date = current_date, last_engagement_at = now(), updated_at = now()
  where id = account_id;

  delete from public.user_locations where user_id = account_id;
  delete from public.waves where account_id in (sender_id, receiver_id);
  delete from public.conversation_participants where user_id = account_id;
  delete from public.conversation_sessions where initiator_id = account_id;
  delete from public.hellow_connections where account_id in (requester_id, recipient_id);
  delete from public.hellow_connection_credits c where c.member_id = account_id;
  delete from public.found_impact_rewards where user_id = account_id;
  delete from public.redeemed_passes where user_id = account_id;
end;
$$;
revoke all on function public.hellow_account_action(text, text) from public, anon, authenticated;
grant execute on function public.hellow_account_action(text, text) to authenticated;

commit;
