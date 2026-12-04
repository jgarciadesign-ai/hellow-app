import React, { useCallback, useEffect, useState } from 'react';

export function useAffiliateRewards(client, nearby) {
  const [drops, setDrops] = useState([]);
  const [wallet, setWallet] = useState([]);

  const refresh = useCallback(async () => {
    if (!nearby) return;
    const { data, error } = await client.rpc('hellow_list_affiliate_drops');
    setDrops(error ? [] : data || []);
  }, [client, nearby]);

  const refreshWallet = useCallback(async () => {
    const { data } = await client.rpc('hellow_list_affiliate_wallet');
    if (data) setWallet(data);
    return data;
  }, [client]);

  useEffect(() => {
    void refreshWallet();
    const timer = setInterval(refreshWallet, 30000);
    return () => clearInterval(timer);
  }, [refreshWallet]);

  useEffect(() => {
    if (!nearby) {
      setDrops([]);
      return;
    }
    void refresh();
    const timer = setInterval(refresh, 6000);
    return () => clearInterval(timer);
  }, [nearby, refresh]);

  async function claim(id) {
    const { data: offer, error } = await client.rpc('hellow_claim_affiliate_drop', { p_drop: id });
    if (error) throw new Error(error.code === '22023' ? error.message : 'Could not unlock the Signal. Try again.');
    const data = await refreshWallet();
    setDrops(previous => previous.filter(drop => drop.id !== id));
    return data?.find(item => item.id === offer) || null;
  }

  return { drops, wallet, claim, refresh };
}

export function SignalRedemption({ offer }) {
  const [copied, setCopied] = useState(false);
  const expired = offer.expires_at && Date.parse(offer.expires_at) <= Date.now();
  return (
    <div className="wood-glass-pill-inner space-y-2 rounded-2xl p-2.5 text-xs">
      {offer.description && offer.description !== offer.title && <p className="whitespace-pre-wrap">{offer.description}</p>}
      {offer.terms && <p className="whitespace-pre-wrap text-white/75">{offer.terms}</p>}
      {offer.minimum_order?.value != null && <p>Minimum purchase {offer.minimum_order.value} {offer.minimum_order.currency}</p>}
      {offer.expires_at && <p>Expires {new Date(offer.expires_at).toLocaleString()}</p>}
      {offer.test_mode ? <p>Feedico test offer. Online redemption is unavailable.</p>
        : expired || !offer.redeemable ? <p>{expired ? 'Expired' : 'Offer unavailable'}</p>
        : <>
            {offer.code && <div className="flex flex-wrap items-center justify-between gap-2">
              <p>Promo code <strong className="select-all text-[var(--accent-secondary)]">{offer.code}</strong></p>
              <button type="button" className="wood-glass-pill rounded-full px-3 py-1"
                onClick={() => navigator.clipboard?.writeText(offer.code).then(() => setCopied(true)).catch(() => {})}>
                {copied ? 'Copied' : 'Copy code'}
              </button>
            </div>}
            <a className="theme-cta-btn inline-block rounded-full px-3.5 py-1.5 text-[11px] font-bold"
              href={offer.redemption_url} target="_blank" rel="noopener noreferrer sponsored">Redeem online</a>
            <p className="text-[11px] text-white/70">HELLOW may earn a commission from a qualifying purchase.</p>
          </>}
    </div>
  );
}
