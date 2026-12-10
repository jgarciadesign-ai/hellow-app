begin;

alter table public.user_locations add column device_fix_at timestamptz;

create function public.hellow_reset_device_fix()
returns trigger language plpgsql set search_path='' as $$
begin
  new.device_fix_at := null;
  return new;
end $$;
revoke all on function public.hellow_reset_device_fix() from public,anon,authenticated;
create trigger hellow_reset_device_fix before update of coords,accuracy_meters,updated_at
on public.user_locations for each row execute function public.hellow_reset_device_fix();

-- Discovery continues to use presence freshness. Physical actions check the
-- original device timestamp instead, so presence heartbeats cannot renew a fix.
create function public.hellow_publish_device_location(
  p_lat double precision,p_lon double precision,p_accuracy double precision,p_fix_at timestamptz
)
returns table (id uuid, username text, display_name text, profession text, connections_count integer,
  avatar_url text, avatar_crop jsonb, map_lat double precision, map_lon double precision,
  approximate_feet integer, icebreaker_title text, icebreaker_prompt text)
language plpgsql security definer set search_path='' as $$
begin
  return query select * from public.hellow_nearby_profiles(p_lat,p_lon,p_accuracy);
  if p_accuracy between 0 and 20 and p_fix_at between now()-interval '55 seconds' and now()+interval '5 seconds' then
    update public.user_locations l set device_fix_at=least(p_fix_at,now()) where l.user_id=auth.uid();
  end if;
end $$;
revoke all on function public.hellow_publish_device_location(double precision,double precision,double precision,timestamptz) from public,anon;
grant execute on function public.hellow_publish_device_location(double precision,double precision,double precision,timestamptz) to authenticated;

