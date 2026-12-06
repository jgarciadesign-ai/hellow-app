-- Run only on the HELLOW development database. This seeds offers without
-- authorizing any physical coordinates. Use the existing verified roadside
-- generator or authorized event zones to publish collection points.
begin;
insert into public.hellow_affiliate_offers (
  provider, external_id, merchant, title, redemption_url, enabled,
  test_mode, catalogue_available, description
)
select 'hellow_development', 'fixture:' || key, 'HELLOW Test Catalog', title,
  '', true, true, true, 'Fictional development offer. No purchase or merchant redemption.'
from (values
  ('03', '$3 off'), ('05', '$5 off'), ('10', '$10 off'),
  ('15', '$15 off'), ('20', '$20 off'), ('free', 'Free product')
) as offers(key, title)
on conflict (provider, external_id) do nothing;
commit;
