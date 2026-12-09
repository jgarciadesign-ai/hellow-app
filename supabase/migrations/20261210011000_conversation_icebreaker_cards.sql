begin;
alter table public.icebreaker_cards add column conversation_visible boolean not null default false;
alter table public.hellow_conversation_notes add column icebreakers jsonb not null default '[]';
alter table public.hellow_activity_publications add column icebreakers jsonb not null default '[]';
alter table public.hellow_activity_publications drop constraint hellow_activity_publications_topic_check,
  add check (char_length(topic) between 1 and 420);

create function public.hellow_auto_feature_icebreaker()
returns trigger language plpgsql security definer set search_path='' as $$
declare owner_id uuid:=case when tg_op='DELETE' then old.user_id else new.user_id end;
begin
  perform pg_advisory_xact_lock(hashtextextended(owner_id::text,918));
  insert into public.hellow_featured_icebreakers(user_id,title,prompt,card_id)
  select owner_id,left(c.title,80),left(c.prompt,280),c.id from public.icebreaker_cards c
  where c.user_id=owner_id and c.is_custom and c.is_active and
    (select count(*) from public.icebreaker_cards a where a.user_id=owner_id and a.is_custom and a.is_active)=1
  on conflict(user_id) do nothing;
  return null;
end $$;
revoke all on function public.hellow_auto_feature_icebreaker() from public,anon,authenticated;
create trigger hellow_z_auto_feature after insert or delete or update of is_active on public.icebreaker_cards
for each row execute function public.hellow_auto_feature_icebreaker();

create function public.hellow_encounter_icebreakers(p_encounter uuid)
returns jsonb language sql stable security definer set search_path='' as $$
  select jsonb_build_object('saved',coalesce(n.icebreakers,'[]'::jsonb),
    'cards',coalesce((select jsonb_agg(jsonb_build_object('id',c.id,'title',c.title,'mine',c.user_id=p.id,'media',c.media_payload) order by c.created_at desc,c.id)
      from public.icebreaker_cards c
      where c.user_id in(e.member_a,e.member_b) and c.is_active and c.is_custom
        and (c.user_id=p.id or c.conversation_visible or exists(
          select 1 from public.hellow_featured_icebreakers f where f.user_id=c.user_id and f.card_id=c.id))
    ),'[]'::jsonb))
  from public.hellow_collected_encounters e
  join public.profiles p on p.id=auth.uid() and p.deactivated_at is null
  left join public.hellow_conversation_notes n on n.encounter_id=e.id and n.member_id=p.id
  where e.id=p_encounter and e.ended_at is not null and p.id in(e.member_a,e.member_b)
$$;

create function public.hellow_collect_icebreakers(p_encounter uuid,p_cards uuid[])
returns jsonb language plpgsql security definer set search_path='' as $$
declare available jsonb := public.hellow_encounter_icebreakers(p_encounter);
declare saved jsonb;
begin
  if available is null then raise exception 'A completed in-person conversation is required.' using errcode='42501'; end if;
  if coalesce(cardinality(p_cards),0) not between 1 and 5 then raise exception 'Choose one to five Icebreakers.'; end if;
  select jsonb_agg(jsonb_build_object('id',a.card->>'id','title',a.card->>'title') order by t.ordinality) into saved
  from unnest(p_cards) with ordinality t(id,ordinality)
  join jsonb_array_elements(available->'cards') a(card) on a.card->>'id'=t.id::text;
  if jsonb_array_length(coalesce(saved,'[]'))<>cardinality(p_cards) or
    (select count(distinct x) from unnest(p_cards) t(x))<>cardinality(p_cards)
  then raise exception 'Choose available Icebreakers only.'; end if;
  insert into public.hellow_conversation_notes(encounter_id,member_id,topic,icebreakers)
  values(p_encounter,auth.uid(),'',saved)
  on conflict(encounter_id,member_id) do update set icebreakers=excluded.icebreakers;
  return saved;
end $$;

