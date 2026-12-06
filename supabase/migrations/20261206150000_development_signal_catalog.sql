begin;

create or replace function public.hellow_feedico_offer_available(o public.hellow_affiliate_offers)
returns boolean language sql stable set search_path = '' as $$
  select o.enabled and o.catalogue_available and (
    (o.provider = 'feedico' and o.checked_at > now() - interval '24 hours')
    or (o.provider = 'hellow_development' and o.test_mode)
  )
    and (o.starts_at is null or o.starts_at <= now())
    and (o.expires_at is null or o.expires_at > now())
$$;

create or replace function public.hellow_list_affiliate_wallet()
returns table (id uuid, merchant text, title text, code text, redemption_url text, expires_at timestamptz,
  claimed_at timestamptz, redeemable boolean, description text, terms text, minimum_order jsonb, test_mode boolean)
language sql stable security definer set search_path = '' as $$
  select o.id, o.merchant, o.title,
    case when live.redeemable then o.code end, case when live.redeemable then o.redemption_url end,
    o.expires_at, w.claimed_at, live.redeemable, o.description, o.terms, o.minimum_order, o.test_mode
  from public.hellow_affiliate_wallet w
  join public.hellow_affiliate_offers o on o.id=w.offer_id and (o.provider='feedico' or (o.provider='hellow_development' and o.test_mode))
  join public.profiles p on p.id=w.member_id and p.deactivated_at is null
  cross join lateral (select public.hellow_feedico_offer_available(o) is true and not o.test_mode as redeemable) live
  where w.member_id=auth.uid() order by w.claimed_at desc
$$;

commit;
