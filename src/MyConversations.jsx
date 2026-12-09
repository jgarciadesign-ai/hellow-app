import IcebreakerCover from './IcebreakerCover.jsx';
import React, { useEffect, useState } from 'react';
import ToggleSwitch from './ToggleSwitch.jsx';
import { X } from 'lucide-react';

function ActivitySharing({ client, row, cards, onClose }) {
  const [draft, setDraft] = useState(undefined);
  const [included, setIncluded] = useState(() => cards.map(card => card.id));
  const [privateIdentity, setPrivateIdentity] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    client.rpc('hellow_activity_draft', { p_encounter: row.id }).then(({ data, error }) => {
      if (!active) return;
      if (error) setError('Could not load Activity sharing.');
      else setDraft(data);
    });
    return () => { active = false; };
  }, [client, row.id]);

  async function update(action) {
    setBusy(true);
    setError('');
    try {
      const { data, error } = action === 'propose'
        ? await client.rpc('hellow_propose_icebreaker_activity', { p_encounter: row.id, p_cards: included, p_private: privateIdentity })
        : await client.rpc('hellow_activity_draft', {
          p_encounter: row.id, p_action: action, p_private: privateIdentity,
          p_topic: draft?.topic ?? null, p_expected_private: draft?.authorPrivate ?? null,
        });
      if (error) throw error;
      setDraft(data);
    } catch (error) {
      setError(error.message || 'Could not update Activity sharing.');
    } finally { setBusy(false); }
  }

  return <div className="space-y-2 border-t border-white/15 pt-2 text-sm">
    <div className="flex items-center justify-between gap-2">
      <h3 className="font-semibold">Activity sharing</h3>
      <button type="button" className="text-xs underline" disabled={busy} onClick={onClose}>Close sharing</button>
    </div>
    {error && <p role="alert">{error}</p>}
    {draft === undefined && !error && <p>Loading sharing options…</p>}
    {draft && <>
      <p className="break-words">{draft.topic}</p>
      <p className="text-xs text-white/75">{draft.published ? (draft.private ? 'Published · Private connection' : 'Published · Both names visible')
        : draft.mine ? 'Waiting for the other person to approve.' : 'Review the topic before approving publication.'}</p>
      {!draft.published && !draft.mine && <>
        {draft.authorPrivate ? <p className="text-xs">The author requested that your identity stay private.</p>
          : <ToggleSwitch label="Keep my identity private" checked={privateIdentity} onChange={setPrivateIdentity} disabled={busy} />}
        <button type="button" className="theme-cta-btn rounded-full px-3 py-2 text-xs" disabled={busy} onClick={() => void update('approve')}>Approve and publish</button>
      </>}
      <button type="button" className="block text-xs underline" disabled={busy} onClick={() => void update('withdraw')}>
        {draft.published ? 'Remove from Activity' : draft.mine ? 'Withdraw proposal' : 'Decline proposal'}
      </button>
    </>}
    {draft === null && (cards.length ? <form className="space-y-2" onSubmit={event => {
      event.preventDefault();
      if (included.length) void update('propose');
    }}>
      <p>Choose the titles you want to share.</p>
      {cards.map(card => <button key={card.id} type="button" aria-pressed={included.includes(card.id)}
        className={`mr-1 rounded-full border px-3 py-1 text-xs ${included.includes(card.id) ? 'border-rose-500' : 'border-white/20'}`}
        onClick={() => setIncluded(ids => ids.includes(card.id) ? ids.filter(id => id !== card.id) : [...ids, card.id])}>{card.title}</button>)}
      <ToggleSwitch label="Keep the other person’s identity private" checked={privateIdentity} onChange={setPrivateIdentity} disabled={busy} />
      <p className="text-xs text-white/75">Leave out any titles that would identify a private participant.</p>
      <button className="theme-cta-btn rounded-full px-3 py-2 text-xs" disabled={busy || !included.length}>Send for approval</button>
    </form> : <p className="text-xs">Save the Icebreakers you discussed to share them in Activity.</p>)}

  </div>;
}

