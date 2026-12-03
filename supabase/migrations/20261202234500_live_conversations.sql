begin;

create table public.hellow_live_conversations (
  member_a uuid not null references public.profiles(id) on delete cascade,
  member_b uuid not null references public.profiles(id) on delete cascade,
  waved_a timestamptz,
  waved_b timestamptz,
  tapped_a timestamptz,
  tapped_b timestamptz,
  seen_a timestamptz,
  seen_b timestamptz,
  session_id uuid,
  started_at timestamptz,
  paid_minutes integer not null default 0,
  share_id uuid,
  share_kind text,
  share_name text,
  share_value text,
  shared_by uuid,
  primary key (member_a, member_b),
  check (member_a < member_b)
);
alter table public.hellow_live_conversations enable row level security;
revoke all on public.hellow_live_conversations from public, anon, authenticated;

create function public.hellow_conversation(p_peer uuid, p_action text, p_kind text default null,
  p_name text default null, p_value text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid();
declare first_id uuid := least(me, p_peer);
declare second_id uuid := greatest(me, p_peer);
declare first_member boolean := me = first_id;
declare entry public.hellow_live_conversations%rowtype;
declare current_time_at timestamptz := statement_timestamp();
declare last_seen timestamptz;
declare minutes_owed integer;
begin
  if me is null or p_peer is null or me = p_peer or p_action is null or
    p_action not in ('wave','tap','pulse','end','share','stop_share') then
    raise exception 'Invalid conversation action' using errcode = '22023';
  end if;
  -- Establish one lock order for the pair before writing points or connection credits.
  perform p.id from public.profiles p where p.id in (first_id, second_id) order by p.id for update;
  if (select count(*) from public.profiles p join public.profile_details d on d.user_id=p.id
      where p.id in (me,p_peer) and p.deactivated_at is null) <> 2 then
    raise exception 'Both members need an active profile' using errcode = '42501';
  end if;
  if p_action = 'wave' and not exists (
    select 1 from public.user_locations a join public.user_locations b on b.user_id=p_peer
    where a.user_id=me and least(a.updated_at,b.updated_at)>current_time_at-interval '35 seconds'
      and extensions.st_dwithin(a.coords,b.coords,150)
  ) then raise exception 'Both members must be nearby with Nearby turned on' using errcode = '22023'; end if;

  if p_action = 'wave' then
    insert into public.hellow_live_conversations(member_a,member_b) values(first_id,second_id) on conflict do nothing;
  end if;
  select * into entry from public.hellow_live_conversations
    where member_a=first_id and member_b=second_id for update;
  if not found then return; end if;

  if entry.started_at is not null then
    last_seen := least(entry.seen_a,entry.seen_b);
    if p_action = 'pulse' and last_seen >= current_time_at-interval '45 seconds' then
      if first_member then entry.seen_a := current_time_at; else entry.seen_b := current_time_at; end if;
      last_seen := least(entry.seen_a,entry.seen_b);
    end if;
    minutes_owed := greatest(0, floor(extract(epoch from (last_seen-entry.started_at))/60)::integer-entry.paid_minutes);
    if minutes_owed > 0 then
      update public.profiles set points=points+5*minutes_owed where id in (first_id,second_id);
      entry.paid_minutes := entry.paid_minutes+minutes_owed;
    end if;
    if p_action = 'end' or last_seen < current_time_at-interval '45 seconds' then
      entry.session_id := null;
      entry.started_at := null;
      entry.waved_a := null; entry.waved_b := null;
      entry.tapped_a := null; entry.tapped_b := null;
      entry.share_id := null; entry.share_kind := null; entry.share_name := null;
      entry.share_value := null; entry.shared_by := null;
    end if;
  end if;

  if p_action = 'wave' and entry.started_at is null then
    if first_member then entry.waved_a := current_time_at; else entry.waved_b := current_time_at; end if;
  elsif p_action = 'tap' and entry.started_at is null then
    if entry.waved_a is null or entry.waved_b is null
      or least(entry.waved_a,entry.waved_b) < current_time_at-interval '2 minutes' then
      raise exception 'Both members need to wave first' using errcode = '22023';
    end if;
    if not exists (
      select 1 from public.user_locations a join public.user_locations b on b.user_id=p_peer
      where a.user_id=me and least(a.updated_at,b.updated_at)>current_time_at-interval '25 seconds'
        and extensions.st_dwithin(a.coords,b.coords,7.62)
    ) then raise exception 'Move within 25 feet and wait for a fresh location fix' using errcode = '22023'; end if;
    if first_member then entry.tapped_a := current_time_at; else entry.tapped_b := current_time_at; end if;
    if entry.tapped_a is not null and entry.tapped_b is not null
      and least(entry.tapped_a,entry.tapped_b) >= current_time_at-interval '15 seconds' then
      entry.session_id := gen_random_uuid();
      entry.started_at := current_time_at;
      entry.seen_a := current_time_at; entry.seen_b := current_time_at;
      entry.paid_minutes := 0;
      insert into public.hellow_connections(requester_id,recipient_id,accepted_at)
      values(me,p_peer,current_time_at) on conflict ((least(requester_id,recipient_id)),(greatest(requester_id,recipient_id)))
      do update set accepted_at = coalesce(hellow_connections.accepted_at,excluded.accepted_at);
      with credited as (
        insert into public.hellow_connection_credits(member_id,peer_id)
          values(first_id,second_id),(second_id,first_id) on conflict do nothing returning member_id
      )
      update public.profiles p set connections_count=p.connections_count+1 from credited where p.id=credited.member_id;
    end if;
  elsif p_action = 'share' and entry.started_at is not null then
    if p_name is null or length(p_name)>180 or p_kind is null or p_value is null or not (
      (p_kind='link' and length(p_value)<=2048 and p_value ~ '^https://[^[:space:]]+$')
      or (p_kind='file' and length(p_value)<=2100000 and
        p_value ~ '^data:(image/(jpeg|png|gif|webp)|video/(mp4|webm)|audio/(mpeg|wav)|application/pdf);base64,[A-Za-z0-9+/]+=*$')
    ) then raise exception 'Choose a supported file or an HTTPS link' using errcode = '22023'; end if;
    entry.share_id := gen_random_uuid(); entry.share_kind := p_kind; entry.share_name := p_name;
    entry.share_value := p_value; entry.shared_by := me;
  elsif p_action = 'stop_share' and entry.shared_by=me then
    entry.share_id := null; entry.share_kind := null; entry.share_name := null;
    entry.share_value := null; entry.shared_by := null;
  end if;
  update public.hellow_live_conversations
    set waved_a=entry.waved_a,waved_b=entry.waved_b,tapped_a=entry.tapped_a,tapped_b=entry.tapped_b,
      seen_a=entry.seen_a,seen_b=entry.seen_b,session_id=entry.session_id,started_at=entry.started_at,
      paid_minutes=entry.paid_minutes,share_id=entry.share_id,share_kind=entry.share_kind,share_name=entry.share_name,
      share_value=entry.share_value,shared_by=entry.shared_by
    where member_a=first_id and member_b=second_id;
end;
$$;

create function public.list_hellow_conversations()
returns table (peer_id uuid, username text, display_name text, waved boolean, waved_back boolean, tapped boolean,
  session_id uuid, started_at timestamptz, share_id uuid, share_kind text, share_name text, sharing boolean, points integer)
language sql stable security definer set search_path = '' as $$
  select p.id,p.username,p.display_name,
    coalesce((case when auth.uid()=c.member_a then c.waved_a else c.waved_b end)>now()-interval '2 minutes',false),
    coalesce((case when auth.uid()=c.member_a then c.waved_b else c.waved_a end)>now()-interval '2 minutes',false),
    coalesce((case when auth.uid()=c.member_a then c.tapped_a else c.tapped_b end)>now()-interval '15 seconds',false),
    case when least(c.seen_a,c.seen_b)>now()-interval '45 seconds' then c.session_id end,
    case when least(c.seen_a,c.seen_b)>now()-interval '45 seconds' then c.started_at end,
    c.share_id,c.share_kind,c.share_name,c.shared_by=auth.uid(),me.points
  from public.hellow_live_conversations c
  join public.profiles me on me.id=auth.uid() and me.deactivated_at is null
  join public.profiles p on p.id=case when me.id=c.member_a then c.member_b else c.member_a end and p.deactivated_at is null
  where me.id in (c.member_a,c.member_b) and
    (least(c.seen_a,c.seen_b)>now()-interval '45 seconds' and c.started_at is not null
     or greatest(c.waved_a,c.waved_b)>now()-interval '2 minutes');
$$;

create function public.hellow_shared_media(p_id uuid)
returns text language sql stable security definer set search_path = '' as $$
  select c.share_value from public.hellow_live_conversations c
  join public.profiles p on p.id=auth.uid() and p.deactivated_at is null
  where p.id in (c.member_a,c.member_b) and c.share_id=p_id and c.started_at is not null
    and least(c.seen_a,c.seen_b)>now()-interval '45 seconds';
$$;

create table public.hellow_featured_icebreakers (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  title text not null check(length(title) between 1 and 80),
  prompt text not null check(length(prompt) between 1 and 280)
);
alter table public.hellow_featured_icebreakers enable row level security;
create policy "Manage own featured icebreaker" on public.hellow_featured_icebreakers
for all to authenticated using (user_id=(select auth.uid())) with check (user_id=(select auth.uid()));
revoke all on public.hellow_featured_icebreakers from public, anon, authenticated;
grant select, insert, update, delete on public.hellow_featured_icebreakers to authenticated;

create function public.hellow_nearby_profiles(p_lat double precision, p_lon double precision, p_accuracy double precision)
returns table (id uuid, username text, display_name text, profession text, connections_count integer,
  avatar_url text, avatar_crop jsonb, map_lat double precision, map_lon double precision,
  approximate_feet integer, icebreaker_title text, icebreaker_prompt text)
language sql volatile security definer set search_path = '' as $$
  select n.*, (round(extensions.st_distance(l.coords,
    extensions.st_setsrid(extensions.st_makepoint(p_lon,p_lat),4326)::extensions.geography)*3.28084/10)*10)::integer,
    i.title,i.prompt
  from public.hellow_nearby_map(p_lat,p_lon,p_accuracy) n
  join public.user_locations l on l.user_id=n.id
  left join public.hellow_featured_icebreakers i on i.user_id=n.id;
$$;

revoke all on function public.hellow_conversation(uuid,text,text,text,text), public.list_hellow_conversations(),
  public.hellow_shared_media(uuid), public.hellow_nearby_profiles(double precision,double precision,double precision) from public, anon;
grant execute on function public.hellow_conversation(uuid,text,text,text,text), public.list_hellow_conversations(),
  public.hellow_shared_media(uuid), public.hellow_nearby_profiles(double precision,double precision,double precision) to authenticated;

commit;