create or replace function public.hellow_activity_draft(p_encounter uuid,p_topic text default null,p_private boolean default true,
 p_action text default 'read',p_expected_private boolean default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare member uuid:=auth.uid(); draft public.hellow_activity_publications;
begin
  perform 1 from public.hellow_collected_encounters e join public.profiles p on p.id=member
    where e.id=p_encounter and e.ended_at is not null and member in(e.member_a,e.member_b)
      and p.deactivated_at is null for update of e;
  if not found then raise exception 'A completed in-person encounter is required.' using errcode='42501'; end if;

  if p_action='propose' then
    if not exists(select 1 from public.hellow_conversation_notes n where n.encounter_id=p_encounter and n.member_id=member) then
      raise exception 'Collect your conversation before proposing a shared topic.';
    end if;
    insert into public.hellow_activity_publications(encounter_id,author_id,topic,private_identity)
      values(p_encounter,member,btrim(p_topic),p_private)
    on conflict(encounter_id) do update set topic=excluded.topic,private_identity=excluded.private_identity
      where hellow_activity_publications.author_id=member and hellow_activity_publications.published_at is null;
    if not found then raise exception 'This encounter already has a proposal or a publication.'; end if;
  elsif p_action='approve' then
    update public.hellow_activity_publications set peer_identity_allowed=not p_private,published_at=now()
    where encounter_id=p_encounter and author_id<>member and published_at is null and topic=p_topic
      and private_identity=p_expected_private;
    if not found then raise exception 'The proposal changed. Reopen it before approving.'; end if;
    insert into public.hellow_conversation_notes(encounter_id,member_id,topic,icebreakers)
    select encounter_id,member,'',icebreakers from public.hellow_activity_publications where encounter_id=p_encounter
    on conflict(encounter_id,member_id) do nothing;
  elsif p_action='withdraw' then
    delete from public.hellow_activity_publications where encounter_id=p_encounter;
  elsif p_action is distinct from 'read' then raise exception 'Invalid activity action.';
  end if;

  select * into draft from public.hellow_activity_publications where encounter_id=p_encounter;
  if not found then return null; end if;
  return jsonb_build_object('topic',draft.topic,'mine',draft.author_id=member,
    'authorPrivate',draft.private_identity,'private',draft.private_identity or not draft.peer_identity_allowed,
    'published',draft.published_at is not null);
end $$;

create or replace function public.hellow_activity_scope(p_member uuid,p_encounter uuid)
returns text[] language sql stable security definer set search_path='' as $$
  select array_remove(array[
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

create function public.hellow_propose_icebreaker_activity(p_encounter uuid,p_cards uuid[],p_private boolean)
returns jsonb language plpgsql security definer set search_path='' as $$
declare selected text[];
declare combined text;
declare draft jsonb;
begin
  select array_agg(a.card->>'title' order by t.ordinality) into selected
  from public.hellow_conversation_notes n cross join lateral jsonb_array_elements(n.icebreakers) a(card)
  join unnest(p_cards) with ordinality t(id,ordinality) on a.card->>'id'=t.id::text
  where n.encounter_id=p_encounter and n.member_id=auth.uid();
  if coalesce(cardinality(selected),0) not between 1 and 5 or cardinality(selected)<>cardinality(p_cards)
    or (select count(distinct x) from unnest(p_cards) t(x))<>cardinality(p_cards)
  then raise exception 'Choose one or more of your saved Icebreakers to share.'; end if;
  combined:=case cardinality(selected) when 1 then selected[1] when 2 then selected[1]||' and '||selected[2]
    else array_to_string(selected[1:cardinality(selected)-1],', ')||', and '||selected[cardinality(selected)] end;
  draft:=public.hellow_activity_draft(p_encounter,combined,p_private,'propose');
  update public.hellow_activity_publications set icebreakers=(
    select jsonb_agg(a.card order by t.ordinality)
    from public.hellow_conversation_notes n cross join lateral jsonb_array_elements(n.icebreakers) a(card)
    join unnest(p_cards) with ordinality t(id,ordinality) on a.card->>'id'=t.id::text
    where n.encounter_id=p_encounter and n.member_id=auth.uid()
  ) where encounter_id=p_encounter;
  return draft;
end $$;

revoke all on function public.hellow_encounter_icebreakers(uuid),public.hellow_collect_icebreakers(uuid,uuid[]),
  public.hellow_propose_icebreaker_activity(uuid,uuid[],boolean) from public,anon;
grant execute on function public.hellow_encounter_icebreakers(uuid),public.hellow_collect_icebreakers(uuid,uuid[]),
  public.hellow_propose_icebreaker_activity(uuid,uuid[],boolean) to authenticated;
commit;
