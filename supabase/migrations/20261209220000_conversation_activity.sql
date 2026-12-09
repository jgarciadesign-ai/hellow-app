begin;

alter table public.hellow_collected_encounters add column discovery_area extensions.geography;
create function public.hellow_record_activity_area()
returns trigger language plpgsql security definer set search_path='' as $$
begin
  select public.hellow_coarse_discovery_point(l.coords)::extensions.geography into new.discovery_area
  from public.user_locations l where l.user_id=new.member_a and l.updated_at>now()-interval '55 seconds';
  return new;
end $$;
create trigger hellow_activity_area before insert on public.hellow_collected_encounters
for each row execute function public.hellow_record_activity_area();
revoke all on function public.hellow_record_activity_area() from public,anon,authenticated;

create table public.hellow_activity_publications (
  encounter_id uuid primary key references public.hellow_collected_encounters on delete cascade,
  author_id uuid not null references public.profiles on delete cascade,
  topic text not null check (char_length(topic) between 1 and 160),
  private_identity boolean not null,
  peer_identity_allowed boolean not null default false,
  published_at timestamptz
);
create index hellow_activity_recent on public.hellow_activity_publications(published_at desc,encounter_id desc) where published_at is not null;
create table public.hellow_activity_likes (
  encounter_id uuid references public.hellow_activity_publications on delete cascade,
  member_id uuid references public.profiles on delete cascade,
  primary key(encounter_id,member_id)
);
create table public.hellow_activity_comments (
  id uuid primary key default gen_random_uuid(),
  encounter_id uuid not null references public.hellow_activity_publications on delete cascade,
  member_id uuid not null references public.profiles on delete cascade,
  body text not null check(char_length(body) between 1 and 280),
  created_at timestamptz not null default now()
);
create index hellow_activity_comments_recent on public.hellow_activity_comments(encounter_id,created_at desc);
alter table public.hellow_activity_publications enable row level security;
alter table public.hellow_activity_likes enable row level security;
alter table public.hellow_activity_comments enable row level security;
revoke all on public.hellow_activity_publications,public.hellow_activity_likes,public.hellow_activity_comments from public,anon,authenticated;

