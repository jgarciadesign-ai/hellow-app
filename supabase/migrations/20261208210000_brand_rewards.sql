begin;

create table public.hellow_reward_interests (
  member_id uuid primary key references auth.users on delete cascade,
  interests text[] not null default '{}'
);
create table public.hellow_brand_reward_catalog (
  offer_id uuid primary key references public.hellow_affiliate_offers on delete cascade,
  category text not null,
  points_cost integer not null check (points_cost > 0),
  featured boolean not null default false
);
alter table public.hellow_reward_interests enable row level security;
alter table public.hellow_brand_reward_catalog enable row level security;
revoke all on public.hellow_reward_interests, public.hellow_brand_reward_catalog from public, anon, authenticated;
alter table public.hellow_affiliate_wallet add column brand_points_spent integer check (brand_points_spent > 0);

create function public.hellow_brand_interests(p_interests text[] default null)
returns text[] language plpgsql security definer set search_path='' as $$
declare result text[];
begin
  if not exists(select 1 from public.profiles p where p.id=auth.uid() and p.deactivated_at is null) then
    raise exception 'Sign in to manage reward interests.';
  end if;
  if p_interests is not null then
    if cardinality(p_interests)>18 or array_position(p_interests,null) is not null then
      raise exception 'Invalid reward interests.';
    end if;
    insert into public.hellow_reward_interests(member_id,interests) values(auth.uid(),p_interests)
    on conflict(member_id) do update set interests=excluded.interests;
  end if;
  select interests into result from public.hellow_reward_interests where member_id=auth.uid();
  return coalesce(result,'{}');
end $$;

create function public.hellow_list_brand_rewards()
returns table(id uuid,merchant text,title text,description text,terms text,expires_at timestamptz,
  minimum_order jsonb,category text,points_cost integer,featured boolean,test_mode boolean,points_balance integer)
language sql stable security definer set search_path='' as $$
  select o.id,o.merchant,o.title,o.description,o.terms,o.expires_at,o.minimum_order,c.category,c.points_cost,c.featured,o.test_mode,p.points
  from public.hellow_brand_reward_catalog c
  join public.hellow_affiliate_offers o on o.id=c.offer_id
  join public.profiles p on p.id=auth.uid() and p.deactivated_at is null
  where o.test_mode and public.hellow_feedico_offer_available(o)
    and not exists(select 1 from public.hellow_affiliate_drops d where d.offer_id=o.id and d.enabled)
    and not exists(select 1 from public.hellow_affiliate_wallet w where w.offer_id=o.id and w.member_id=p.id)
  order by c.featured desc,o.merchant,o.id
$$;

create function public.hellow_unlock_brand_reward(p_offer uuid)
returns integer language plpgsql security definer set search_path='' as $$
declare cost integer; balance integer; member uuid := auth.uid();
begin
  select p.points into balance from public.profiles p where p.id=member and p.deactivated_at is null for update;
  if not found then raise exception 'Sign in to unlock rewards.'; end if;
  if exists(select 1 from public.hellow_affiliate_wallet where member_id=member and offer_id=p_offer) then
    return balance;
  end if;
  select r.points_cost into cost from public.hellow_list_brand_rewards() r where r.id=p_offer;
  if not found then raise exception 'This reward is no longer available.'; end if;
  if balance<cost then raise exception 'You do not have enough points.'; end if;
  insert into public.hellow_affiliate_wallet(member_id,offer_id,brand_points_spent) values(member,p_offer,cost)
  on conflict do nothing;
  if not found then return balance; end if;
  update public.profiles set points=points-cost where id=member returning points into balance;
  return balance;
end $$;

revoke all on function public.hellow_brand_interests(text[]),public.hellow_list_brand_rewards(),public.hellow_unlock_brand_reward(uuid) from public,anon;
grant execute on function public.hellow_brand_interests(text[]),public.hellow_list_brand_rewards(),public.hellow_unlock_brand_reward(uuid) to authenticated;

commit;
