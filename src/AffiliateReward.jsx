import React, { useCallback, useEffect, useState } from 'react';

export function useAffiliateRewards(client, nearby, publishedPosition, signalSearch) {
  const [drops, setDrops] = useState([]);
  const [wallet, setWallet] = useState([]);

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
    if (!nearby || !publishedPosition) {
      setDrops([]);
      return;
    }
    const controller = new AbortController();
    let pending = false;
    async function refresh() {
      if (pending || document.hidden || controller.signal.aborted) return;
      pending = true;
      try {
        const { data, error } = await client.rpc('hellow_list_affiliate_drops').abortSignal(controller.signal);
        if (!controller.signal.aborted && !error) setDrops(data || []);
      } finally {
        pending = false;
      }
    }
    void refresh();
    const timer = setInterval(refresh, 6000);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      clearInterval(timer);
      controller.abort();
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [client, nearby, publishedPosition, signalSearch]);

  async function claim(id) {
    const { data: offer, error } = await client.rpc('hellow_claim_affiliate_drop', { p_drop: id });
    if (error) throw new Error(error.code === '22023' ? error.message : 'Could not unlock the Signal. Try again.');
    const data = await refreshWallet();
    setDrops(previous => previous.filter(drop => drop.id !== id));
    return data?.find(item => item.id === offer) || null;
  }

  return { drops, wallet, claim, refreshWallet };
}

export function SignalRedemption({ offer }) {
  const [copied, setCopied] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const expired = offer.expires_at && Date.parse(offer.expires_at) <= Date.now();
  return (
    <div className="wood-glass-pill-inner space-y-2 rounded-2xl p-2.5 text-xs">
      {offer.description && offer.description !== offer.title && <p className="whitespace-pre-wrap">{offer.description}</p>}
      {offer.terms && <p className="whitespace-pre-wrap text-white/75">{offer.terms}</p>}
      {offer.minimum_order?.value != null && <p>Minimum purchase {offer.minimum_order.value} {offer.minimum_order.currency}</p>}
      {offer.expires_at && <p>Expires {new Date(offer.expires_at).toLocaleString()}</p>}
      {offer.test_mode ? <>
        <p>Test Signal · No purchase or merchant redemption.</p>
        <button type="button" className="wood-glass-pill rounded-full px-3 py-1"
          aria-expanded={previewOpen} onClick={() => setPreviewOpen(open => !open)}>
          {previewOpen ? 'Close test redemption' : 'Open test redemption'}
        </button>
        {previewOpen && <div role="status" className="space-y-1 rounded-xl border border-white/15 p-3">
          <strong>Test redemption preview</strong>
          <p>{offer.merchant} · {offer.title}</p>
          <p>This preview records no purchase or affiliate commission.</p>
        </div>}
      </>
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
