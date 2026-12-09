import React, { useEffect, useState } from 'react';
import ToggleSwitch from './ToggleSwitch.jsx';
import { X } from 'lucide-react';

function ActivitySharing({ client, row, onClose }) {
  const [draft, setDraft] = useState(undefined);
  const [topic, setTopic] = useState(row.topic || '');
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
      const { data, error } = await client.rpc('hellow_activity_draft', {
        p_encounter: row.id, p_action: action, p_private: privateIdentity,
        p_topic: action === 'approve' ? draft.topic : topic.trim(),
        p_expected_private: draft?.authorPrivate ?? null,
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
    {draft === null && (row.collected ? <form className="space-y-2" onSubmit={event => {
      event.preventDefault();
      if (topic.trim()) void update('propose');
    }}>
      <label className="block">Topic to publish
        <input className="wood-glass-pill block w-full rounded-xl px-2 py-1.5" value={topic} maxLength={160}
          onChange={event => setTopic(event.target.value)} />
      </label>
      <ToggleSwitch label="Keep the other person’s identity private" checked={privateIdentity} onChange={setPrivateIdentity} disabled={busy} />
      <p className="text-xs text-white/75">Your name and the approved topic will appear in Activity. Leave identifying details out of the topic if the connection should stay private.</p>
      <button className="theme-cta-btn rounded-full px-3 py-2 text-xs" disabled={busy || !topic.trim()}>Send topic for approval</button>
    </form> : <p className="text-xs">Collect this conversation to propose a topic.</p>)}
  </div>;
}

export default function MyConversations({ client, onClose, onProfile }) {
  const [rows, setRows] = useState([]);
  const [query, setQuery] = useState('');
  const [sharing, setSharing] = useState(null);
  const [selected, setSelected] = useState(null);
  const [topic, setTopic] = useState('');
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

  async function collect(event) {
    event.preventDefault();
    setPending(true);
    setError('');
    try {
      const { error } = await client.rpc('hellow_collect_conversation', { p_encounter: selected, p_topic: topic.trim() });
      if (error) setError(error.message);
      else {
        setRows(previous => previous.map(row => row.id === selected ? { ...row, collected: true, topic: topic.trim() } : row));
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
        {selected === row.id ? <form onSubmit={collect} className="space-y-2">
          <label className="block text-sm">What did you talk about?
            <input autoFocus className="wood-glass-pill mt-1 w-full rounded-lg px-2 py-1.5" value={topic}
              onChange={event => setTopic(event.target.value)} maxLength={160} placeholder="Optional private topic" />
          </label>
          <button disabled={pending} className="theme-cta-btn rounded-full px-3 py-1.5 text-xs">Save conversation</button>
        </form> : <button type="button" className="wood-glass-pill rounded-full px-3 py-1.5 text-xs"
          onClick={() => { setSelected(row.id); setTopic(row.topic || ''); }}>
          {row.collected ? 'Edit private topic' : 'Collect conversation'}
        </button>}
        {sharing === row.id ? <ActivitySharing key={row.id} client={client} row={row} onClose={() => setSharing(null)} />
          : <button type="button" className="ml-2 text-xs underline" onClick={() => setSharing(row.id)}>Activity sharing</button>}
      </article>)}
      {hasMore && <button type="button" disabled={pending} className="wood-glass-pill rounded-full px-3 py-1.5 text-xs" onClick={() => void loadMore()}>Load earlier conversations</button>}
    </section>
  </div>;
}
