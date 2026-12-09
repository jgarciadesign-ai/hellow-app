begin;
create function public.hellow_handshake_distance_feet()
returns integer language sql immutable set search_path='' as $$ select 50 $$;
revoke all on function public.hellow_handshake_distance_feet() from public,anon;
grant execute on function public.hellow_handshake_distance_feet() to authenticated;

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
      and extensions.st_dwithin(a.coords,b.coords,case when p_action='shake' then public.hellow_handshake_distance_feet()*0.3048
        else 250+least(100.0,greatest(a.accuracy_meters,b.accuracy_meters)) end)
  ) then
    if p_action='shake' then raise exception 'Move within % feet and try again once your location updates', public.hellow_handshake_distance_feet() using errcode='22023'; end if;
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

create function public.hellow_personal_activity(p_before timestamptz default null,p_before_id uuid default null)
returns setof jsonb language sql stable security definer set search_path='' as $$
  with activity as materialized (
    select e.id,e.met_at,e.ended_at,s.published_at,s.private_identity,s.peer_identity_allowed,
      me.display_name own_name,me.avatar_url own_photo,other.display_name other_name,other.avatar_url other_photo,
      s.author_id,me.id own_id,s.topic,
      case when jsonb_array_length(coalesce(own_note.icebreakers,'[]'))>0 then own_note.icebreakers
        else coalesce(other_note.icebreakers,'[]') end cards
    from public.hellow_collected_encounters e
    join public.profiles me on me.id=auth.uid() and me.deactivated_at is null and me.id in(e.member_a,e.member_b)
    join public.profiles other on other.id=case when e.member_a=me.id then e.member_b else e.member_a end and other.deactivated_at is null
    left join public.hellow_activity_publications s on s.encounter_id=e.id and s.published_at is not null
    left join public.hellow_conversation_notes own_note on own_note.encounter_id=e.id and own_note.member_id=me.id
    left join public.hellow_conversation_notes other_note on other_note.encounter_id=e.id and other_note.member_id=other.id
    where e.ended_at is not null and (p_before is null or (e.ended_at,e.id)<(p_before,p_before_id))
      and (s.published_at is not null or jsonb_array_length(coalesce(own_note.icebreakers,'[]'))>0
        or jsonb_array_length(coalesce(other_note.icebreakers,'[]'))>0)
    order by e.ended_at desc,e.id desc limit 10
  )
  select jsonb_build_object('id',a.id,'date',a.ended_at,'personalOnly',a.published_at is null,
    'topic',coalesce(a.topic,(select case cardinality(titles) when 1 then titles[1] when 2 then titles[1]||' and '||titles[2]
      else array_to_string(titles[1:cardinality(titles)-1],', ')||', and '||titles[cardinality(titles)] end
      from (select array_agg(c.card->>'title' order by c.ordinality) titles from jsonb_array_elements(a.cards) with ordinality c(card,ordinality)) f)),
    'author',case when a.author_id is null or a.author_id=a.own_id then jsonb_build_object('name',a.own_name,'photo',a.own_photo)
      else jsonb_build_object('name',a.other_name,'photo',a.other_photo) end,
    'peer',case when a.published_at is not null and (a.private_identity or not a.peer_identity_allowed) then null
      when a.author_id is null or a.author_id=a.own_id then jsonb_build_object('name',a.other_name,'photo',a.other_photo)
      else jsonb_build_object('name',a.own_name,'photo',a.own_photo) end,
    'likes',(select count(*) from public.hellow_activity_likes l where l.encounter_id=a.id),
    'liked',exists(select from public.hellow_activity_likes l where l.encounter_id=a.id and l.member_id=a.own_id))
  from activity a order by a.ended_at desc,a.id desc
$$;
revoke all on function public.hellow_personal_activity(timestamptz,uuid) from public,anon;
grant execute on function public.hellow_personal_activity(timestamptz,uuid) to authenticated;
commit;
