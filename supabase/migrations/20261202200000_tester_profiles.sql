begin;

create table public.profile_details (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  contact_email text check (length(contact_email) <= 254),
  contact_phone text check (length(contact_phone) <= 40),
  business_name text check (length(business_name) <= 100),
  business_website text check (length(business_website) <= 300 and business_website ~* '^https?://[^[:space:]]+$'),
  business_address text check (length(business_address) <= 240)
);

revoke update (avatar_url) on public.profiles from authenticated;

alter table public.profile_details enable row level security;
revoke all on public.profile_details from public, anon, authenticated;
grant select on public.profile_details to authenticated;
create policy "Read own profile details" on public.profile_details
  for select to authenticated using ((select auth.uid()) = user_id);

create function public.save_hellow_profile(
  p_username text, p_name text, p_title text, p_contact_email text,
  p_contact_phone text, p_business_name text, p_business_website text,
  p_business_address text, p_avatar text
) returns void
language plpgsql security definer set search_path = '' as $$
declare member_id uuid := auth.uid();
begin
  if member_id is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  if p_username is null or p_username !~ '^[a-z0-9_]{3,24}$' or left(p_username, 7) = 'member_' then
    raise exception 'Choose a username with 3–24 letters, numbers or underscores' using errcode = '22023';
  end if;
  if p_name is null or length(btrim(p_name)) not between 1 and 80 then
    raise exception 'Enter your preferred name' using errcode = '22023';
  end if;
  if length(p_title) > 80 or cardinality(regexp_split_to_array(btrim(p_title), '[[:space:]]+')) > 5 then
    raise exception 'Your professional title can have up to five words' using errcode = '22023';
  end if;
  if p_avatar is not null and (length(p_avatar) > 220000 or p_avatar !~ '^data:image/jpeg;base64,[A-Za-z0-9+/]+={0,2}$') then
    raise exception 'Invalid profile photo' using errcode = '22023';
  end if;

  update public.profiles
  set username = p_username, display_name = btrim(p_name), profession = nullif(btrim(p_title), ''),
    avatar_url = p_avatar, updated_at = now()
  where id = member_id;

  insert into public.profile_details (user_id, contact_email, contact_phone, business_name, business_website, business_address)
  values (member_id, p_contact_email, p_contact_phone, p_business_name, p_business_website, p_business_address)
  on conflict (user_id) do update
  set contact_email = excluded.contact_email, contact_phone = excluded.contact_phone,
    business_name = excluded.business_name, business_website = excluded.business_website,
    business_address = excluded.business_address;
end;
$$;
revoke all on function public.save_hellow_profile(text,text,text,text,text,text,text,text,text) from public, anon;
grant execute on function public.save_hellow_profile(text,text,text,text,text,text,text,text,text) to authenticated;

create table public.hellow_connections (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references public.profiles(id) on delete cascade,
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  accepted_at timestamptz,
  check (requester_id <> recipient_id)
);
create unique index hellow_connection_pair on public.hellow_connections
  (least(requester_id, recipient_id), greatest(requester_id, recipient_id));
create index hellow_connections_requester on public.hellow_connections (requester_id);
create index hellow_connections_recipient on public.hellow_connections (recipient_id);
alter table public.hellow_connections enable row level security;
revoke all on public.hellow_connections from public, anon, authenticated;

create function public.request_hellow_connection(p_username text) returns void
language plpgsql security definer set search_path = '' as $$
declare member_id uuid := auth.uid();
declare target_id uuid;
begin
  if member_id is null or not exists (select from public.profile_details where user_id = member_id) then
    raise exception 'Finish your profile first' using errcode = '42501';
  end if;
  select p.id into target_id from public.profiles p
  join public.profile_details d on d.user_id = p.id where p.username = p_username;
  if target_id is null or target_id = member_id then
    raise exception 'No other HELLOW member has that username' using errcode = '22023';
  end if;
  insert into public.hellow_connections (requester_id, recipient_id)
  values (member_id, target_id) on conflict do nothing;
end;
$$;

create function public.list_hellow_connections()
returns table (id uuid, username text, preferred_name text, incoming boolean, accepted boolean)
language sql stable security definer set search_path = '' as $$
  select c.id, p.username, p.display_name, c.recipient_id = auth.uid(), c.accepted_at is not null
  from public.hellow_connections c
  join public.profiles p on p.id = case when c.requester_id = auth.uid() then c.recipient_id else c.requester_id end
  where auth.uid() in (c.requester_id, c.recipient_id)
  order by c.created_at desc;
$$;

create function public.respond_hellow_connection(p_id uuid, p_accept boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare updated public.hellow_connections;
begin
  if p_accept is true then
    update public.hellow_connections set accepted_at = now()
    where id = p_id and recipient_id = auth.uid() and accepted_at is null returning * into updated;
    if not found then raise exception 'Connection request is no longer pending' using errcode = '22023'; end if;
    -- Lock both profile rows in a consistent order to avoid deadlocks on simultaneous accepts.
    perform p.id from public.profiles p
    where p.id in (updated.requester_id, updated.recipient_id) order by p.id for update;
    update public.profiles set connections_count = connections_count + 1
    where id in (updated.requester_id, updated.recipient_id);
  else
    delete from public.hellow_connections where id = p_id and recipient_id = auth.uid() and accepted_at is null;
    if not found then raise exception 'Connection request is no longer pending' using errcode = '22023'; end if;
  end if;
end;
$$;
revoke all on function public.request_hellow_connection(text), public.list_hellow_connections(), public.respond_hellow_connection(uuid,boolean) from public, anon;
grant execute on function public.request_hellow_connection(text), public.list_hellow_connections(), public.respond_hellow_connection(uuid,boolean) to authenticated;

-- Username login resolves identifiers only inside the server-side auth function.
create function public.hellow_login_email(p_username text) returns text
language sql stable security definer set search_path = '' as $$
  select u.email from auth.users u join public.profiles p on p.id = u.id
  join public.profile_details d on d.user_id = p.id
  where p.username = p_username;
$$;
revoke all on function public.hellow_login_email(text) from public, anon, authenticated;
grant execute on function public.hellow_login_email(text) to service_role;

create table public.hellow_login_attempts (
  username text primary key,
  window_started timestamptz not null,
  attempts integer not null
);
alter table public.hellow_login_attempts enable row level security;
revoke all on public.hellow_login_attempts from public, anon, authenticated;

create function public.hellow_allow_username_attempt(p_username text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare used integer;
begin
  delete from public.hellow_login_attempts
  where window_started < now() - interval '10 minutes';

  insert into public.hellow_login_attempts (username, window_started, attempts)
  values (p_username, now(), 1)
  on conflict (username) do update
  set attempts = least(public.hellow_login_attempts.attempts + 1, 9)
  returning attempts into used;
  return used <= 8;
end;
$$;
revoke all on function public.hellow_allow_username_attempt(text) from public, anon, authenticated;
grant execute on function public.hellow_allow_username_attempt(text) to service_role;

commit;
