begin;

create table public.hellow_social_rooms (
  id uuid primary key default gen_random_uuid(),
  started_at timestamptz not null,
  share_id uuid,
  share_kind text,
  share_name text,
  share_value text,
  shared_by uuid references public.profiles(id) on delete set null
);
create table public.hellow_social_members (
  member_id uuid primary key references public.profile_details(user_id) on delete cascade,
  room_id uuid not null references public.hellow_social_rooms(id) on delete cascade,
  joined_at timestamptz not null,
  seen_at timestamptz not null,
  paid_minutes integer not null default 0
);
create index hellow_social_members_room on public.hellow_social_members(room_id);
create table public.hellow_social_waves (
  member_a uuid not null references public.profile_details(user_id) on delete cascade,
  member_b uuid not null references public.profile_details(user_id) on delete cascade,
  waved_a timestamptz,
  waved_b timestamptz,
  tapped_a timestamptz,
  tapped_b timestamptz,
  invited_room uuid,
  inviter uuid,
  expires_at timestamptz not null,
  primary key (member_a,member_b),
  check (member_a < member_b)
);
alter table public.hellow_social_rooms enable row level security;
alter table public.hellow_social_members enable row level security;
alter table public.hellow_social_waves enable row level security;
revoke all on public.hellow_social_rooms, public.hellow_social_members, public.hellow_social_waves from public, anon, authenticated;

create function public.hellow_social_action(p_peer uuid, p_action text, p_kind text default null,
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
begin
  if me is null or not exists(select 1 from public.profile_details d join public.profiles p on p.id=d.user_id
      where p.id=me and p.deactivated_at is null) then raise exception 'An active profile is required' using errcode='42501'; end if;
  if p_action is null or p_action not in ('wave','tap','pulse','end','share','stop_share') then
    raise exception 'Invalid conversation action' using errcode='22023';
  end if;
  -- Serialize the short membership/accounting transaction so two simultaneous taps cannot split a room.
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
    if p_action in ('pulse','end') then
      select floor(extract(epoch from (stamp-joined_at))/60)::integer, paid_minutes
        into elapsed,paid from public.hellow_social_members where member_id=me;
      if elapsed>paid then update public.profiles set points=points+5*(elapsed-paid) where id=me; end if;
      if p_action='pulse' then
        update public.hellow_social_members set seen_at=stamp,paid_minutes=elapsed where member_id=me;
      else
        if (select count(*) from public.hellow_social_members where room_id=my_room)=2 then
          update public.profiles p set points=p.points+5*greatest(0,
            floor(extract(epoch from (stamp-m.joined_at))/60)::integer-m.paid_minutes)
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
      and extensions.st_dwithin(a.coords,b.coords,case when p_action='tap' then 7.62 else 150 end)
  ) then
    if p_action='tap' then raise exception 'Move within 25 feet and wait for a fresh location fix' using errcode='22023'; end if;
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
  update public.profiles set connections_count=connections_count+1 where id in (first_id,second_id);
  delete from public.hellow_social_waves where member_a=first_id and member_b=second_id;
end;
$$;

create function public.list_hellow_social()
returns table (peer_id uuid, username text, display_name text, waved boolean, waved_back boolean, tapped boolean,
  session_id uuid, started_at timestamptz, share_id uuid, share_kind text, share_name text, sharing boolean,
  members jsonb, invited_group boolean)
language sql stable security definer set search_path = '' as $$
  select p.id,p.username,p.display_name,
    (case when me.id=w.member_a then w.waved_a else w.waved_b end)>now()-interval '2 minutes',
    (case when me.id=w.member_a then w.waved_b else w.waved_a end)>now()-interval '2 minutes',
    (case when me.id=w.member_a then w.tapped_a else w.tapped_b end)>now()-interval '15 seconds',
    null::uuid,null::timestamptz,null::uuid,null::text,null::text,false,null::jsonb,w.invited_room is not null
  from public.hellow_social_waves w
  join public.profiles me on me.id=auth.uid() and me.deactivated_at is null
  join public.profiles p on p.id=case when me.id=w.member_a then w.member_b else w.member_a end and p.deactivated_at is null
  where me.id in (w.member_a,w.member_b) and w.expires_at>now()
  union all
  select peers.peer_id,peers.username,peers.display_name,false,false,false,
    r.id,m.joined_at,r.share_id,r.share_kind,r.share_name,r.shared_by=m.member_id,peers.members,false
  from public.hellow_social_members m
  join public.hellow_social_rooms r on r.id=m.room_id
  join public.profiles me on me.id=m.member_id and me.deactivated_at is null
  cross join lateral (
    select (array_agg(p.id order by p.id))[1] as peer_id,
      (array_agg(p.username order by p.id))[1] as username,
      (array_agg(p.display_name order by p.id))[1] as display_name,
      jsonb_agg(jsonb_build_object('id',p.id,'username',p.username,'name',p.display_name) order by p.id) as members
    from public.hellow_social_members other
    join public.profiles p on p.id=other.member_id and p.deactivated_at is null
    where other.room_id=r.id and other.member_id<>m.member_id and other.seen_at>now()-interval '45 seconds'
    having count(*)>0
  ) peers
  where me.id=auth.uid() and m.seen_at>now()-interval '45 seconds';
$$;

create function public.hellow_social_media(p_id uuid)
returns text language sql stable security definer set search_path = '' as $$
  select r.share_value from public.hellow_social_rooms r
  join public.hellow_social_members m on m.room_id=r.id and m.member_id=auth.uid()
  join public.profiles p on p.id=m.member_id and p.deactivated_at is null
  where r.share_id=p_id and m.seen_at>now()-interval '45 seconds' and exists (
    select 1 from public.hellow_social_members other join public.profiles active on active.id=other.member_id
    where other.room_id=r.id and other.member_id<>m.member_id and other.seen_at>now()-interval '45 seconds' and active.deactivated_at is null
  );
$$;

revoke all on function public.hellow_social_action(uuid,text,text,text,text),public.list_hellow_social(),public.hellow_social_media(uuid) from public,anon;
grant execute on function public.hellow_social_action(uuid,text,text,text,text),public.list_hellow_social(),public.hellow_social_media(uuid) to authenticated;
revoke execute on function public.hellow_conversation(uuid,text,text,text,text),public.list_hellow_conversations(),
  public.hellow_shared_media(uuid),public.request_hellow_connection(text),public.respond_hellow_connection(uuid,boolean),
  public.list_hellow_connections(),public.remove_hellow_connection(uuid) from authenticated;

commit;
