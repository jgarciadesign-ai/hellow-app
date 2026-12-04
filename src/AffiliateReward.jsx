import React, { useEffect, useState } from 'react';
import { ShoppingBag } from 'lucide-react';

export function useAffiliateRewards(client, enabled, nearby) {
  const [drops, setDrops] = useState([]);
  const [wallet, setWallet] = useState([]);

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    client.rpc('hellow_list_affiliate_wallet').then(({ data }) => {
      if (active && data) setWallet(data);
    });
    return () => { active = false; };
  }, [client, enabled]);

  useEffect(() => {
    if (!enabled || !nearby) return;
    let active = true;
    function refresh() {
      client.rpc('hellow_list_affiliate_drops').then(({ data }) => {
        if (active && data) setDrops(data);
      });
    }
    refresh();
    const timer = setInterval(refresh, 6000);
    return () => { active = false; clearInterval(timer); };
  }, [client, enabled, nearby]);

  async function claim(id) {
    const { data: offer, error } = await client.rpc('hellow_claim_affiliate_drop', { p_drop: id });
    if (error) throw new Error(error.code === '22023' ? error.message : 'Could not unlock the offer. Try again.');
    const { data } = await client.rpc('hellow_list_affiliate_wallet');
    if (data) setWallet(data);
    setDrops(previous => previous.filter(drop => drop.id !== id));
    return offer;
  }

  return { drops, wallet, claim };
}

export function AffiliateOfferCard({ offer }) {
  return (
    <article className="apple-glass-strong space-y-2 rounded-[26px] p-4">
      <div className="flex items-center gap-2">
        <ShoppingBag className="size-4 text-[var(--accent-secondary)]" aria-hidden="true" />
        <h4 className="font-editorial text-lg">{offer.merchant}</h4>
      </div>
      <p className="text-sm">{offer.title}</p>
      {offer.redeemable ? <>
        {offer.code && <p className="text-xs">Promo code <strong className="select-all">{offer.code}</strong></p>}
        <a className="theme-cta-btn inline-block rounded-full px-4 py-2 text-xs font-semibold"
          href={offer.redemption_url} target="_blank" rel="noopener noreferrer sponsored">Shop offer</a>
        <p className="text-[11px] text-white/70">HELLOW may earn a commission if you make a purchase.</p>
      </> : <p className="text-xs text-white/70">Offer unavailable</p>}
    </article>
  );
}
