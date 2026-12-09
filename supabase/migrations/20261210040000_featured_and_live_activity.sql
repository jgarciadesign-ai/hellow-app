begin;

create or replace function public.hellow_auto_feature_icebreaker()
returns trigger language plpgsql security definer set search_path='' as $$
declare owner_id uuid:=case when tg_op='DELETE' then old.user_id else new.user_id end;
begin
  perform pg_advisory_xact_lock(hashtextextended(owner_id::text,918));
  insert into public.hellow_featured_icebreakers(user_id,title,prompt,card_id)
  select owner_id,left(c.title,80),left(c.prompt,280),c.id
  from public.icebreaker_cards c
  where c.user_id=owner_id and c.is_custom and c.is_active
  order by c.created_at desc,c.id desc limit 1
  on conflict(user_id) do nothing;
  return null;
end $$;

alter table public.hellow_collected_encounters add column suggested_icebreaker_ids uuid[] not null default '{}';
create function public.hellow_capture_suggested_icebreakers()
returns trigger language plpgsql security definer set search_path='' as $$
begin
  select coalesce(array_agg(c.id order by c.user_id),'{}'::uuid[]) into new.suggested_icebreaker_ids
  from public.hellow_featured_icebreakers f
  join public.icebreaker_cards c on c.id=f.card_id and c.user_id=f.user_id and c.is_active and c.is_custom
  where f.user_id in(new.member_a,new.member_b);
  return new;
end $$;
revoke all on function public.hellow_capture_suggested_icebreakers() from public,anon,authenticated;
create trigger hellow_encounter_suggested_icebreakers before insert on public.hellow_collected_encounters
for each row execute function public.hellow_capture_suggested_icebreakers();

create or replace function public.hellow_encounter_icebreakers(p_encounter uuid)
returns jsonb language sql stable security definer set search_path='' as $$
  select jsonb_build_object('saved',coalesce(n.icebreakers,'[]'::jsonb),
    'suggested',to_jsonb(e.suggested_icebreaker_ids),
    'cards',coalesce((select jsonb_agg(jsonb_build_object('id',c.id,'title',c.title,'mine',c.user_id=p.id,'media',c.media_payload) order by c.created_at desc,c.id)
      from public.icebreaker_cards c
      where c.user_id in(e.member_a,e.member_b) and c.is_active and c.is_custom
        and (c.user_id=p.id or c.conversation_visible or c.id=any(e.suggested_icebreaker_ids) or exists(
          select 1 from public.hellow_featured_icebreakers f where f.user_id=c.user_id and f.card_id=c.id))
    ),'[]'::jsonb))
  from public.hellow_collected_encounters e
  join public.profiles p on p.id=auth.uid() and p.deactivated_at is null
  left join public.hellow_conversation_notes n on n.encounter_id=e.id and n.member_id=p.id
  where e.id=p_encounter and e.ended_at is not null and p.id in(e.member_a,e.member_b)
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
        when 'nearby'=any(scopes.value) then 'Nearby' else 'Connections' end category
    from public.hellow_collected_encounters e
    join public.profiles a on a.id=e.member_a and a.deactivated_at is null
    join public.profiles b on b.id=e.member_b and b.deactivated_at is null
    left join public.hellow_activity_publications s on s.encounter_id=e.id and s.published_at is not null
    cross join lateral (select case when s.encounter_id is not null then public.hellow_activity_scope(auth.uid(),e.id) end as value) scopes
    where exists(select from public.profiles me where me.id=auth.uid() and me.deactivated_at is null)
      and (p_entry is null or p_entry=e.id)
      and (p_before is null or (e.met_at,e.id)<(p_before,p_before_id))
      and (p_filter in('all','mine') and (auth.uid() in(e.member_a,e.member_b) or cardinality(scopes.value)>0)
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

commit;