create function public.hellow_activity_draft(p_encounter uuid,p_topic text default null,p_private boolean default true,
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

create function public.hellow_activity_scope(p_member uuid,p_encounter uuid)
returns text[] language sql stable security definer set search_path='' as $$
  select array_remove(array[
    case when exists(select 1 from public.hellow_conversation_notes n
      where n.encounter_id=e.id and n.member_id=p_member) then 'mine' end,
    case when exists(select 1 from public.user_locations loc where loc.user_id=p_member
      and loc.updated_at>now()-interval '55 seconds' and extensions.st_dwithin(loc.coords,e.discovery_area,
        coalesce(nullif(current_setting('hellow.activity_radius_meters',true),'')::double precision,20000))) then 'nearby' end,
    case when exists(select 1 from public.hellow_collected_encounters h
      where h.ended_at is not null and p_member in(h.member_a,h.member_b)
      and (s.author_id in(h.member_a,h.member_b)
        or (not s.private_identity and s.peer_identity_allowed and
          (case when e.member_a=s.author_id then e.member_b else e.member_a end) in(h.member_a,h.member_b))))
      then 'connections' end
  ],null)
  from public.hellow_activity_publications s
  join public.hellow_collected_encounters e on e.id=s.encounter_id
  join public.profiles p on p.id=p_member and p.deactivated_at is null
  join public.profiles a on a.id=s.author_id and a.deactivated_at is null
  join public.profiles b on b.id=case when e.member_a=s.author_id then e.member_b else e.member_a end and b.deactivated_at is null
  where s.encounter_id=p_encounter and s.published_at is not null
$$;

create function public.hellow_list_activity(p_filter text default 'all',p_before timestamptz default null,p_before_id uuid default null)
returns setof jsonb language sql stable security definer set search_path='' as $$
  with page as materialized (
    select s.*,a.display_name author_name,a.avatar_url author_photo,
      case when not s.private_identity and s.peer_identity_allowed then b.display_name end peer_name,
      case when not s.private_identity and s.peer_identity_allowed then b.avatar_url end peer_photo
    from public.hellow_activity_publications s
    join public.hellow_collected_encounters e on e.id=s.encounter_id
    join public.profiles a on a.id=s.author_id
    join public.profiles b on b.id=case when e.member_a=s.author_id then e.member_b else e.member_a end
    cross join lateral (select public.hellow_activity_scope(auth.uid(),s.encounter_id) scopes) scope
    where (p_filter='all' and cardinality(scope.scopes)>0 or p_filter=any(scope.scopes))
      and s.published_at is not null and (p_before is null or (s.published_at,s.encounter_id)<(p_before,p_before_id))
    order by s.published_at desc,s.encounter_id desc limit 10
  )
  select jsonb_build_object('id',s.encounter_id,'topic',s.topic,'date',s.published_at,
    'author',jsonb_build_object('name',s.author_name,'photo',s.author_photo),
    'peer',case when s.peer_name is not null then jsonb_build_object('name',s.peer_name,'photo',s.peer_photo) end,
    'likes',(select count(*) from public.hellow_activity_likes l where l.encounter_id=s.encounter_id),
    'liked',exists(select 1 from public.hellow_activity_likes l where l.encounter_id=s.encounter_id and l.member_id=auth.uid()))
  from page s order by s.published_at desc,s.encounter_id desc
$$;

create function public.hellow_activity_interact(p_entry uuid,p_action text,p_body text default null,p_comment uuid default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare member uuid:=auth.uid(); result jsonb;
begin
  if coalesce(cardinality(public.hellow_activity_scope(member,p_entry)),0)=0 then
    raise exception 'Activity is unavailable' using errcode='42501';
  end if;
  -- Hide the protected participant even when they interact with their own entry.
  if p_action<>'comments' and exists(
    select 1 from public.hellow_activity_publications s join public.hellow_collected_encounters e on e.id=s.encounter_id
    where s.encounter_id=p_entry and member in(e.member_a,e.member_b) and member<>s.author_id
      and (s.private_identity or not s.peer_identity_allowed)
  ) then raise exception 'Interactions are unavailable for your private entry.'; end if;

  if p_action='like' then
    insert into public.hellow_activity_likes values(p_entry,member) on conflict do nothing;
  elsif p_action='unlike' then
    delete from public.hellow_activity_likes where encounter_id=p_entry and member_id=member;
  elsif p_action='comment' then
    insert into public.hellow_activity_comments(encounter_id,member_id,body) values(p_entry,member,btrim(p_body));
  elsif p_action='delete_comment' then
    delete from public.hellow_activity_comments where id=p_comment and encounter_id=p_entry and member_id=member;
  elsif p_action is distinct from 'comments' then raise exception 'Invalid interaction.'; end if;

  select coalesce(jsonb_agg(to_jsonb(entry)),'[]'::jsonb) into result from (
    select c.id,c.body,c.created_at,p.display_name as author,c.member_id=member as mine
    from public.hellow_activity_comments c join public.profiles p on p.id=c.member_id and p.deactivated_at is null
    where c.encounter_id=p_entry order by c.created_at desc,c.id desc limit 40
  ) entry;
  return result;
end $$;

revoke all on function public.hellow_activity_scope(uuid,uuid),public.hellow_activity_draft(uuid,text,boolean,text,boolean),
 public.hellow_list_activity(text,timestamptz,uuid),public.hellow_activity_interact(uuid,text,text,uuid) from public,anon,authenticated;
grant execute on function public.hellow_activity_draft(uuid,text,boolean,text,boolean),
 public.hellow_list_activity(text,timestamptz,uuid),public.hellow_activity_interact(uuid,text,text,uuid) to authenticated;

commit;
