begin;

-- Encounters are created by the verified Handshake transaction and are the activity identity.
create function public.hellow_connection_activity(p_filter text default 'all',p_before timestamptz default null,
  p_before_id uuid default null,p_entry uuid default null)
returns setof jsonb language sql stable security definer set search_path='' as $$
  with page as materialized (
    select e.id,e.met_at,e.ended_at,s.topic,s.author_id,s.private_identity,s.peer_identity_allowed,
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
  select jsonb_build_object('id',p.id,'date',p.met_at,'own',p.own,'category',p.category,'ended',p.ended_at is not null,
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

create table public.hellow_connection_contact_preferences (
  member_id uuid primary key references public.profiles(id) on delete cascade,
  fields text[] not null default '{}' check (fields <@ array['email','phone','business','website','address'])
);
alter table public.hellow_connection_contact_preferences enable row level security;
revoke all on public.hellow_connection_contact_preferences from public,anon,authenticated;

create function public.hellow_contact_sharing(p_field text default null,p_enabled boolean default null)
returns text[] language plpgsql security definer set search_path='' as $$
declare member uuid:=auth.uid();
begin
  if not exists(select from public.profiles where id=member and deactivated_at is null)
  then raise exception 'An active profile is required.' using errcode='42501'; end if;
  if p_field is not null then
    if p_enabled is null or p_field not in ('email','phone','business','website','address')
    then raise exception 'Choose a supported contact field.' using errcode='22023'; end if;
    insert into public.hellow_connection_contact_preferences(member_id,fields)
      values(member,case when p_enabled then array[p_field] else '{}'::text[] end)
    on conflict(member_id) do update set fields=case when p_enabled then
      array_append(array_remove(hellow_connection_contact_preferences.fields,p_field),p_field)
      else array_remove(hellow_connection_contact_preferences.fields,p_field) end;
  end if;
  return coalesce((select fields from public.hellow_connection_contact_preferences where member_id=member),'{}');
end $$;

create function public.hellow_shared_connection_contact(p_peer uuid)
returns jsonb language sql stable security definer set search_path='' as $$
  select coalesce(jsonb_object_agg(field,value),'{}'::jsonb)
  from public.hellow_connections c
  join public.profiles viewer on viewer.id=auth.uid() and viewer.deactivated_at is null
  join public.profiles peer on peer.id=p_peer and peer.deactivated_at is null
  join public.hellow_connection_contact_preferences prefs on prefs.member_id=peer.id
  join public.profile_details d on d.user_id=peer.id
  cross join lateral (values ('email',d.contact_email),('phone',d.contact_phone),('business',d.business_name),
    ('website',d.business_website),('address',d.business_address)) t(field,value)
  where c.verified_at is not null
    and least(c.requester_id,c.recipient_id)=least(viewer.id,peer.id)
    and greatest(c.requester_id,c.recipient_id)=greatest(viewer.id,peer.id)
    and t.field=any(prefs.fields) and nullif(btrim(t.value),'') is not null
$$;

create function public.hellow_connection_directory()
returns setof jsonb language sql stable security definer set search_path='' as $$
  select to_jsonb(c)||jsonb_build_object('contact_available',public.hellow_shared_connection_contact(c.peer_id)<>'{}'::jsonb)
  from public.hellow_verified_connections() c
$$;
revoke all on function public.hellow_connection_activity(text,timestamptz,uuid,uuid),public.hellow_contact_sharing(text,boolean),
 public.hellow_shared_connection_contact(uuid),public.hellow_connection_directory() from public,anon;
grant execute on function public.hellow_connection_activity(text,timestamptz,uuid,uuid),public.hellow_contact_sharing(text,boolean),
 public.hellow_shared_connection_contact(uuid),public.hellow_connection_directory() to authenticated;
commit;
