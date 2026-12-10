begin;

alter table public.hellow_social_waves
  add column public_activity_a boolean not null default false,
  add column public_activity_b boolean not null default false;

-- The client displays the Activity disclosure before using this Wave entry point.
-- Older clients can still wave and connect without publishing their encounters.
create function public.hellow_public_activity_wave(p_peer uuid)
returns void language plpgsql security definer set search_path='' as $$
declare member uuid := auth.uid();
begin
  perform public.hellow_social_action(p_peer,'wave');
  update public.hellow_social_waves w
    set public_activity_a = w.public_activity_a or member=w.member_a,
        public_activity_b = w.public_activity_b or member=w.member_b
  where w.member_a=least(member,p_peer) and w.member_b=greatest(member,p_peer);
end $$;
revoke all on function public.hellow_public_activity_wave(uuid) from public,anon;
grant execute on function public.hellow_public_activity_wave(uuid) to authenticated;

alter table public.hellow_activity_publications
  add column automatic boolean not null default false,
  alter column topic drop not null;

-- Only publish a verified pairing whose two participants waved after disclosure.
-- In group rooms, pairs without their own mutual Wave stay private.
create function public.hellow_publish_encounter_activity()
returns trigger language plpgsql security definer set search_path='' as $$
begin
  if tg_op='INSERT' then
    insert into public.hellow_activity_publications(
      encounter_id,author_id,topic,private_identity,peer_identity_allowed,published_at,icebreakers,automatic
    )
    select new.id,new.member_a,null,false,true,new.met_at,
      coalesce((
        select jsonb_agg(jsonb_build_object('title',c.title) order by c.user_id)
        from public.icebreaker_cards c
        where c.id=any(new.suggested_icebreaker_ids)
      ),'[]'::jsonb),true
    where exists(
      select 1 from public.hellow_social_waves w
      where w.member_a=new.member_a and w.member_b=new.member_b
        and w.public_activity_a and w.public_activity_b
        and least(w.waved_a,w.waved_b)>new.met_at-interval '2 minutes'
    );
  else
    update public.hellow_activity_publications a
    set topic=(select string_agg(item->>'title',' and ' order by ordinal)
      from jsonb_array_elements(a.icebreakers) with ordinality as titles(item,ordinal))
    where a.encounter_id=new.id and a.automatic;
  end if;
  return null;
end $$;
revoke all on function public.hellow_publish_encounter_activity() from public,anon,authenticated;

-- The old length limit remains for manual legacy publications. Snapshot titles
-- retain the full title from the card, including titles from older app versions.
alter table public.hellow_activity_publications
  drop constraint hellow_activity_publications_topic_check,
  add constraint hellow_activity_publications_topic_check
    check (automatic or (topic is not null and char_length(topic) between 1 and 420));

create trigger hellow_publish_activity_at_start after insert on public.hellow_collected_encounters
for each row execute function public.hellow_publish_encounter_activity();
create trigger hellow_finish_activity_at_end after update of ended_at on public.hellow_collected_encounters
for each row when (old.ended_at is null and new.ended_at is not null)
execute function public.hellow_publish_encounter_activity();

create or replace function public.hellow_activity_scope(p_member uuid,p_encounter uuid)
returns text[] language sql stable security definer set search_path='' as $$
  select array_remove(array[
    case when s.automatic then 'public' end,
    case when exists(select 1 from public.hellow_conversation_notes n
      where n.encounter_id=e.id and n.member_id=p_member) then 'mine' end,
    case when exists(select 1 from public.user_locations loc where loc.user_id=p_member
      and loc.updated_at>now()-interval '55 seconds' and extensions.st_dwithin(loc.coords,e.discovery_area,
        coalesce(nullif(current_setting('hellow.activity_radius_meters',true),'')::double precision,20000))) then 'nearby' end,
    case when exists(select 1 from public.hellow_connections h
      where h.verified_at is not null and p_member in(h.requester_id,h.recipient_id)
      and (s.author_id in(h.requester_id,h.recipient_id)
        or (not s.private_identity and s.peer_identity_allowed and
          (case when e.member_a=s.author_id then e.member_b else e.member_a end) in(h.requester_id,h.recipient_id))))
      then 'connections' end
  ],null)
  from public.hellow_activity_publications s
  join public.hellow_collected_encounters e on e.id=s.encounter_id
  join public.profiles p on p.id=p_member and p.deactivated_at is null
  join public.profiles a on a.id=s.author_id and a.deactivated_at is null
  join public.profiles b on b.id=case when e.member_a=s.author_id then e.member_b else e.member_a end and b.deactivated_at is null
  where s.encounter_id=p_encounter and s.published_at is not null
