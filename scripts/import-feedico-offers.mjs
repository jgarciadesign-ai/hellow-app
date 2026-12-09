// Run from a secure scheduler or administrator environment.
const { FEEDICO_PARTNER_TOKEN, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = process.env;
if (!FEEDICO_PARTNER_TOKEN || !SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  throw new Error('Set FEEDICO_PARTNER_TOKEN, SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY securely.');
}
const supabase = new URL(SUPABASE_URL);
if (supabase.protocol !== 'https:' || !supabase.hostname.endsWith('.supabase.co') || supabase.username || supabase.password) {
  throw new Error('Use the HTTPS Supabase project URL.');
}
const allowTest = process.env.HELLOW_ALLOW_FEEDICO_TEST === 'true';
if (allowTest && supabase.hostname !== 'xenaxdvemlkdjkzallua.supabase.co') {
  throw new Error('Feedico test imports may only target HELLOW Development.');
}
const endpoint = new URL('/rest/v1/hellow_affiliate_offers?on_conflict=provider,external_id', supabase);
const headers = {
  apikey: SUPABASE_SERVICE_ROLE_KEY, Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
  'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal'
};

const checkedAt = new Date().toISOString();
const limit = 10;
const offers = new Map();
for (let page = 1; page <= limit; page++) {
  const response = await fetch('https://partner.feedico.io/api/catalog/coupons', {
    method: 'POST', headers: { Authorization: `Bearer ${FEEDICO_PARTNER_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ countries: ['US'], includeWorldwide: false, pageSize: 200, page }),
    redirect: 'error'
  });
  if (!response.ok) throw new Error(`Feedico catalogue request failed (${response.status}).`);
  const { coupons, meta, testMode: reportedMode } = await response.json();
  const testMode = reportedMode === true || allowTest;
  if (!Array.isArray(coupons)) throw new Error('Unexpected Feedico catalogue response.');
  if (reportedMode !== false && !allowTest) {
    throw new Error('Feedico is in test mode. Enable test imports only for the development project.');
  }
  for (const coupon of coupons) {
    if (!Array.isArray(coupon.countries) || !coupon.countries.includes('US')) continue;
    if ([coupon.discount?.currency, coupon.minOrder?.currency].some(currency => currency && currency !== 'USD')) continue;
    if (coupon.id == null || typeof coupon.title !== 'string' || !coupon.title.trim() ||
        typeof coupon.merchantName !== 'string' || !coupon.merchantName.trim()) continue;
    // Feedico declares amount, percent and free_shipping. Free-product and BOGO eligibility
    // requires an unambiguous merchant-authored phrase, and percentage offers always lose.
    const text = [coupon.title, coupon.description, coupon.terms].filter(Boolean).join(' ');
    const amount = coupon.discount?.kind === 'amount' && coupon.discount.value > 0
      && (!coupon.discount.currency || coupon.discount.currency === 'USD');
    const noCode = !coupon.code?.trim();
    const freeProduct = /\b(?:buy\s+one\s+get\s+one\s+free|buy\s+1\s+get\s+1\s+free|bogo|free\s+(?:product|gift|item)\b)/i.test(coupon.title);
    if (coupon.discount?.kind === 'percent' || /\d\s*%/.test(text) || !(amount || noCode || freeProduct)) continue;
    if (coupon.startsAt && !(Date.parse(coupon.startsAt) <= Date.now())) continue;
    if (coupon.endsAt && !(Date.parse(coupon.endsAt) > Date.now())) continue;
    let url;
    try { url = new URL(coupon.goUrl); } catch { continue; }
    if (url.origin !== 'https://feedico.io' || !/^\/go\/[^/]+$/.test(url.pathname) ||
        url.username || url.password || !url.searchParams.get('p')) continue;
    const cashback = coupon.cashbackAllowed ?? coupon.commission?.policies?.cashback;
    offers.set(String(coupon.id), {
      provider: 'feedico', external_id: testMode ? `test:${coupon.id}` : String(coupon.id), merchant: coupon.merchantName, title: coupon.title,
      code: noCode ? null : coupon.code, redemption_url: coupon.goUrl, starts_at: coupon.startsAt || null,
      expires_at: coupon.endsAt || null, terms: coupon.terms || null, description: coupon.description || null,
      minimum_order: coupon.minOrder || null, cashback_allowed:
        cashback === 'yes' || cashback === 'allowed' ? true : cashback === 'no' || cashback === 'forbidden' ? false : null,
      test_mode: testMode === true, catalogue_available: true, checked_at: checkedAt
    });
  }
  if (!meta?.hasMore || !coupons.length) break;
}
const ordered = [...offers.values()].sort((first, second) => Number(Boolean(first.code)) - Number(Boolean(second.code)));
for (let offset = 0; offset < ordered.length; offset += 200) {
  const response = await fetch(endpoint, {
    method: 'POST', headers, body: JSON.stringify(ordered.slice(offset, offset + 200)), redirect: 'error'
  });
  if (!response.ok) throw new Error(`Supabase staging failed (${response.status}).`);
}
console.log(`Synchronized ${ordered.length} eligible Feedico offers from up to ${limit} catalogue pages.`);
const generated = await fetch(new URL('/rest/v1/rpc/hellow_refresh_event_signals', supabase), {
  method: 'POST', headers, body: '{}', redirect: 'error'
});
if (!generated.ok) throw new Error(`Event Signal refresh failed (${generated.status}).`);