export default function MyConversations({ client, onClose, onProfile }) {
  const [rows, setRows] = useState([]);
  const [query, setQuery] = useState('');
  const [sharing, setSharing] = useState(null);
  const [selected, setSelected] = useState(null);
  const [choices, setChoices] = useState(null);
  const [chosen, setChosen] = useState([]);
  const [snapshots, setSnapshots] = useState({});
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  useEffect(() => {
    let active = true;
    client.rpc('hellow_my_conversations').then(({ data, error }) => {
      if (!active) return;
      if (error) setError('Could not load conversations.');
      else { setRows(data); setHasMore(data.length === 30); }
    });
    return () => { active = false; };
  }, [client]);

  async function loadMore() {
    setPending(true);
    const last = rows.at(-1);
    try {
      const { data, error } = await client.rpc('hellow_my_conversations', { p_before: last.met_at, p_before_id: last.id });
      if (error) setError('Could not load more conversations.');
      else { setRows(previous => [...previous, ...data]); setHasMore(data.length === 30); }
    } finally { setPending(false); }
  }

  useEffect(() => {
    let active = true;
    const id = selected || sharing;
    if (!id) return;
    client.rpc('hellow_encounter_icebreakers', { p_encounter: id }).then(({ data, error }) => {
      if (!active) return;
      if (error || !data) { setError('Could not load conversation Icebreakers.'); return; }
      setChoices(data.cards);
      setChosen(data.saved.filter(saved => data.cards.some(card => card.id === saved.id)).map(card => card.id));
      setSnapshots(previous => ({ ...previous, [id]: data.saved }));
    });
    return () => { active = false; };
  }, [client, selected, sharing]);

  async function collect(event) {
    event.preventDefault();
    setPending(true);
    setError('');
    try {
      const { data, error } = await client.rpc('hellow_collect_icebreakers', { p_encounter: selected, p_cards: chosen });
      if (error) setError(error.message);
      else {
        setSnapshots(previous => ({ ...previous, [selected]: data }));
        setRows(previous => previous.map(row => row.id === selected ? { ...row, collected: true } : row));
        setSharing(selected);
        setSelected(null);
      }
    } finally { setPending(false); }
  }

  const saved = rows.filter(row => row.collected);
  const visible = rows.filter(row => [row.name, row.topic, row.profession].join(' ').toLowerCase().includes(query.trim().toLowerCase()));
  return <div className="absolute inset-0 z-[130] grid place-items-center bg-black/75 p-4">
    <section role="dialog" aria-modal="true" aria-label="My Conversations" className="apple-glass-strong max-h-full w-full max-w-md space-y-3 overflow-y-auto rounded-3xl p-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-editorial text-2xl">My Conversations</h2>
        <button type="button" aria-label="Close My Conversations" onClick={onClose}><X className="size-5" /></button>
      </div>
      <p className="text-xs text-white/75">{saved.length}{hasMore ? '+' : ''} collected · {new Set(saved.map(row => row.peer_id)).size}{hasMore ? '+' : ''} people</p>
      <input aria-label="Search conversations" placeholder="Search by person, topic, or profession" value={query} onChange={event => setQuery(event.target.value)}
        className="wood-glass-pill w-full rounded-xl px-3 py-2 text-sm" />
      {error && <p role="alert" className="text-xs">{error}</p>}
      {!visible.length && <p className="text-sm text-white/75">{query ? 'No matching conversations.' : 'Your completed in-person conversations appear here.'}</p>}
      {visible.map(row => <article key={row.id} className="wood-glass-pill space-y-2 rounded-xl p-3">
        <button type="button" className="flex items-center gap-2 text-sm font-semibold" onClick={() => onProfile(row)}>
          {row.photo && <img src={row.photo} alt="" className="size-8 rounded-full object-cover" />}{row.name}
        </button>
        <p className="text-xs text-white/70">{new Date(row.met_at).toLocaleDateString()} · Verified in person</p>
        {row.topic && <p className="text-sm">{row.topic}</p>}
        {snapshots[row.id]?.length > 0 && <p className="text-xs">{new Intl.ListFormat('en').format(snapshots[row.id].map(card => card.title))}</p>}
        {selected === row.id ? <form onSubmit={collect} className="space-y-2">
          {!choices && <p className="text-xs">Loading Icebreakers…</p>}
          {choices && [true, false].map(mine => <div key={String(mine)} className="space-y-1">
            <h3 className="text-sm font-semibold">{mine ? 'My Icebreakers' : 'Their Icebreakers'}</h3>
            {!choices.some(card => card.mine === mine) && <p className="text-xs text-white/70">No Icebreakers available.</p>}
            {choices.filter(card => card.mine === mine).map(card => <button key={card.id} type="button"
              className={`wood-glass-pill block w-full rounded-xl border p-2 text-left text-xs ${chosen.includes(card.id) ? 'border-rose-500' : 'border-white/15'}`}
              aria-pressed={chosen.includes(card.id)} disabled={!chosen.includes(card.id) && chosen.length >= 5}
              onClick={() => setChosen(ids => ids.includes(card.id) ? ids.filter(id => id !== card.id) : [...ids, card.id])}>
              {card.media ? <IcebreakerCover media={card.media} title={card.title} /> : card.title}
            </button>)}
          </div>)}
          <button disabled={pending || !chosen.length} className="theme-cta-btn rounded-full px-3 py-1.5 text-xs">Save conversation</button>
          <button type="button" className="ml-2 text-xs underline" onClick={() => setSelected(null)}>Cancel</button>
        </form> : <button type="button" className="wood-glass-pill rounded-full px-3 py-1.5 text-xs"
          onClick={() => { setChoices(null); setChosen([]); setSharing(null); setSelected(row.id); }}>
          {row.collected ? 'Edit discussed Icebreakers' : 'Collect conversation'}
        </button>}
        {sharing === row.id ? <ActivitySharing key={row.id + (snapshots[row.id] ? '-loaded' : '')} client={client} row={row}
          cards={snapshots[row.id] || []} onClose={() => setSharing(null)} />
          : <button type="button" className="ml-2 text-xs underline" onClick={() => { setSelected(null); setSharing(row.id); }}>Activity sharing</button>}
      </article>)}
      {hasMore && <button type="button" disabled={pending} className="wood-glass-pill rounded-full px-3 py-1.5 text-xs" onClick={() => void loadMore()}>Load earlier conversations</button>}
    </section>
  </div>;
}