$$;

create or replace function public.hellow_connection_activity(p_filter text default 'all',p_before timestamptz default null,
  p_before_id uuid default null,p_entry uuid default null)
returns setof jsonb language sql stable security definer set search_path='' as $$
  with page as materialized (
    select e.id,e.met_at,e.ended_at,
      e.ended_at is null and 2=(select count(*) from public.hellow_social_members live
        where live.room_id=e.room_id and live.member_id in(e.member_a,e.member_b)
          and live.seen_at>now()-interval '45 seconds') as live,s.topic,s.author_id,s.private_identity,s.peer_identity_allowed,
      a.id a_id,a.display_name a_name,a.avatar_url a_photo,b.id b_id,b.display_name b_name,b.avatar_url b_photo,
      auth.uid() in(e.member_a,e.member_b) own,
      case when p_filter='nearby' then 'Nearby' when p_filter='connections' then 'Connections'
        when auth.uid() in(e.member_a,e.member_b) then 'My Activity'
        when 'nearby'=any(scopes.value) then 'Nearby'
        when 'connections'=any(scopes.value) then 'Connections' else 'Public' end category
    from public.hellow_collected_encounters e
    join public.profiles a on a.id=e.member_a and a.deactivated_at is null
    join public.profiles b on b.id=e.member_b and b.deactivated_at is null
    left join public.hellow_activity_publications s on s.encounter_id=e.id and s.published_at is not null
    cross join lateral (select case when s.encounter_id is not null then public.hellow_activity_scope(auth.uid(),e.id) end as value) scopes
    where exists(select from public.profiles me where me.id=auth.uid() and me.deactivated_at is null)
      and (p_entry is null or p_entry=e.id)
      and (p_before is null or (e.met_at,e.id)<(p_before,p_before_id))
      and (p_filter='all' and (auth.uid() in(e.member_a,e.member_b) or cardinality(scopes.value)>0)
        or p_filter='mine' and (auth.uid() in(e.member_a,e.member_b)
          or (not s.automatic and cardinality(scopes.value)>0))
        or p_filter in('nearby','connections') and p_filter=any(scopes.value))
    order by e.met_at desc,e.id desc limit 10
  )
  select jsonb_build_object('id',p.id,'date',p.met_at,'own',p.own,'category',p.category,'ended',p.ended_at is not null,'live',p.live,
    'published',p.author_id is not null,'topic',p.topic,
    'author',case when p.own then null
      when p.author_id=p.a_id then jsonb_build_object('name',p.a_name,'photo',p.a_photo)
      else jsonb_build_object('name',p.b_name,'photo',p.b_photo) end,
    'peer',case
      when not p.own and (p.private_identity or not p.peer_identity_allowed) then null
      when p.own and p.a_id=auth.uid() or not p.own and p.author_id=p.a_id
        then jsonb_build_object('name',p.b_name,'photo',p.b_photo)
      else jsonb_build_object('name',p.a_name,'photo',p.a_photo) end,
    'likes',(select count(*) from public.hellow_activity_likes l where l.encounter_id=p.id),
    'liked',exists(select from public.hellow_activity_likes l where l.encounter_id=p.id and l.member_id=auth.uid()))
  from page p order by p.met_at desc,p.id desc
$$;

revoke execute on function public.hellow_activity_draft(uuid,text,boolean,text,boolean),
  public.hellow_propose_icebreaker_activity(uuid,uuid[],boolean) from authenticated;

commit;
