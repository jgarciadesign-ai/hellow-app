begin;

create table public.hellow_collected_encounters (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null,
  member_a uuid not null references public.profiles on delete cascade,
  member_b uuid not null references public.profiles on delete cascade,
  met_at timestamptz not null,
  ended_at timestamptz,
  check(member_a<member_b),
  unique(room_id,member_a,member_b)
);
create index hellow_encounter_a on public.hellow_collected_encounters(member_a,met_at desc);
create index hellow_encounter_b on public.hellow_collected_encounters(member_b,met_at desc);

create table public.hellow_conversation_notes (
  encounter_id uuid not null references public.hellow_collected_encounters on delete cascade,
  member_id uuid not null references public.profiles on delete cascade,
  topic text not null check(char_length(topic)<=160),
  primary key(encounter_id,member_id)
);

alter table public.hellow_collected_encounters enable row level security;
alter table public.hellow_conversation_notes enable row level security;
revoke all on public.hellow_collected_encounters,public.hellow_conversation_notes from public,anon,authenticated;

create function public.hellow_capture_verified_encounter()
returns trigger language plpgsql security definer set search_path='' as $$
begin
  if tg_op='INSERT' then
    insert into public.hellow_collected_encounters(room_id,member_a,member_b,met_at)
    select new.room_id,least(new.member_id,m.member_id),greatest(new.member_id,m.member_id),
      greatest(new.joined_at,m.joined_at)
    from public.hellow_social_members m where m.room_id=new.room_id and m.member_id<>new.member_id
    on conflict do nothing;
    return new;
  end if;
  update public.hellow_collected_encounters set ended_at=now()
    where room_id=old.room_id and ended_at is null and old.member_id in (member_a,member_b);
  return old;
end $$;

create trigger hellow_record_verified_encounter after insert or delete on public.hellow_social_members
for each row execute function public.hellow_capture_verified_encounter();

create function public.hellow_my_conversations(p_before timestamptz default null,p_before_id uuid default null)
returns table(id uuid,met_at timestamptz,peer_id uuid,username text,name text,profession text,photo text,topic text,collected boolean)
language sql stable security definer set search_path='' as $$
  select e.id,e.met_at,p.id,p.username,p.display_name,p.profession,p.avatar_url,n.topic,n.encounter_id is not null
  from public.hellow_collected_encounters e
  join public.profiles p on p.id=case when e.member_a=auth.uid() then e.member_b else e.member_a end
    and p.deactivated_at is null
  join public.profiles viewer on viewer.id=auth.uid() and viewer.deactivated_at is null
  left join public.hellow_conversation_notes n on n.encounter_id=e.id and n.member_id=viewer.id
  where viewer.id in(e.member_a,e.member_b) and e.ended_at is not null
    and (p_before is null or (e.met_at,e.id)<(p_before,p_before_id))
  order by e.met_at desc,e.id desc limit 30
$$;

create function public.hellow_collect_conversation(p_encounter uuid,p_topic text default '')
returns void language plpgsql security definer set search_path='' as $$
declare member uuid:=auth.uid();
begin
  if not exists(select 1 from public.hellow_collected_encounters e
    join public.profiles p on p.id=member and p.deactivated_at is null
    where e.id=p_encounter and e.ended_at is not null and member in(e.member_a,e.member_b)) then
    raise exception 'A completed in-person conversation is required.' using errcode='42501';
  end if;
  insert into public.hellow_conversation_notes(encounter_id,member_id,topic)
    values(p_encounter,member,btrim(coalesce(p_topic,'')))
  on conflict(encounter_id,member_id) do update set topic=excluded.topic;
end $$;

revoke all on function public.hellow_capture_verified_encounter(),public.hellow_my_conversations(timestamptz,uuid),public.hellow_collect_conversation(uuid,text) from public,anon;
grant execute on function public.hellow_my_conversations(timestamptz,uuid),public.hellow_collect_conversation(uuid,text) to authenticated;
commit;