create or replace function public.hellow_social_action(p_peer uuid, p_action text, p_kind text default null,
  p_name text default null, p_value text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid();
declare first_id uuid := least(me,p_peer);
declare second_id uuid := greatest(me,p_peer);
declare stamp timestamptz;
declare my_room uuid;
declare their_room uuid;
declare new_room uuid;
declare handshake public.hellow_social_waves%rowtype;
declare elapsed integer;
declare paid integer;
declare away_at timestamptz;
declare out_of_range boolean;
declare credit_until timestamptz;
begin
  if me is null or not exists(select 1 from public.profile_details d join public.profiles p on p.id=d.user_id
      where p.id=me and p.deactivated_at is null) then raise exception 'An active profile is required' using errcode='42501'; end if;
  if p_action is null or p_action not in ('wave','shake','pulse','end','share','stop_share') then
    raise exception 'Invalid conversation action' using errcode='22023';
  end if;
  -- Serialize the short membership/accounting transaction so two simultaneous shakes cannot split a room.
  perform pg_advisory_xact_lock(821914,7);
  stamp := clock_timestamp();
  delete from public.hellow_social_waves where expires_at <= stamp;
  delete from public.hellow_social_members m where m.seen_at <= stamp - interval '45 seconds'
     or exists(select 1 from public.profiles p where p.id=m.member_id and p.deactivated_at is not null);
  delete from public.hellow_social_rooms r where
    (select count(*) from public.hellow_social_members m where m.room_id=r.id)<2;
  delete from public.hellow_social_waves w where w.invited_room is not null and not exists (
    select 1 from public.hellow_social_members m where m.room_id=w.invited_room and m.member_id=w.inviter);
  update public.hellow_social_rooms r set share_id=null,share_kind=null,share_name=null,share_value=null,shared_by=null
    where r.share_id is not null and not exists (
      select 1 from public.hellow_social_members m where m.room_id=r.id and m.member_id=r.shared_by);

  select room_id into my_room from public.hellow_social_members where member_id=me;
  if p_action in ('pulse','end','share','stop_share') then
    if my_room is null then
      if p_action='share' then raise exception 'The conversation has ended' using errcode='22023'; end if;
      return;
    end if;
    if p_action='pulse' then
      -- Only end for separation when the caller and all remaining peers have
      -- usable fixes, or the caller stopped publishing a location entirely.
      select not exists (
        select 1 from public.user_locations own where own.user_id=me and own.updated_at>stamp-interval '60 seconds'
      ) or (
        select count(*)=count(l.user_id) and coalesce(bool_and(
          not extensions.st_dwithin(own.coords,l.coords,
            22.86+least(25.0,greatest(own.accuracy_meters,l.accuracy_meters)))
        ),false)
        from public.hellow_social_members other
        join public.user_locations own on own.user_id=me and own.updated_at>stamp-interval '30 seconds'
          and own.accuracy_meters<=80
        left join public.user_locations l on l.user_id=other.member_id and l.updated_at>stamp-interval '30 seconds'
          and l.accuracy_meters<=80
        where other.room_id=my_room and other.member_id<>me
      ) into out_of_range;
      update public.hellow_social_members
        set away_since=case when out_of_range then coalesce(away_since,stamp) end
        where member_id=me returning away_since into away_at;
      if away_at<=stamp-interval '20 seconds' then p_action:='end'; end if;
    end if;
    if p_action in ('pulse','end') then
      credit_until:=coalesce(away_at,stamp);
      select floor(extract(epoch from (credit_until-joined_at))/60)::integer, paid_minutes
        into elapsed,paid from public.hellow_social_members where member_id=me;
      if elapsed>paid then update public.profiles set points=points+5*(elapsed-paid) where id=me; end if;
      if p_action='pulse' then
        update public.hellow_social_members set seen_at=stamp,paid_minutes=greatest(paid_minutes,elapsed) where member_id=me;
      else
        if (select count(*) from public.hellow_social_members where room_id=my_room)=2 then
          update public.profiles p set points=p.points+5*greatest(0,
            floor(extract(epoch from (credit_until-m.joined_at))/60)::integer-m.paid_minutes)
          from public.hellow_social_members m where m.room_id=my_room and m.member_id=p.id and m.member_id<>me;
        end if;
        update public.hellow_social_rooms set share_id=null,share_kind=null,share_name=null,share_value=null,shared_by=null
          where id=my_room and shared_by=me;
        delete from public.hellow_social_members where member_id=me;
        delete from public.hellow_social_rooms where id=my_room and
          (select count(*) from public.hellow_social_members where room_id=my_room)<2;
      end if;
    elsif p_action='share' then
      if p_name is null or length(p_name)>180 or p_kind is null or p_value is null or not (
        (p_kind='link' and length(p_value)<=2048 and p_value ~ '^https://[^[:space:]]+$')
        or (p_kind='file' and length(p_value)<=2100000 and
          p_value ~ '^data:(image/(jpeg|png|gif|webp)|video/(mp4|webm)|audio/(mpeg|wav)|application/pdf);base64,[A-Za-z0-9+/]+=*$')
      ) then raise exception 'Choose a supported file or an HTTPS link' using errcode='22023'; end if;
      update public.hellow_social_rooms set share_id=gen_random_uuid(),share_kind=p_kind,share_name=p_name,
        share_value=p_value,shared_by=me where id=my_room;
    else
      update public.hellow_social_rooms set share_id=null,share_kind=null,share_name=null,share_value=null,shared_by=null
        where id=my_room and shared_by=me;
    end if;
    return;
  end if;

  if p_peer is null or p_peer=me or not exists(select 1 from public.profile_details d join public.profiles p on p.id=d.user_id
      where p.id=p_peer and p.deactivated_at is null) then raise exception 'Choose a nearby member' using errcode='22023'; end if;
  select room_id into their_room from public.hellow_social_members where member_id=p_peer;
  if my_room is not null and their_room is not null then
    raise exception 'That member is already in a conversation' using errcode='22023';
  end if;
  if not exists (
    select 1 from public.user_locations a join public.user_locations b on b.user_id=p_peer
    where a.user_id=me and least(a.updated_at,b.updated_at)>stamp-interval '25 seconds'
      and case when p_action='shake' then
        a.device_fix_at>stamp-interval '25 seconds' and b.device_fix_at>stamp-interval '25 seconds'
        and a.accuracy_meters between 0 and 20 and b.accuracy_meters between 0 and 20
        and extensions.st_distance(a.coords,b.coords)+a.accuracy_meters+b.accuracy_meters
          <= public.hellow_handshake_distance_feet()*0.3048
      else extensions.st_dwithin(a.coords,b.coords,250+least(100.0,greatest(a.accuracy_meters,b.accuracy_meters))) end
  ) then
    if p_action='shake' then raise exception 'Move within % feet. Both devices need precise, recent location readings to confirm the Handshake', public.hellow_handshake_distance_feet() using errcode='22023'; end if;
    raise exception 'Both members must be nearby with Nearby on' using errcode='22023';
  end if;

  if p_action='wave' then
    insert into public.hellow_social_waves(member_a,member_b,waved_a,waved_b,invited_room,inviter,expires_at)
      values(first_id,second_id,case when me=first_id then stamp end,case when me=second_id then stamp end,
        coalesce(my_room,their_room),case when my_room is not null then me when their_room is not null then p_peer end,
        stamp+interval '2 minutes')
      on conflict (member_a,member_b) do update
        set waved_a=coalesce(excluded.waved_a,hellow_social_waves.waved_a),
            waved_b=coalesce(excluded.waved_b,hellow_social_waves.waved_b),
            tapped_a=null,tapped_b=null,expires_at=excluded.expires_at,
            invited_room=coalesce(hellow_social_waves.invited_room,excluded.invited_room),
            inviter=coalesce(hellow_social_waves.inviter,excluded.inviter);
    return;
  end if;

  select * into handshake from public.hellow_social_waves where member_a=first_id and member_b=second_id;
  if not found or handshake.waved_a is null or handshake.waved_b is null or
    least(handshake.waved_a,handshake.waved_b)<stamp-interval '2 minutes' then
    raise exception 'Both members need to wave first' using errcode='22023';
  end if;
  if me=first_id then handshake.tapped_a:=stamp; else handshake.tapped_b:=stamp; end if;
  if handshake.tapped_a is null or handshake.tapped_b is null or least(handshake.tapped_a,handshake.tapped_b)<stamp-interval '15 seconds' then
    update public.hellow_social_waves set tapped_a=handshake.tapped_a,tapped_b=handshake.tapped_b
      where member_a=first_id and member_b=second_id;
    return;
  end if;

  if handshake.invited_room is not null and not exists(select 1 from public.hellow_social_members
      where member_id=handshake.inviter and room_id=handshake.invited_room) then
    raise exception 'That invitation expired. Wave again to start a new conversation' using errcode='22023';
  end if;
  new_room:=coalesce(my_room,their_room);
  if handshake.invited_room is distinct from new_room then
    raise exception 'That conversation changed. Start with a new wave' using errcode='22023';
  end if;
  if new_room is null then insert into public.hellow_social_rooms(started_at) values(stamp) returning id into new_room; end if;
  insert into public.hellow_social_members(member_id,room_id,joined_at,seen_at)
    values(first_id,new_room,stamp,stamp),(second_id,new_room,stamp,stamp) on conflict(member_id) do nothing;
  insert into public.hellow_connections(requester_id,recipient_id,created_at,accepted_at,verified_at)
    values(first_id,second_id,stamp,stamp,stamp)
    on conflict (least(requester_id,recipient_id),greatest(requester_id,recipient_id)) do update
    set verified_at=coalesce(hellow_connections.verified_at,excluded.verified_at),
      accepted_at=coalesce(hellow_connections.accepted_at,excluded.accepted_at);
  update public.profiles set connections_count=connections_count+1,points=points+50 where id in (first_id,second_id);
  delete from public.hellow_social_waves where member_a=first_id and member_b=second_id;
end;
$$;

create or replace function public.hellow_claim_affiliate_drop(p_drop uuid)
returns uuid language plpgsql security definer set search_path = '' as $$
declare member uuid := auth.uid();
declare target uuid;
begin
  select o.id into target
  from public.hellow_affiliate_drops d
  join public.hellow_affiliate_offers o on o.id=d.offer_id
  join public.profiles p on p.id=member and p.deactivated_at is null
  join public.user_locations l on l.user_id=p.id
  where d.id=p_drop and public.hellow_feedico_offer_available(o) and public.hellow_signal_access(d,member,l.coords)
    and l.device_fix_at > now() - interval '55 seconds'
    and l.accuracy_meters between 0 and 20
    and extensions.st_dwithin(l.coords, extensions.st_setsrid(extensions.st_makepoint(d.longitude,d.latitude),4326)::extensions.geography,30.48);
  if target is null then
    raise exception 'This Signal is unavailable or requires a recent precise GPS fix within 100 feet.' using errcode='22023';
  end if;
  insert into public.hellow_affiliate_wallet(member_id,offer_id) values(member,target) on conflict do nothing;
  return target;
end $$;

commit;
