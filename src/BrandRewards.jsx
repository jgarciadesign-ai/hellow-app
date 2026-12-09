import React, { useEffect, useState } from 'react';
import { ArrowUpRight, Award, Gift } from 'lucide-react';

const categories = [
  'Sports & Fitness', 'Hiking & Outdoors', 'Camping', 'Cooking & Kitchen', 'Home Improvement',
  'Construction & Tools', 'Fashion & Apparel', 'Technology & Electronics', 'Food & Dining', 'Travel',
  'Health & Beauty', 'Entertainment', 'Photography & Filmmaking', 'Gaming', 'Automotive',
  'Family & Kids', 'Pets', 'Books & Education'
];

export function useRewardInterests(client) {
  const [selected, setSelected] = useState([]);
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    let active = true;
    client.rpc('hellow_brand_interests').then(({ data, error }) => {
      if (active && !error) {
        setSelected(data);
        setReady(true);
      }
    });
    return () => { active = false; };
  }, [client]);

  async function toggle(name, notify) {
    setSaving(true);
    try {
      const next = selected.includes(name) ? selected.filter(item => item !== name) : [...selected, name];
      const { data, error } = await client.rpc('hellow_brand_interests', { p_interests: next });
      if (error) notify('Could not save reward interests.');
      else setSelected(data);
    } finally {
      setSaving(false);
    }
  }
  return { selected, ready, saving, toggle };
}

export function RewardInterestPicker({ preferences, notify }) {
  return <fieldset className="space-y-2">
    <legend className="text-xs font-semibold text-white/80">Reward Interests</legend>
    <div className="flex flex-wrap gap-1.5">
      {categories.map(name => <button key={name} type="button"
        disabled={!preferences.ready || preferences.saving}
        aria-pressed={preferences.selected.includes(name)}
        className={`rounded-full px-3 py-2 text-xs font-semibold ${preferences.selected.includes(name) ? 'theme-cta-btn' : 'wood-glass-pill'}`}
        onClick={() => void preferences.toggle(name, notify)}>{name}</button>)}
    </div>
  </fieldset>;
}

export default function BrandRewards({ client, interests, onUnlock }) {
  const [offers, setOffers] = useState(null);
  const [selected, setSelected] = useState(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    async function refresh() {
      if (document.hidden) return;
      const { data, error } = await client.rpc('hellow_list_brand_rewards');
      if (active) setOffers(error ? [] : data);
    }
    void refresh();
    const interval = setInterval(refresh, 30000);
    return () => { active = false; clearInterval(interval); };
  }, [client]);

  async function unlock() {
    if (pending) return;
    setPending(true);
    setError('');
    try {
      const { data, error } = await client.rpc('hellow_unlock_brand_reward', { p_offer: selected.id });
      if (error) {
        setError(error.message);
        return;
      }
      setOffers(current => current?.filter(offer => offer.id !== selected.id)
        .map(offer => ({ ...offer, points_balance: data })));
      setSelected(null);
      await onUnlock(data);
    } finally {
      setPending(false);
    }
  }

  const ranked = [...(offers || [])].sort((a, b) =>
    Number(interests.includes(b.category)) - Number(interests.includes(a.category)) ||
    Number(b.featured) - Number(a.featured));
  const uniqueBrands = ranked.filter((offer, index) => ranked.findIndex(other => other.merchant === offer.merchant) === index);
  const lead = uniqueBrands.slice(0, 6);

  function card(offer) {
    return <button key={offer.id} type="button" onClick={() => { setError(''); setSelected(offer); }}
      className="brand-reward-card flex min-w-0 shrink-0 snap-start flex-col items-start justify-between rounded-3xl p-4 text-left">
      <span className="wood-glass-pill grid size-10 place-items-center rounded-xl"><Gift className="size-4" /></span>
      <span className="block space-y-1">
        <span className="block text-xs text-white/75">{offer.merchant}</span>
        <strong className="block text-lg leading-tight">{offer.title}</strong>
      </span>
      <span className="flex w-full items-center justify-between gap-2 text-xs font-semibold">
        <span>{offer.points_cost} pts</span><ArrowUpRight className="size-4" />
      </span>
    </button>;
  }

  return <section aria-label="Brand Rewards" className="space-y-4">
    <div className="flex items-baseline justify-between gap-2">
      <h2 className="font-editorial text-3xl">Brand Rewards</h2>
      <span className="text-xs text-white/70">Test catalog</span>
    </div>
    {lead.length ? <>
      <h3 className="text-lg font-semibold">Top Brands for You</h3>
      <div className="flex snap-x gap-3 overflow-x-auto pb-2">{lead.map(card)}</div>
      {categories.map(category => {
        const collection = ranked.filter(offer => offer.category === category && !lead.includes(offer)).slice(0, 6);
        return collection.length > 0 && <section key={category} className="space-y-2">
          <h3 className="text-lg font-semibold">{category}</h3>
          <div className="flex snap-x gap-3 overflow-x-auto pb-2">{collection.map(card)}</div>
        </section>;
      })}
    </> : <p role="status" className="text-sm text-white/70">{offers ? 'No Brand Rewards available yet.' : 'Loading Brand Rewards…'}</p>}
    {selected && <div className="wood-glass-pill space-y-3 rounded-2xl p-4" role="region" aria-label="Confirm Brand Reward">
      <div className="flex justify-between gap-4">
        <div><p className="text-xs text-white/75">{selected.merchant} · Test reward</p><h3 className="font-semibold">{selected.title}</h3></div>
        <button type="button" disabled={pending} onClick={() => setSelected(null)} className="text-xs underline">Close</button>
      </div>
      {selected.description && <p className="text-sm">{selected.description}</p>}
      {selected.terms && <p className="text-xs text-white/75">{selected.terms}</p>}
      {selected.minimum_order?.value != null && <p className="text-xs">Minimum purchase {selected.minimum_order.value} {selected.minimum_order.currency}</p>}
      {selected.expires_at && <p className="text-xs">Expires {new Date(selected.expires_at).toLocaleDateString()}</p>}
      <p className="flex items-center gap-1 text-xs"><Award className="size-4" />{selected.points_balance} available · {selected.points_cost} to unlock</p>
      {selected.points_balance < selected.points_cost && <p className="text-xs">Earn {selected.points_cost - selected.points_balance} more points to unlock.</p>}
      {error && <p role="alert" className="text-xs">{error}</p>}
      <button type="button" disabled={pending || selected.points_balance < selected.points_cost}
        onClick={() => void unlock()} className="theme-cta-btn rounded-full px-4 py-2 text-xs font-bold disabled:opacity-45">
        {pending ? 'Unlocking…' : `Confirm unlock · ${selected.points_cost} pts`}
      </button>
    </div>}
  </section>;
}
