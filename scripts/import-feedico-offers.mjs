// Refresh explicitly approved offers. New rows are staged disabled until mapped.
const { FEEDICO_PARTNER_TOKEN, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = process.env;
const ids = new Set(process.argv.slice(2));
if (!FEEDICO_PARTNER_TOKEN || !SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY || !ids.size) {
  throw new Error('Set the Feedico Partner and Supabase credentials securely and supply approved coupon IDs.');
}
const supabase = new URL(SUPABASE_URL);
if (supabase.protocol !== 'https:' || !supabase.hostname.endsWith('.supabase.co')) {
  throw new Error('Use the HTTPS Supabase project URL.');
}

const offers = [];
for (let page = 1; page <= 20 && ids.size; page++) {
  const response = await fetch('https://partner.feedico.io/api/catalog/coupons', {
    method: 'POST',
    headers: { Authorization: `Bearer ${FEEDICO_PARTNER_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ countries: ['US'], pageSize: 200, page }),
    redirect: 'error'
  });
  if (!response.ok) throw new Error(`Feedico catalogue request failed (${response.status}).`);
  const { coupons, meta, testMode } = await response.json();
  if (testMode && process.env.HELLOW_ALLOW_FEEDICO_TEST !== 'true') throw new Error('Feedico is in test mode. Use the development project and explicitly enable test imports.');
  if (!Array.isArray(coupons)) throw new Error('Feedico returned an unexpected catalogue response.');
  for (const coupon of coupons) {
    const id = String(coupon.id);
    if (!ids.has(id) || !coupon.title?.trim() || !coupon.merchantName?.trim()) continue;
    let url;
    try { url = new URL(coupon.goUrl); } catch { continue; }
    if (url.origin !== 'https://feedico.io' || !/^\/go\/[^/]+$/.test(url.pathname) || url.username || url.password) continue;
    if (coupon.startsAt && !(Date.parse(coupon.startsAt) <= Date.now())) continue;
    if (coupon.endsAt && !(Date.parse(coupon.endsAt) > Date.now())) continue;
    offers.push({ provider: 'feedico', external_id: id, merchant: coupon.merchantName.trim().slice(0, 120),
      title: coupon.title.trim().slice(0, 240), code: coupon.code?.slice(0, 120) || null,
      redemption_url: url.href, expires_at: coupon.endsAt || null });
    ids.delete(id);
  }
  if (!meta?.hasMore || !coupons.length) break;
}
if (ids.size) throw new Error(`${ids.size} approved offer(s) were unavailable. No rows were written.`);
const endpoint = new URL('/rest/v1/hellow_affiliate_offers?on_conflict=provider,external_id', supabase);
const response = await fetch(endpoint, {
  method: 'POST',
  headers: { apikey: SUPABASE_SERVICE_ROLE_KEY, Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
    'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' },
  body: JSON.stringify(offers),
  redirect: 'error'
});
if (!response.ok) throw new Error(`Supabase staging failed (${response.status}).`);
console.log(`Staged or refreshed ${offers.length} approved Feedico offer(s).`);
